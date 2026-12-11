import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getMarketDataProvider } from "@/lib/market/provider";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const symbolsParam =
    req.nextUrl.searchParams.get("symbols") ??
    "RELIANCE.NS,TCS.NS,HDFCBANK.NS,NIFTYBEES.NS,GOLDBEES.NS";
  const symbols = symbolsParam
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 16);

  const instruments = await prisma.instrument.findMany({
    where: { symbol: { in: symbols } },
  });

  const provider = getMarketDataProvider();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      let closed = false;
      const pushQuotes = async () => {
        if (closed) return;
        const now = new Date();
        const updates = await Promise.all(
          instruments.map(async (inst) => {
            const q = await provider.getQuote(
              inst.symbol,
              inst.latestPriceMinor,
              inst.previousCloseMinor,
              now
            );
            const currency = inst.currency as SupportedCurrency;
            return {
              symbol: inst.symbol,
              priceMinor: q.priceMinor.toString(),
              priceDisplay: formatMoney(q.priceMinor, currency),
              changePercent: q.changePercent,
              isDelayed: q.isDelayed,
              updatedAt: now.toISOString(),
            };
          })
        );
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify({ quotes: updates })}\n\n`));
        } catch {
          closed = true;
        }
      };

      await pushQuotes();
      const interval = setInterval(pushQuotes, 4000);
      // Gracefully close after 24s so serverless platforms never time out
      const closeTimer = setTimeout(() => {
        closed = true;
        clearInterval(interval);
        try {
          controller.close();
        } catch {
          // ignore
        }
      }, 24000);

      req.signal.addEventListener("abort", () => {
        closed = true;
        clearInterval(interval);
        clearTimeout(closeTimer);
        try {
          controller.close();
        } catch {
          // ignore
        }
      });
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
