import { NextRequest } from "next/server";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";
import {
  calcPercentChange,
  convertMinorCurrency,
  formatMoney,
  multiplyPriceByQuantity,
} from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";
import { evaluateWaitingOrders } from "@/lib/trading/engine";
import {
  computeBenchmarkComparison,
  computePortfolioHealth,
  HoldingValuation,
} from "@/lib/analytics/portfolio-health";

const ASSET_LABELS: Record<string, string> = {
  STOCK: "Company shares",
  ETF: "Ready-made bundles (ETFs)",
  BOND: "Steady loans (Bonds)",
  COMMODITY: "Gold & raw goods",
  MUTUAL_FUND: "Pooled funds",
  CRYPTO_BASICS: "Digital assets",
};

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to see your portfolio.", 401);
    }

    const { id } = await context.params;
    const benchmarkParam = req.nextUrl.searchParams.get("benchmark");
    const benchmarkSymbol = benchmarkParam === "^BSESN" ? "^BSESN" : "^NSEI";

    await evaluateWaitingOrders(id, user.id, {
      forceMarketOpen: Boolean(user.profile?.afterHoursPractice),
    }).catch(() => 0);

    const portfolio = await prisma.portfolio.findFirst({
      where: { id, userId: user.id },
      include: {
        holdings: { include: { instrument: true } },
        trades: {
          orderBy: { executedAt: "desc" },
          take: 25,
          include: { instrument: { select: { symbol: true, name: true, currency: true } } },
        },
        orders: {
          where: { status: "WAITING", orderType: "STOP_LOSS" },
          select: { id: true },
        },
      },
    });

    if (!portfolio) {
      return jsonError("We couldn't find that portfolio.", 404);
    }

    const portCurrency = portfolio.currency as SupportedCurrency;
    const provider = getMarketDataProvider();
    const now = new Date();

    let investedValueMinor = BigInt(0);
    let previousInvestedValueMinor = BigInt(0);
    const assetTypeMap = new Map<string, bigint>();
    const sectorMap = new Map<string, bigint>();
    const holdingValsForHealth: HoldingValuation[] = [];

    const holdings = await Promise.all(
      portfolio.holdings.map(async (h) => {
        const instCurrency = h.instrument.currency as SupportedCurrency;
        const quote = await provider.getQuote(
          h.instrument.symbol,
          h.instrument.latestPriceMinor,
          h.instrument.previousCloseMinor,
          now
        );

        const qty = new Decimal(h.quantity.toString());
        const unitInPortMinor = convertMinorCurrency(quote.priceMinor, instCurrency, portCurrency);
        const prevUnitInPortMinor = convertMinorCurrency(
          quote.previousCloseMinor,
          instCurrency,
          portCurrency
        );

        const marketValueMinor = multiplyPriceByQuantity(unitInPortMinor, qty);
        const prevValueMinor = multiplyPriceByQuantity(prevUnitInPortMinor, qty);
        const costBasisMinor = multiplyPriceByQuantity(h.avgCostMinor, qty);
        const pnlMinor = marketValueMinor - costBasisMinor;
        const pnlPercent = calcPercentChange(marketValueMinor, costBasisMinor);
        const dayChangePercent = calcPercentChange(marketValueMinor, prevValueMinor);

        investedValueMinor += marketValueMinor;
        previousInvestedValueMinor += prevValueMinor;

        const assetLabel = ASSET_LABELS[h.instrument.assetType] ?? h.instrument.assetType;
        assetTypeMap.set(
          assetLabel,
          (assetTypeMap.get(assetLabel) ?? BigInt(0)) + marketValueMinor
        );
        sectorMap.set(
          h.instrument.sector,
          (sectorMap.get(h.instrument.sector) ?? BigInt(0)) + marketValueMinor
        );

        holdingValsForHealth.push({
          symbol: h.instrument.symbol,
          name: h.instrument.name,
          assetType: h.instrument.assetType,
          sector: h.instrument.sector,
          marketValueMinor,
          dayChangePercent,
        });

        return {
          id: h.id,
          symbol: h.instrument.symbol,
          name: h.instrument.name,
          assetType: h.instrument.assetType,
          sector: h.instrument.sector,
          quantity: qty.toString(),
          avgCostDisplay: formatMoney(h.avgCostMinor, portCurrency),
          currentPriceDisplay: formatMoney(quote.priceMinor, instCurrency),
          marketValueMinor: marketValueMinor.toString(),
          marketValueDisplay: formatMoney(marketValueMinor, portCurrency),
          pnlMinor: pnlMinor.toString(),
          pnlDisplay: formatMoney(pnlMinor, portCurrency, { signed: true }),
          pnlPercent,
          dayChangePercent,
        };
      })
    );

    const cashMinor = portfolio.cashBalanceMinor;
    const totalValueMinor = cashMinor + investedValueMinor;
    const previousTotalMinor = cashMinor + previousInvestedValueMinor;
    const dayChangeMinor = totalValueMinor - previousTotalMinor;
    const dayChangePercent = calcPercentChange(totalValueMinor, previousTotalMinor);
    const totalPnlMinor = totalValueMinor - portfolio.startingCashMinor;
    const totalPnlPercent = calcPercentChange(totalValueMinor, portfolio.startingCashMinor);

    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);
    const weeklyTradesCount = portfolio.trades.filter((t) => t.executedAt >= weekAgo).length;

    const health = computePortfolioHealth({
      holdings: holdingValsForHealth,
      cashMinor,
      totalValueMinor,
      totalReturnPercent: totalPnlPercent,
      recentWeeklyTradesCount: weeklyTradesCount,
      hasSafetyExitsCount: portfolio.orders.length,
    });

    if (health.diversificationScore >= 65) {
      const wellSpread = await prisma.badge.findUnique({ where: { slug: "well-spread" } });
      if (wellSpread) {
        await prisma.userBadge
          .upsert({
            where: { userId_badgeId: { userId: user.id, badgeId: wellSpread.id } },
            update: {},
            create: { userId: user.id, badgeId: wellSpread.id },
          })
          .catch(() => undefined);
      }
    }

    const benchmarkComparison = computeBenchmarkComparison(totalPnlPercent, benchmarkSymbol);

    if (cashMinor > BigInt(0)) {
      assetTypeMap.set("Virtual cash", cashMinor);
      sectorMap.set("Cash reserve", cashMinor);
    }

    const toSliceList = (map: Map<string, bigint>) =>
      Array.from(map.entries()).map(([name, val]) => {
        const pct =
          totalValueMinor > BigInt(0)
            ? Number(
                new Decimal(val.toString())
                  .div(totalValueMinor.toString())
                  .mul(100)
                  .toDecimalPlaces(1)
                  .toFixed(1)
              )
            : 0;
        return {
          name,
          value: Number(val) / 100,
          valueDisplay: formatMoney(val, portCurrency),
          percent: pct,
        };
      });

    return jsonOk({
      portfolio: {
        id: portfolio.id,
        name: portfolio.name,
        styleLabel: portfolio.styleLabel,
        currency: portCurrency,
        totalValueMinor: totalValueMinor.toString(),
        totalValueNumeric: Number(totalValueMinor) / 100,
        totalValueDisplay: formatMoney(totalValueMinor, portCurrency),
        cashBalanceMinor: cashMinor.toString(),
        cashDisplay: formatMoney(cashMinor, portCurrency),
        investedDisplay: formatMoney(investedValueMinor, portCurrency),
        cashPercent:
          totalValueMinor > BigInt(0)
            ? Number(
                new Decimal(cashMinor.toString())
                  .div(totalValueMinor.toString())
                  .mul(100)
                  .toDecimalPlaces(1)
                  .toFixed(1)
              )
            : 100,
        dayChangeMinor: dayChangeMinor.toString(),
        dayChangeDisplay: formatMoney(dayChangeMinor, portCurrency, { signed: true }),
        dayChangePercent,
        totalPnlMinor: totalPnlMinor.toString(),
        totalPnlDisplay: formatMoney(totalPnlMinor, portCurrency, { signed: true }),
        totalPnlPercent,
        holdings,
        allocationByAssetType: toSliceList(assetTypeMap),
        allocationBySector: toSliceList(sectorMap),
        health,
        benchmarkComparison,
        recentTrades: portfolio.trades.slice(0, 15).map((t) => ({
          id: t.id,
          symbol: t.instrument.symbol,
          name: t.instrument.name,
          side: t.side,
          quantity: t.quantity.toString(),
          priceDisplay: formatMoney(t.priceMinor, t.instrument.currency as SupportedCurrency),
          totalDisplay: formatMoney(t.totalMinor, portCurrency),
          executedAt: t.executedAt.toISOString(),
        })),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
