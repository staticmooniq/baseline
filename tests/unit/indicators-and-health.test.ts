import { describe, expect, it } from "vitest";
import { calcEMA, calcMACD, calcRSI, calcSMA } from "@/lib/market/indicators";
import {
  computeGoalPlan,
  computePortfolioHealth,
  computeRebalancePlan,
  computeSipProjection,
} from "@/lib/analytics/portfolio-health";
import { buildCompletionCertificatePdf } from "@/lib/certificates/pdf";

const SAMPLE_CANDLES = Array.from({ length: 45 }, (_, i) => ({
  time: 1700000000 + i * 86400,
  open: 100 + i,
  high: 102 + i,
  low: 99 + i,
  close: 100 + i + (i % 3 === 0 ? 1.5 : 0),
  volume: 100000 + i * 1000,
}));

describe("chart indicators math", () => {
  it("computes SMA, EMA, RSI and MACD accurately", () => {
    const sma = calcSMA(SAMPLE_CANDLES, 20);
    expect(sma.length).toBe(26);
    expect(sma[0]!.value).toBeGreaterThan(100);

    const ema = calcEMA(SAMPLE_CANDLES, 12);
    expect(ema.length).toBe(34);

    const rsi = calcRSI(SAMPLE_CANDLES, 14);
    expect(rsi.length).toBe(31);
    expect(rsi[rsi.length - 1]!.value).toBeGreaterThan(50);

    const macd = calcMACD(SAMPLE_CANDLES, 12, 26, 9);
    expect(macd.length).toBeGreaterThan(5);
  });
});

describe("portfolio health, rebalancing, SIP and goal tools", () => {
  it("flags sector concentration and overtrading cleanly", () => {
    const health = computePortfolioHealth({
      holdings: [
        {
          symbol: "TCS.NS",
          name: "TCS",
          assetType: "STOCK",
          sector: "Technology",
          marketValueMinor: BigInt(800_000),
          dayChangePercent: 1.2,
        },
      ],
      cashMinor: BigInt(200_000),
      totalValueMinor: BigInt(1_000_000),
      totalReturnPercent: 8,
      recentWeeklyTradesCount: 12,
      hasSafetyExitsCount: 0,
    });

    expect(health.warnings.some((w) => w.includes("Technology"))).toBe(true);
    expect(health.insights.some((i) => i.title.includes("12 trades"))).toBe(true);
    expect(health.diversificationScore).toBeLessThan(50);
  });

  it("computes plain-language blueprint rebalance gaps", () => {
    const plan = computeRebalancePlan({
      holdings: [
        {
          symbol: "RELIANCE.NS",
          name: "Reliance",
          assetType: "STOCK",
          sector: "Energy",
          marketValueMinor: BigInt(900_000),
          dayChangePercent: 0,
        },
      ],
      cashMinor: BigInt(100_000),
      totalValueMinor: BigInt(1_000_000),
      targetMix: { STOCK: 30, BOND: 20, ETF: 40, CASH: 10 },
      currency: "INR",
    });

    expect(plan.gapSummaries.some((g) => g.includes("20%"))).toBe(true);
    const bondRow = plan.rows.find((r) => r.bucket === "BOND");
    expect(bondRow?.actionText).toContain("Add");
  });

  it("computes SIP growth and goal monthly target", () => {
    const sip = computeSipProjection(5000, 12, 10);
    expect(sip.points.length).toBe(10);
    expect(sip.estimatedTotal).toBeGreaterThan(sip.totalInvested);

    const goal = computeGoalPlan(1_000_000, 5, 10, 100_000);
    expect(goal.monthlyNeeded).toBeGreaterThan(0);
  });

  it("generates a valid PDF certificate via pdf-lib", async () => {
    const bytes = await buildCompletionCertificatePdf({
      recipientName: "Riya Sharma",
      courseTitle: "Foundations: Money, growth, and everyday risk",
      certificateCode: "BL-TEST1234",
      issuedDate: new Date(),
    });
    const header = Buffer.from(bytes.slice(0, 4)).toString("ascii");
    expect(header).toBe("%PDF");
    expect(bytes.length).toBeGreaterThan(800);
  });
});
