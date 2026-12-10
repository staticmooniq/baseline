import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonOk, serverError } from "@/lib/api-response";
import { getCurrentUser } from "@/lib/auth/session";
import { getUserUnlocks, UNLOCK_REQUIREMENTS } from "@/lib/auth/unlocks";
import { getMarketDataProvider } from "@/lib/market/provider";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const exchange = req.nextUrl.searchParams.get("exchange");
    const assetType = req.nextUrl.searchParams.get("assetType");

    const instruments = await prisma.instrument.findMany({
      where: {
        isBenchmark: false,
        ...(q
          ? {
              OR: [
                { symbol: { contains: q, mode: "insensitive" } },
                { name: { contains: q, mode: "insensitive" } },
                { sector: { contains: q, mode: "insensitive" } },
              ],
            }
          : {}),
        ...(exchange ? { exchange: exchange as never } : {}),
        ...(assetType ? { assetType: assetType as never } : {}),
      },
      orderBy: [{ exchange: "asc" }, { symbol: "asc" }],
    });

    const user = await getCurrentUser();
    const unlocks = user
      ? await getUserUnlocks(user.id)
      : { SHORTING: false, LEVERAGE: false, OPTIONS_STYLE: false };

    const provider = getMarketDataProvider();
    const now = new Date();

    const items = await Promise.all(
      instruments.map(async (inst) => {
        const quote = await provider.getQuote(
          inst.symbol,
          inst.latestPriceMinor,
          inst.previousCloseMinor,
          now
        );
        const marketStatus = provider.getMarketStatus(inst.exchange, now);
        const currency = inst.currency as SupportedCurrency;
        const isLocked = Boolean(inst.unlockFeature && !unlocks[inst.unlockFeature]);
        const unlockRequirement = inst.unlockFeature
          ? UNLOCK_REQUIREMENTS[inst.unlockFeature].requirementText
          : null;

        return {
          id: inst.id,
          symbol: inst.symbol,
          name: inst.name,
          exchange: inst.exchange,
          assetType: inst.assetType,
          sector: inst.sector,
          currency,
          plainExplainer: inst.plainExplainer,
          unlockFeature: inst.unlockFeature,
          isLocked,
          unlockRequirement,
          priceMinor: quote.priceMinor.toString(),
          priceDisplay: formatMoney(quote.priceMinor, currency),
          changeMinor: quote.changeMinor.toString(),
          changePercent: quote.changePercent,
          isDelayed: quote.isDelayed,
          marketStatus,
        };
      })
    );

    return jsonOk({ instruments: items });
  } catch (err) {
    return serverError(err);
  }
}
