import { NextRequest } from "next/server";
import Decimal from "decimal.js";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";
import { convertMinorCurrency, multiplyPriceByQuantity } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";
import {
  AssetBucketKey,
  computeRebalancePlan,
  HoldingValuation,
} from "@/lib/analytics/portfolio-health";

const rebalanceSchema = z.object({
  blueprintId: z.string().optional(),
  targetMix: z.record(z.string(), z.number().min(0).max(100)).optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    const { id } = await context.params;
    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: user.id },
      include: { holdings: { include: { instrument: true } } },
    });
    if (!portfolio) {
      return jsonError("We couldn't find that portfolio.", 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = rebalanceSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Check your target mix percentages and try again.", 400);
    }

    let mix: Partial<Record<AssetBucketKey, number>> = {
      STOCK: 30,
      ETF: 40,
      BOND: 15,
      COMMODITY: 5,
      CASH: 10,
    };

    if (parsed.data.blueprintId) {
      const bp = await prisma.portfolioBlueprint.findFirst({
        where: { id: parsed.data.blueprintId, userId: user.id },
      });
      if (bp) {
        mix = bp.targetMixJson as Partial<Record<AssetBucketKey, number>>;
      }
    } else if (parsed.data.targetMix) {
      mix = parsed.data.targetMix as Partial<Record<AssetBucketKey, number>>;
    }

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
    const plan = computeRebalancePlan({
      holdings: holdingVals,
      cashMinor: portfolio.cashBalanceMinor,
      totalValueMinor: totalMinor,
      targetMix: mix,
      currency: portCurrency,
    });

    return jsonOk({ plan });
  } catch (err) {
    return serverError(err);
  }
}
