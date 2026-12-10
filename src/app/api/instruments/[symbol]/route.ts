import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserUnlocks, UNLOCK_REQUIREMENTS } from "@/lib/auth/unlocks";
import { getMarketDataProvider } from "@/lib/market/provider";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

export async function GET(_req: NextRequest, context: { params: Promise<{ symbol: string }> }) {
  try {
    const { symbol } = await context.params;
    const decoded = decodeURIComponent(symbol).toUpperCase();
    const session = await getCurrentUser();
    const unlocks = session ? await getUserUnlocks(session.id) : null;

    const inst = await prisma.instrument.findUnique({
      where: { symbol: decoded },
      include: {
        newsItems: {
          orderBy: { publishedAt: "desc" },
          take: 5,
        },
      },
    });

    if (!inst) {
      return jsonError("We couldn't find that stock or fund.", 404);
    }

    const provider = getMarketDataProvider();
    const now = new Date();
    const quote = await provider.getQuote(
      inst.symbol,
      inst.latestPriceMinor,
      inst.previousCloseMinor,
      now
    );
    const marketStatus = provider.getMarketStatus(inst.exchange, now);
    const currency = inst.currency as SupportedCurrency;
    const feat = inst.unlockFeature;
    const isLocked = feat ? !(unlocks?.[feat] ?? false) : false;
    const unlockRequirement = feat ? UNLOCK_REQUIREMENTS[feat] : null;

    return jsonOk({
      instrument: {
        id: inst.id,
        symbol: inst.symbol,
        name: inst.name,
        exchange: inst.exchange,
        assetType: inst.assetType,
        sector: inst.sector,
        currency,
        description: inst.description,
        plainExplainer: inst.plainExplainer,
        unlockFeature: inst.unlockFeature,
        isLocked,
        unlockRequirement,
        peRatio: inst.peRatio?.toString() ?? null,
        priceMinor: quote.priceMinor.toString(),
        priceDisplay: formatMoney(quote.priceMinor, currency),
        previousCloseDisplay: formatMoney(quote.previousCloseMinor, currency),
        dayHighDisplay: formatMoney(quote.dayHighMinor, currency),
        dayLowDisplay: formatMoney(quote.dayLowMinor, currency),
        volume: quote.volume.toString(),
        changeMinor: quote.changeMinor.toString(),
        changePercent: quote.changePercent,
        isDelayed: quote.isDelayed,
        marketStatus,
        news: inst.newsItems,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
