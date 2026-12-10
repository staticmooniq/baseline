import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

const createWatchlistSchema = z.object({
  name: z.string().trim().min(2, "Give your watchlist a short name.").max(50),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to see your watchlists.", 401);
    }

    const lists = await prisma.watchlist.findMany({
      where: { userId: user.id },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      include: {
        items: {
          orderBy: { addedAt: "asc" },
          include: { instrument: true },
        },
      },
    });

    const provider = getMarketDataProvider();
    const now = new Date();

    const mapped = await Promise.all(
      lists.map(async (wl) => ({
        id: wl.id,
        name: wl.name,
        isDefault: wl.isDefault,
        items: await Promise.all(
          wl.items.map(async (item) => {
            const q = await provider.getQuote(
              item.instrument.symbol,
              item.instrument.latestPriceMinor,
              item.instrument.previousCloseMinor,
              now
            );
            const cur = item.instrument.currency as SupportedCurrency;
            return {
              id: item.id,
              instrumentId: item.instrument.id,
              symbol: item.instrument.symbol,
              name: item.instrument.name,
              priceDisplay: formatMoney(q.priceMinor, cur),
              changePercent: q.changePercent,
            };
          })
        ),
      }))
    );

    return jsonOk({ watchlists: mapped });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = createWatchlistSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Enter a watchlist name.", 400);
    }

    const created = await prisma.watchlist.create({
      data: { userId: user.id, name: parsed.data.name, isDefault: false },
    });

    return jsonOk({ watchlist: created }, 201);
  } catch (err) {
    return serverError(err);
  }
}
