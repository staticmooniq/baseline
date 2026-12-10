import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to read your trade journal.", 401);
    }

    const entries = await prisma.journalEntry.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: "desc" },
      include: {
        instrument: { select: { symbol: true, name: true, currency: true } },
        portfolio: { select: { id: true, name: true, currency: true } },
        order: { select: { side: true, orderType: true, quantity: true, status: true } },
        trade: { select: { priceMinor: true, executedAt: true } },
      },
      take: 100,
    });

    return jsonOk({
      entries: entries.map((e) => {
        const portCur = e.portfolio.currency as SupportedCurrency;
        const instCur = e.instrument.currency as SupportedCurrency;
        return {
          id: e.id,
          symbol: e.instrument.symbol,
          name: e.instrument.name,
          portfolioName: e.portfolio.name,
          side: e.order?.side ?? "BUY",
          orderType: e.order?.orderType ?? "MARKET",
          quantity: e.order?.quantity.toString() ?? "0",
          fillPriceDisplay: e.trade ? formatMoney(e.trade.priceMinor, instCur) : null,
          reasonText: e.reasonText,
          confidenceLevel: e.confidenceLevel,
          outcomePnlMinor: e.outcomePnlMinor?.toString() ?? null,
          outcomePnlDisplay:
            e.outcomePnlMinor !== null
              ? formatMoney(e.outcomePnlMinor, portCur, { signed: true })
              : null,
          reflectionPrompt: e.reflectionPrompt,
          reflectionText: e.reflectionText,
          createdAt: e.createdAt.toISOString(),
        };
      }),
    });
  } catch (err) {
    return serverError(err);
  }
}
