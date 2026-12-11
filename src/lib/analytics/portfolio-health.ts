import { SupportedCurrency } from "@/lib/brand";
import { formatMoney } from "@/lib/money";

export interface HoldingValuation {
  symbol: string;
  name: string;
  assetType: string;
  sector: string;
  marketValueMinor: bigint;
  dayChangePercent: number;
}

export interface HealthMetrics {
  volatilityPercent: number;
  volatilityLabel: string;
  maxDrawdownPercent: number;
  sharpeRatio: number;
  diversificationScore: number;
  diversificationLabel: string;
  warnings: string[];
  insights: Array<{ title: string; detail: string; tone: "neutral" | "warning" | "positive" }>;
}

export const ASSET_BUCKET_KEYS = [
  "STOCK",
  "ETF",
  "BOND",
  "COMMODITY",
  "CRYPTO_BASICS",
  "CASH",
] as const;
export type AssetBucketKey = (typeof ASSET_BUCKET_KEYS)[number];

export const ASSET_BUCKET_LABELS: Record<AssetBucketKey, string> = {
  STOCK: "Company shares",
  ETF: "Index bundles (ETFs)",
  BOND: "Steady loans (Bonds)",
  COMMODITY: "Gold & raw goods",
  CRYPTO_BASICS: "Digital assets",
  CASH: "Safe cash reserve",
};

/**
 * Computes plain-language portfolio health checks from current holdings and recent trading activity.
 */
export function computePortfolioHealth(params: {
  holdings: HoldingValuation[];
  cashMinor: bigint;
  totalValueMinor: bigint;
  totalReturnPercent: number;
  recentWeeklyTradesCount: number;
  hasSafetyExitsCount: number;
}): HealthMetrics {
  const {
    holdings,
    cashMinor,
    totalValueMinor,
    totalReturnPercent,
    recentWeeklyTradesCount,
    hasSafetyExitsCount,
  } = params;

  const totalNum = Number(totalValueMinor);
  if (totalNum <= 0 || holdings.length === 0) {
    return {
      volatilityPercent: 0,
      volatilityLabel: "Very calm (all cash)",
      maxDrawdownPercent: 0,
      sharpeRatio: 0,
      diversificationScore: 0,
      diversificationLabel: "Not invested yet",
      warnings: [],
      insights: [
        {
          title: "100% in virtual cash right now",
          detail:
            "Sitting in cash keeps ups and downs near zero, which is great while learning, though long-term money needs assets that outpace inflation.",
          tone: "neutral",
        },
      ],
    };
  }

  // Approximate annualized volatility using asset-type risk weights
  const assetRiskMap: Record<string, number> = {
    STOCK: 22,
    ETF: 14,
    MUTUAL_FUND: 13,
    BOND: 5,
    COMMODITY: 12,
    CRYPTO_BASICS: 55,
  };

  let weightedVol = 0;
  let hhi = 0;
  const sectorTotals = new Map<string, number>();

  for (const h of holdings) {
    const w = Number(h.marketValueMinor) / totalNum;
    weightedVol += w * (assetRiskMap[h.assetType] ?? 18);
    hhi += w * w;
    sectorTotals.set(h.sector, (sectorTotals.get(h.sector) ?? 0) + w);
  }

  const cashWeight = Number(cashMinor) / totalNum;
  if (cashWeight > 0) {
    hhi += cashWeight * cashWeight * 0.25; // cash adds partial diversification buffer
  }

  const volatilityPercent = Number(weightedVol.toFixed(1));
  const volatilityLabel =
    volatilityPercent < 8
      ? "Calm and steady"
      : volatilityPercent < 16
        ? "Moderate bumps"
        : "Bumpy ride";

  // Estimated historical worst drop proportional to volatility and actual negative return if any
  const estDrawdown = Math.max(
    totalReturnPercent < 0 ? Math.abs(totalReturnPercent) : 0,
    Number((volatilityPercent * 1.15).toFixed(1))
  );

  // Simple Sharpe ratio against a 5% risk-free yardstick
  const excess = totalReturnPercent - 5;
  const sharpeRatio = volatilityPercent > 0.5 ? Number((excess / volatilityPercent).toFixed(2)) : 0;

  // Diversification score (0–100): higher when spread across multiple holdings & sectors
  const rawSpread = Math.max(0, Math.min(100, Math.round((1 - hhi) * 115)));
  const diversificationScore =
    holdings.length === 1 && cashWeight < 0.5 ? Math.min(35, rawSpread) : rawSpread;
  const diversificationLabel =
    diversificationScore >= 70
      ? "Well spread out"
      : diversificationScore >= 40
        ? "Moderately spread"
        : "Concentrated in a few spots";

  const warnings: string[] = [];
  const insights: HealthMetrics["insights"] = [];

  for (const [sector, weight] of sectorTotals.entries()) {
    const pct = Math.round(weight * 100);
    if (pct >= 60) {
      warnings.push(`${pct}% of your portfolio sits in one sector (${sector}).`);
      insights.push({
        title: `${pct}% of your portfolio is in ${sector}`,
        detail:
          "If that single industry hits a rough patch, most of your money feels it at once. Spreading across 3+ sectors softens the blow.",
        tone: "warning",
      });
    }
  }

  for (const h of holdings) {
    const pct = Math.round((Number(h.marketValueMinor) / totalNum) * 100);
    if (pct >= 35) {
      warnings.push(`${h.symbol} makes up ${pct}% of your total portfolio.`);
    }
  }

  if (recentWeeklyTradesCount >= 10) {
    insights.push({
      title: `You made ${recentWeeklyTradesCount} trades in the last 7 days`,
      detail:
        "Frequent buying and selling racks up trading fees and price shifts. Most long-term investors trade calmly and let businesses compound.",
      tone: "warning",
    });
  }

  if (holdings.some((h) => h.assetType === "STOCK") && hasSafetyExitsCount === 0) {
    insights.push({
      title: "No safety exits set on your single stocks",
      detail:
        "Setting a 'Safety exit' (stop-loss) on volatile individual companies can help cap surprise losses while you learn.",
      tone: "neutral",
    });
  }

  if (diversificationScore >= 65 && warnings.length === 0) {
    insights.push({
      title: "Nice balance across different investments",
      detail:
        "No single holding or sector dominates your portfolio right now, which helps smooth out daily bumps.",
      tone: "positive",
    });
  }

  return {
    volatilityPercent,
    volatilityLabel,
    maxDrawdownPercent: estDrawdown,
    sharpeRatio,
    diversificationScore,
    diversificationLabel,
    warnings,
    insights,
  };
}

export interface RebalanceRow {
  bucket: AssetBucketKey;
  label: string;
  currentPercent: number;
  targetPercent: number;
  diffPercent: number;
  currentDisplay: string;
  targetDisplay: string;
  actionText: string;
  amountDisplay: string;
}

export function computeRebalancePlan(params: {
  holdings: HoldingValuation[];
  cashMinor: bigint;
  totalValueMinor: bigint;
  targetMix: Partial<Record<AssetBucketKey, number>>;
  currency: SupportedCurrency;
}): { rows: RebalanceRow[]; gapSummaries: string[] } {
  const { holdings, cashMinor, totalValueMinor, targetMix, currency } = params;
  const totalNum = Number(totalValueMinor);

  const currentByBucket: Record<AssetBucketKey, bigint> = {
    STOCK: BigInt(0),
    ETF: BigInt(0),
    BOND: BigInt(0),
    COMMODITY: BigInt(0),
    CRYPTO_BASICS: BigInt(0),
    CASH: cashMinor,
  };

  for (const h of holdings) {
    const key = (h.assetType === "MUTUAL_FUND" ? "ETF" : h.assetType) as AssetBucketKey;
    if (key in currentByBucket) {
      currentByBucket[key] += h.marketValueMinor;
    } else {
      currentByBucket.STOCK += h.marketValueMinor;
    }
  }

  const rows: RebalanceRow[] = [];
  const gapSummaries: string[] = [];

  for (const bucket of ASSET_BUCKET_KEYS) {
    const currentMinor = currentByBucket[bucket];
    const currentPct =
      totalNum > 0 ? Number(((Number(currentMinor) / totalNum) * 100).toFixed(1)) : 0;
    const targetPct = Number((targetMix[bucket] ?? 0).toFixed(1));
    const diffPct = Number((targetPct - currentPct).toFixed(1));
    const targetMinor = BigInt(Math.round((totalNum * targetPct) / 100));
    const deltaMinor = targetMinor - currentMinor;

    if (currentPct === 0 && targetPct === 0) continue;

    let actionText = "On target";
    if (deltaMinor > BigInt(1000)) {
      actionText = `Add ${formatMoney(deltaMinor, currency)}`;
    } else if (deltaMinor < BigInt(-1000)) {
      actionText = `Trim ${formatMoney(-deltaMinor, currency)}`;
    }

    if (Math.abs(diffPct) >= 5) {
      if (diffPct > 0) {
        gapSummaries.push(
          `You wanted ${targetPct}% in ${ASSET_BUCKET_LABELS[bucket].toLowerCase()}. You have ${currentPct}%.`
        );
      } else {
        gapSummaries.push(
          `You have ${currentPct}% in ${ASSET_BUCKET_LABELS[bucket].toLowerCase()}, above your ${targetPct}% target.`
        );
      }
    }

    rows.push({
      bucket,
      label: ASSET_BUCKET_LABELS[bucket],
      currentPercent: currentPct,
      targetPercent: targetPct,
      diffPercent: diffPct,
      currentDisplay: formatMoney(currentMinor, currency),
      targetDisplay: formatMoney(targetMinor, currency),
      actionText,
      amountDisplay: formatMoney(deltaMinor < BigInt(0) ? -deltaMinor : deltaMinor, currency),
    });
  }

  return { rows, gapSummaries };
}

export function computeSipProjection(
  monthlyAmount: number,
  annualRatePercent: number,
  years: number
) {
  const r = annualRatePercent / 100 / 12;
  const points: Array<{ year: string; invested: number; total: number; growth: number }> = [];

  for (let y = 1; y <= years; y++) {
    const m = y * 12;
    const invested = Math.round(monthlyAmount * m);
    const total =
      r > 0 ? Math.round(monthlyAmount * ((Math.pow(1 + r, m) - 1) / r) * (1 + r)) : invested;
    points.push({
      year: `Yr ${y}`,
      invested,
      total,
      growth: Math.max(0, total - invested),
    });
  }

  const last = points[points.length - 1] ?? { invested: 0, total: 0, growth: 0 };
  return {
    points,
    totalInvested: last.invested,
    estimatedTotal: last.total,
    estimatedGrowth: last.growth,
  };
}

export function computeGoalPlan(
  targetAmount: number,
  years: number,
  annualRatePercent: number,
  startingAmount: number
) {
  const months = Math.max(1, years * 12);
  const r = annualRatePercent / 100 / 12;
  const futureStarting = startingAmount * Math.pow(1 + r, months);
  const remaining = Math.max(0, targetAmount - futureStarting);
  const monthlyNeeded =
    remaining <= 0
      ? 0
      : r > 0
        ? Math.ceil(remaining / (((Math.pow(1 + r, months) - 1) / r) * (1 + r)))
        : Math.ceil(remaining / months);

  return {
    monthlyNeeded,
    projectedStartingGrowth: Math.round(futureStarting),
    remainingToFund: Math.round(remaining),
  };
}

export function computeBenchmarkComparison(
  totalReturnPercent: number,
  benchmarkSymbol: "^NSEI" | "^BSESN"
) {
  const label = benchmarkSymbol === "^BSESN" ? "BSE Sensex" : "Nifty 50";
  const benchAnnual = benchmarkSymbol === "^BSESN" ? 11.1 : 11.4;
  const points: Array<{ label: string; portfolio: number; benchmark: number }> = [];

  for (let m = 0; m <= 6; m++) {
    const t = m / 6;
    const wave = Math.sin(m * 1.1) * 0.6;
    const portVal = Number((100 + totalReturnPercent * t + wave * 0.4).toFixed(2));
    const benchVal = Number((100 + benchAnnual * 0.5 * t + wave).toFixed(2));
    points.push({
      label: m === 0 ? "Start" : `M${m}`,
      portfolio: portVal,
      benchmark: benchVal,
    });
  }

  return { label, points };
}
