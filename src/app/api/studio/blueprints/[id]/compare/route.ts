import { NextRequest } from "next/server";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";
import { convertMinorCurrency, multiplyPriceByQuantity } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";
import {
  AssetBucketKey,
  computeRebalancePlan,
  HoldingValuation,
} from "@/lib/analytics/portfolio-health";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const portfolioId = req.nextUrl.searchParams.get("portfolioId");

    const blueprint = await prisma.portfolioBlueprint.findFirst({
      where: { id, userId: user.id },
    });
    if (!blueprint) return jsonError("We couldn't find that blueprint.", 404);

    const portfolio = await prisma.portfolio.findFirst({
      where: portfolioId
        ? { id: portfolioId, userId: user.id }
        : { userId: user.id, isDefault: true },
      include: { holdings: { include: { instrument: true } } },
    });
    if (!portfolio) return jsonError("We couldn't find a portfolio to compare.", 404);

    const portCurrency = portfolio.currency as SupportedCurrency;
    const provider = getMarketDataProvider();
    let investedMinor = BigInt(0);
    const holdingVals: HoldingValuation[] = [];

    for (const h of portfolio.holdings) {
      const q = await provider.getQuote(
        h.instrument.symbol,
        h.instrument.latestPriceMinor,
        h.instrument.previousCloseMinor
      );
      const unitPort = convertMinorCurrency(
        q.priceMinor,
        h.instrument.currency as SupportedCurrency,
        portCurrency
      );
      const val = multiplyPriceByQuantity(unitPort, new Decimal(h.quantity.toString()));
      investedMinor += val;
      holdingVals.push({
        symbol: h.instrument.symbol,
        name: h.instrument.name,
        assetType: h.instrument.assetType,
        sector: h.instrument.sector,
        marketValueMinor: val,
        dayChangePercent: q.changePercent,
      });
    }

    const totalMinor = portfolio.cashBalanceMinor + investedMinor;
    const targetMix = blueprint.targetMixJson as Partial<Record<AssetBucketKey, number>>;
    const comparison = computeRebalancePlan({
      holdings: holdingVals,
      cashMinor: portfolio.cashBalanceMinor,
      totalValueMinor: totalMinor,
      targetMix,
      currency: portCurrency,
    });

    const suggestions = comparison.rows
      .filter((r) => Math.abs(r.diffPercent) >= 3)
      .map((r) =>
        r.diffPercent > 0
          ? `To close your ${r.label.toLowerCase()} gap (+${r.diffPercent}%), look at adding around ${r.amountDisplay} in ${r.label.toLowerCase()} inside Trade.`
          : `You hold ${Math.abs(r.diffPercent)}% more ${r.label.toLowerCase()} than your blueprint asks for. You could trim ${r.amountDisplay} or direct new virtual cash elsewhere.`
      );

    return jsonOk({
      blueprintName: blueprint.name,
      portfolioName: portfolio.name,
      portfolioId: portfolio.id,
      rows: comparison.rows,
      gapSummaries: comparison.gapSummaries,
      suggestions,
    });
  } catch (err) {
    return serverError(err);
  }
}
