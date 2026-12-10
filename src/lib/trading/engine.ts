import Decimal from "decimal.js";
import { HoldingSide, Order, OrderSide, OrderType, Prisma } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SupportedCurrency } from "@/lib/brand";
import {
  calcBrokerageFeeMinor,
  calcSlippagePriceMinor,
  convertMinorCurrency,
  formatMoney,
  multiplyPriceByQuantity,
  toMinor,
} from "@/lib/money";
import { getMarketDataProvider } from "@/lib/market/provider";
import { getUserUnlocks, UNLOCK_REQUIREMENTS } from "@/lib/auth/unlocks";

export interface PlaceOrderInput {
  userId: string;
  portfolioId: string;
  symbol: string;
  side: "BUY" | "SELL" | "SHORT" | "COVER";
  orderType: "MARKET" | "LIMIT" | "STOP_LOSS" | "TAKE_PROFIT";
  quantity: string | number;
  leverage?: 1 | 2;
  limitPriceDisplay?: string | number;
  stopPriceDisplay?: string | number;
  takeProfitPriceDisplay?: string | number;
  idempotencyKey: string;
  note?: string;
  confidenceLevel?: number;
  afterHoursPractice?: boolean;
  now?: Date;
}

export interface PlaceOrderResult {
  ok: boolean;
  order: {
    id: string;
    status: string;
    statusReason: string;
    side: string;
    orderType: string;
    quantity: string;
    symbol: string;
  };
  message: string;
  cashBalanceMinor?: string;
}

function serializeOrderSummary(order: Order, symbol: string) {
  return {
    id: order.id,
    status: order.status,
    statusReason: order.statusReason,
    side: order.side,
    orderType: order.orderType,
    quantity: order.quantity.toString(),
    symbol,
  };
}

export async function placePaperOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const existing = await prisma.order.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: { instrument: true, portfolio: true },
  });
  if (existing) {
    return {
      ok: existing.status !== "REJECTED",
      order: serializeOrderSummary(existing, existing.instrument.symbol),
      message: existing.statusReason,
      cashBalanceMinor: existing.portfolio.cashBalanceMinor.toString(),
    };
  }

  const portfolio = await prisma.portfolio.findFirst({
    where: { id: input.portfolioId, userId: input.userId },
  });
  if (!portfolio) throw new Error("PORTFOLIO_NOT_FOUND");

  const instrument = await prisma.instrument.findUnique({
    where: { symbol: input.symbol.toUpperCase() },
  });
  if (!instrument || instrument.isBenchmark) throw new Error("INSTRUMENT_NOT_TRADABLE");

  const unlocks = await getUserUnlocks(input.userId);
  const leverage = input.leverage ?? 1;

  if (instrument.unlockFeature && !unlocks[instrument.unlockFeature]) {
    throw new Error(`LOCKED:${UNLOCK_REQUIREMENTS[instrument.unlockFeature].requirementText}`);
  }
  if ((input.side === "SHORT" || input.side === "COVER") && !unlocks.SHORTING) {
    throw new Error(`LOCKED:${UNLOCK_REQUIREMENTS.SHORTING.requirementText}`);
  }
  if (leverage > 1 && !unlocks.LEVERAGE) {
    throw new Error(`LOCKED:${UNLOCK_REQUIREMENTS.LEVERAGE.requirementText}`);
  }

  const qtyDecimal = new Decimal(input.quantity.toString());
  if (!qtyDecimal.isFinite() || qtyDecimal.lte(0)) throw new Error("INVALID_QUANTITY");

  let limitPriceMinor: bigint | null = null;
  let stopPriceMinor: bigint | null = null;
  let takeProfitPriceMinor: bigint | null = null;

  if (input.orderType === "LIMIT") {
    if (input.limitPriceDisplay === undefined || Number(input.limitPriceDisplay) <= 0) {
      throw new Error("INVALID_LIMIT_PRICE");
    }
    limitPriceMinor = toMinor(input.limitPriceDisplay);
  } else if (input.orderType === "STOP_LOSS") {
    if (input.stopPriceDisplay === undefined || Number(input.stopPriceDisplay) <= 0) {
      throw new Error("INVALID_STOP_PRICE");
    }
    stopPriceMinor = toMinor(input.stopPriceDisplay);
  } else if (input.orderType === "TAKE_PROFIT") {
    if (input.takeProfitPriceDisplay === undefined || Number(input.takeProfitPriceDisplay) <= 0) {
      throw new Error("INVALID_TAKE_PROFIT_PRICE");
    }
    takeProfitPriceMinor = toMinor(input.takeProfitPriceDisplay);
  }

  const provider = getMarketDataProvider();
  const now = input.now ?? new Date();
  const quote = await provider.getQuote(
    instrument.symbol,
    instrument.latestPriceMinor,
    instrument.previousCloseMinor,
    now
  );
  const marketStatus = provider.getMarketStatus(instrument.exchange, now);
  const canFillNow = marketStatus.isOpen || Boolean(input.afterHoursPractice);

  const portfolioCurrency = portfolio.currency as SupportedCurrency;
  const instrumentCurrency = instrument.currency as SupportedCurrency;

  let isTriggerReady = true;
  if (input.orderType === "LIMIT" && limitPriceMinor !== null) {
    isTriggerReady =
      input.side === "BUY" || input.side === "COVER"
        ? quote.priceMinor <= limitPriceMinor
        : quote.priceMinor >= limitPriceMinor;
  } else if (input.orderType === "STOP_LOSS" && stopPriceMinor !== null) {
    isTriggerReady =
      input.side === "SELL"
        ? quote.priceMinor <= stopPriceMinor
        : quote.priceMinor >= stopPriceMinor;
  } else if (input.orderType === "TAKE_PROFIT" && takeProfitPriceMinor !== null) {
    isTriggerReady =
      input.side === "SELL"
        ? quote.priceMinor >= takeProfitPriceMinor
        : quote.priceMinor <= takeProfitPriceMinor;
  }

  const refPriceMinor =
    limitPriceMinor ?? stopPriceMinor ?? takeProfitPriceMinor ?? quote.priceMinor;

  const { fillPriceMinor, perUnitSlippageMinor } =
    input.orderType === "MARKET"
      ? calcSlippagePriceMinor(quote.priceMinor, input.side)
      : { fillPriceMinor: quote.priceMinor, perUnitSlippageMinor: BigInt(0) };

  const notionalInInstrument = multiplyPriceByQuantity(
    canFillNow && isTriggerReady ? fillPriceMinor : refPriceMinor,
    qtyDecimal
  );
  const notionalInPortfolio = convertMinorCurrency(
    notionalInInstrument,
    instrumentCurrency,
    portfolioCurrency
  );
  const marginRequiredPortfolio =
    leverage > 1 ? notionalInPortfolio / BigInt(leverage) : notionalInPortfolio;
  const brokerageFeeMinor = calcBrokerageFeeMinor(notionalInPortfolio);
  const totalSlippagePortfolio = convertMinorCurrency(
    multiplyPriceByQuantity(perUnitSlippageMinor, qtyDecimal),
    instrumentCurrency,
    portfolioCurrency
  );

  const prismaOrderType = input.orderType as OrderType;
  const holdingSide: HoldingSide =
    input.side === "SHORT" || input.side === "COVER" ? HoldingSide.SHORT : HoldingSide.LONG;

  return prisma.$transaction(async (tx) => {
    const freshPortfolio = await tx.portfolio.findUniqueOrThrow({ where: { id: portfolio.id } });
    const existingHolding = await tx.holding.findUnique({
      where: {
        portfolioId_instrumentId_side: {
          portfolioId: portfolio.id,
          instrumentId: instrument.id,
          side: holdingSide,
        },
      },
    });

    if (input.side === "BUY" || input.side === "SHORT") {
      const requiredMinor = marginRequiredPortfolio + brokerageFeeMinor;
      if (freshPortfolio.cashBalanceMinor < requiredMinor) {
        const shortfall = requiredMinor - freshPortfolio.cashBalanceMinor;
        const reason = `You need ${formatMoney(shortfall, portfolioCurrency)} more in virtual cash to place this order (including the ${formatMoney(brokerageFeeMinor, portfolioCurrency)} tiny trading fee).`;
        const rejected = await tx.order.create({
          data: {
            portfolioId: portfolio.id,
            instrumentId: instrument.id,
            idempotencyKey: input.idempotencyKey,
            side: input.side as OrderSide,
            orderType: prismaOrderType,
            quantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
            leverage: new Prisma.Decimal(leverage),
            limitPriceMinor,
            stopPriceMinor,
            takeProfitPriceMinor,
            status: "REJECTED",
            statusReason: reason,
            brokerageFeeMinor: BigInt(0),
            slippageMinor: BigInt(0),
            isOutsideMarketHours: !marketStatus.isOpen,
          },
        });
        return {
          ok: false,
          order: serializeOrderSummary(rejected, instrument.symbol),
          message: reason,
          cashBalanceMinor: freshPortfolio.cashBalanceMinor.toString(),
        };
      }
    } else {
      const heldQty = existingHolding
        ? new Decimal(existingHolding.quantity.toString())
        : new Decimal(0);
      if (heldQty.lt(qtyDecimal)) {
        const reason =
          input.side === "COVER"
            ? `You only have ${heldQty.toString()} borrowed ${instrument.symbol} shares open to cover.`
            : `You only hold ${heldQty.toString()} ${instrument.symbol} right now, so you cannot sell ${qtyDecimal.toString()}.`;
        const rejected = await tx.order.create({
          data: {
            portfolioId: portfolio.id,
            instrumentId: instrument.id,
            idempotencyKey: input.idempotencyKey,
            side: input.side as OrderSide,
            orderType: prismaOrderType,
            quantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
            leverage: new Prisma.Decimal(leverage),
            limitPriceMinor,
            stopPriceMinor,
            takeProfitPriceMinor,
            status: "REJECTED",
            statusReason: reason,
            brokerageFeeMinor: BigInt(0),
            slippageMinor: BigInt(0),
            isOutsideMarketHours: !marketStatus.isOpen,
          },
        });
        return {
          ok: false,
          order: serializeOrderSummary(rejected, instrument.symbol),
          message: reason,
          cashBalanceMinor: freshPortfolio.cashBalanceMinor.toString(),
        };
      }
    }

    if (!canFillNow || !isTriggerReady) {
      let reason = `The ${instrument.exchange} market is closed right now. Your order is waiting and will go through when trading opens.`;
      if (canFillNow && !isTriggerReady) {
        if (input.orderType === "STOP_LOSS") {
          reason = `Safety exit set for ${instrument.symbol} at ${formatMoney(stopPriceMinor ?? BigInt(0), instrumentCurrency)}.`;
        } else if (input.orderType === "TAKE_PROFIT") {
          reason = `Take profit set for ${instrument.symbol} at ${formatMoney(takeProfitPriceMinor ?? BigInt(0), instrumentCurrency)}.`;
        } else {
          reason = `Waiting for ${instrument.symbol} to reach your price of ${formatMoney(limitPriceMinor ?? BigInt(0), instrumentCurrency)}.`;
        }
      }

      const waitingOrder = await tx.order.create({
        data: {
          portfolioId: portfolio.id,
          instrumentId: instrument.id,
          idempotencyKey: input.idempotencyKey,
          side: input.side as OrderSide,
          orderType: prismaOrderType,
          quantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
          leverage: new Prisma.Decimal(leverage),
          limitPriceMinor,
          stopPriceMinor,
          takeProfitPriceMinor,
          status: "WAITING",
          statusReason: reason,
          brokerageFeeMinor,
          slippageMinor: BigInt(0),
          isOutsideMarketHours: !marketStatus.isOpen,
        },
      });

      if (input.note && input.note.trim().length > 0) {
        await tx.journalEntry.create({
          data: {
            userId: input.userId,
            orderId: waitingOrder.id,
            portfolioId: portfolio.id,
            instrumentId: instrument.id,
            reasonText: input.note.trim(),
            confidenceLevel: input.confidenceLevel ?? 3,
          },
        });
      }

      return {
        ok: true,
        order: serializeOrderSummary(waitingOrder, instrument.symbol),
        message: reason,
        cashBalanceMinor: freshPortfolio.cashBalanceMinor.toString(),
      };
    }

    const fillUnitPortfolioMinor = convertMinorCurrency(
      fillPriceMinor,
      instrumentCurrency,
      portfolioCurrency
    );
    const tradeTotalPortfolio = multiplyPriceByQuantity(fillUnitPortfolioMinor, qtyDecimal);
    const marginUpfront =
      leverage > 1 ? tradeTotalPortfolio / BigInt(leverage) : tradeTotalPortfolio;

    let newCashMinor = freshPortfolio.cashBalanceMinor;
    let realizedPnlMinor: bigint | null = null;

    if (input.side === "BUY" || input.side === "SHORT") {
      newCashMinor = freshPortfolio.cashBalanceMinor - marginUpfront - brokerageFeeMinor;
      if (existingHolding) {
        const oldQty = new Decimal(existingHolding.quantity.toString());
        const newQty = oldQty.plus(qtyDecimal);
        const oldCostTotal = multiplyPriceByQuantity(existingHolding.avgCostMinor, oldQty);
        const combinedCost = oldCostTotal + tradeTotalPortfolio;
        const avgCostDec = new Decimal(combinedCost.toString())
          .div(newQty)
          .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
        await tx.holding.update({
          where: { id: existingHolding.id },
          data: {
            quantity: new Prisma.Decimal(newQty.toFixed(6)),
            avgCostMinor: BigInt(avgCostDec.toFixed(0)),
            leverage: new Prisma.Decimal(leverage),
          },
        });
      } else {
        await tx.holding.create({
          data: {
            portfolioId: portfolio.id,
            instrumentId: instrument.id,
            side: holdingSide,
            quantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
            avgCostMinor: fillUnitPortfolioMinor,
            leverage: new Prisma.Decimal(leverage),
          },
        });
      }
    } else if (input.side === "SELL") {
      newCashMinor = freshPortfolio.cashBalanceMinor + tradeTotalPortfolio - brokerageFeeMinor;
      const heldQty = new Decimal(existingHolding!.quantity.toString());
      const costBasisSold = multiplyPriceByQuantity(existingHolding!.avgCostMinor, qtyDecimal);
      realizedPnlMinor = tradeTotalPortfolio - costBasisSold - brokerageFeeMinor;

      const remainingQty = heldQty.minus(qtyDecimal);
      if (remainingQty.lte(new Decimal("0.000001"))) {
        await tx.holding.delete({ where: { id: existingHolding!.id } });
      } else {
        await tx.holding.update({
          where: { id: existingHolding!.id },
          data: { quantity: new Prisma.Decimal(remainingQty.toFixed(6)) },
        });
      }
    } else {
      // COVER short position: return initial collateral + (entry - current cover price) - fee
      const heldQty = new Decimal(existingHolding!.quantity.toString());
      const shortEntryTotal = multiplyPriceByQuantity(existingHolding!.avgCostMinor, qtyDecimal);
      const holdingLev = Math.max(1, Number(existingHolding!.leverage));
      const collateralReturned =
        holdingLev > 1 ? shortEntryTotal / BigInt(holdingLev) : shortEntryTotal;
      const rawShortProfit = shortEntryTotal - tradeTotalPortfolio;
      realizedPnlMinor = rawShortProfit - brokerageFeeMinor;
      newCashMinor =
        freshPortfolio.cashBalanceMinor + collateralReturned + rawShortProfit - brokerageFeeMinor;

      const remainingQty = heldQty.minus(qtyDecimal);
      if (remainingQty.lte(new Decimal("0.000001"))) {
        await tx.holding.delete({ where: { id: existingHolding!.id } });
      } else {
        await tx.holding.update({
          where: { id: existingHolding!.id },
          data: { quantity: new Prisma.Decimal(remainingQty.toFixed(6)) },
        });
      }
    }

    await tx.portfolio.update({
      where: { id: portfolio.id },
      data: { cashBalanceMinor: newCashMinor },
    });

    const verb =
      input.side === "BUY"
        ? "Bought"
        : input.side === "SELL"
          ? "Sold"
          : input.side === "SHORT"
            ? "Shorted"
            : "Covered";
    const fillMessage = `${verb} ${qtyDecimal.toString()} ${instrument.symbol} at ${formatMoney(fillPriceMinor, instrumentCurrency)}${leverage > 1 ? ` (${leverage}x leverage)` : ""}.`;

    const doneOrder = await tx.order.create({
      data: {
        portfolioId: portfolio.id,
        instrumentId: instrument.id,
        idempotencyKey: input.idempotencyKey,
        side: input.side as OrderSide,
        orderType: prismaOrderType,
        quantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
        filledQuantity: new Prisma.Decimal(qtyDecimal.toFixed(6)),
        leverage: new Prisma.Decimal(leverage),
        limitPriceMinor,
        stopPriceMinor,
        takeProfitPriceMinor,
        status: "DONE",
        statusReason: fillMessage,
        brokerageFeeMinor,
        slippageMinor: totalSlippagePortfolio,
        isOutsideMarketHours: !marketStatus.isOpen,
        executedAt: now,
      },
    });

    const trade = await tx.trade.create({
      data: {
        orderId: doneOrder.id,
        portfolioId: portfolio.id,
        instrumentId: instrument.id,
        side: doneOrder.side,
        quantity: doneOrder.quantity,
        priceMinor: fillPriceMinor,
        totalMinor: tradeTotalPortfolio,
        feeMinor: brokerageFeeMinor,
        slippageMinor: totalSlippagePortfolio,
        realizedPnlMinor,
        executedAt: now,
      },
    });

    if ((input.note && input.note.trim().length > 0) || realizedPnlMinor !== null) {
      await tx.journalEntry.create({
        data: {
          userId: input.userId,
          orderId: doneOrder.id,
          tradeId: trade.id,
          portfolioId: portfolio.id,
          instrumentId: instrument.id,
          reasonText:
            input.note && input.note.trim().length > 0
              ? input.note.trim()
              : `Closed position in ${instrument.symbol}.`,
          confidenceLevel: input.confidenceLevel ?? 3,
          outcomePnlMinor: realizedPnlMinor,
          reflectionPrompt:
            realizedPnlMinor !== null
              ? realizedPnlMinor >= BigInt(0)
                ? "This closed in profit. Did your plan play out the way you expected?"
                : "This closed at a small loss. What would you watch differently next time?"
              : null,
        },
      });
    }

    await tx.auditLog.create({
      data: {
        userId: input.userId,
        portfolioId: portfolio.id,
        action: "ORDER_FILLED",
        entityType: "Trade",
        entityId: trade.id,
        metadataJson: {
          symbol: instrument.symbol,
          side: input.side,
          type: input.orderType,
          leverage,
          qty: qtyDecimal.toString(),
          fillPriceMinor: fillPriceMinor.toString(),
        },
      },
    });

    return {
      ok: true,
      order: serializeOrderSummary(doneOrder, instrument.symbol),
      message: fillMessage,
      cashBalanceMinor: newCashMinor.toString(),
    };
  });
}

export async function cancelPaperOrder(orderId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, portfolio: { userId } },
    include: { instrument: true },
  });
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.status !== "WAITING") throw new Error("ORDER_NOT_WAITING");

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      status: "CANCELLED",
      statusReason: "Cancelled by you before it went through.",
    },
  });

  await prisma.auditLog.create({
    data: {
      userId,
      portfolioId: order.portfolioId,
      action: "ORDER_CANCELLED",
      entityType: "Order",
      entityId: order.id,
      metadataJson: { symbol: order.instrument.symbol },
    },
  });

  return updated;
}

export async function evaluateWaitingOrders(
  portfolioId: string,
  userId: string,
  options?: { forceMarketOpen?: boolean; now?: Date }
): Promise<number> {
  const waitingOrders = await prisma.order.findMany({
    where: { portfolioId, status: "WAITING", portfolio: { userId } },
    include: { instrument: true, portfolio: true, journalEntry: true },
  });
  if (waitingOrders.length === 0) return 0;

  const provider = getMarketDataProvider();
  const now = options?.now ?? new Date();
  let filledCount = 0;

  for (const ord of waitingOrders) {
    const status = provider.getMarketStatus(ord.instrument.exchange, now);
    if (!status.isOpen && !options?.forceMarketOpen) continue;

    const quote = await provider.getQuote(
      ord.instrument.symbol,
      ord.instrument.latestPriceMinor,
      ord.instrument.previousCloseMinor,
      now
    );

    let triggered = false;
    if (ord.orderType === "MARKET") {
      triggered = true;
    } else if (ord.orderType === "LIMIT" && ord.limitPriceMinor !== null) {
      triggered =
        ord.side === "BUY" || ord.side === "COVER"
          ? quote.priceMinor <= ord.limitPriceMinor
          : quote.priceMinor >= ord.limitPriceMinor;
    } else if (ord.orderType === "STOP_LOSS" && ord.stopPriceMinor !== null) {
      triggered =
        ord.side === "SELL"
          ? quote.priceMinor <= ord.stopPriceMinor
          : quote.priceMinor >= ord.stopPriceMinor;
    } else if (ord.orderType === "TAKE_PROFIT" && ord.takeProfitPriceMinor !== null) {
      triggered =
        ord.side === "SELL"
          ? quote.priceMinor >= ord.takeProfitPriceMinor
          : quote.priceMinor <= ord.takeProfitPriceMinor;
    }

    if (!triggered) continue;

    const portfolioCurrency = ord.portfolio.currency as SupportedCurrency;
    const instrumentCurrency = ord.instrument.currency as SupportedCurrency;
    const qtyDecimal = new Decimal(ord.quantity.toString());

    const fillPriceMinor = quote.priceMinor;
    const fillUnitPortfolioMinor = convertMinorCurrency(
      fillPriceMinor,
      instrumentCurrency,
      portfolioCurrency
    );
    const tradeTotalPortfolio = multiplyPriceByQuantity(fillUnitPortfolioMinor, qtyDecimal);
    const fee =
      ord.brokerageFeeMinor > BigInt(0)
        ? ord.brokerageFeeMinor
        : calcBrokerageFeeMinor(tradeTotalPortfolio);

    await prisma.$transaction(async (tx) => {
      const freshPort = await tx.portfolio.findUniqueOrThrow({ where: { id: ord.portfolioId } });
      const existingHolding = await tx.holding.findUnique({
        where: {
          portfolioId_instrumentId_side: {
            portfolioId: ord.portfolioId,
            instrumentId: ord.instrumentId,
            side: ord.side === "SHORT" || ord.side === "COVER" ? "SHORT" : "LONG",
          },
        },
      });

      let realizedPnlMinor: bigint | null = null;

      if (ord.side === "BUY" || ord.side === "SHORT") {
        if (freshPort.cashBalanceMinor < tradeTotalPortfolio + fee) {
          await tx.order.update({
            where: { id: ord.id },
            data: {
              status: "REJECTED",
              statusReason: "Not enough virtual cash left when the order tried to fill.",
            },
          });
          return;
        }
        await tx.portfolio.update({
          where: { id: freshPort.id },
          data: { cashBalanceMinor: freshPort.cashBalanceMinor - tradeTotalPortfolio - fee },
        });
        if (existingHolding) {
          const oldQty = new Decimal(existingHolding.quantity.toString());
          const newQty = oldQty.plus(qtyDecimal);
          const combined =
            multiplyPriceByQuantity(existingHolding.avgCostMinor, oldQty) + tradeTotalPortfolio;
          const avgCost = BigInt(
            new Decimal(combined.toString())
              .div(newQty)
              .toDecimalPlaces(0, Decimal.ROUND_HALF_UP)
              .toFixed(0)
          );
          await tx.holding.update({
            where: { id: existingHolding.id },
            data: { quantity: new Prisma.Decimal(newQty.toFixed(6)), avgCostMinor: avgCost },
          });
        } else {
          await tx.holding.create({
            data: {
              portfolioId: freshPort.id,
              instrumentId: ord.instrumentId,
              side: ord.side === "SHORT" ? "SHORT" : "LONG",
              quantity: ord.quantity,
              avgCostMinor: fillUnitPortfolioMinor,
            },
          });
        }
      } else {
        const heldQty = existingHolding
          ? new Decimal(existingHolding.quantity.toString())
          : new Decimal(0);
        if (heldQty.lt(qtyDecimal)) {
          await tx.order.update({
            where: { id: ord.id },
            data: {
              status: "REJECTED",
              statusReason: "Not enough shares held when the order tried to fill.",
            },
          });
          return;
        }
        const costBasisSold = multiplyPriceByQuantity(existingHolding!.avgCostMinor, qtyDecimal);
        realizedPnlMinor =
          ord.side === "COVER"
            ? costBasisSold - tradeTotalPortfolio - fee
            : tradeTotalPortfolio - costBasisSold - fee;

        const nextCash =
          ord.side === "COVER"
            ? freshPort.cashBalanceMinor +
              costBasisSold +
              (costBasisSold - tradeTotalPortfolio) -
              fee
            : freshPort.cashBalanceMinor + tradeTotalPortfolio - fee;

        await tx.portfolio.update({
          where: { id: freshPort.id },
          data: { cashBalanceMinor: nextCash },
        });
        const remaining = heldQty.minus(qtyDecimal);
        if (remaining.lte(new Decimal("0.000001"))) {
          await tx.holding.delete({ where: { id: existingHolding!.id } });
        } else {
          await tx.holding.update({
            where: { id: existingHolding!.id },
            data: { quantity: new Prisma.Decimal(remaining.toFixed(6)) },
          });
        }
      }

      const msg = `${ord.side === "BUY" ? "Bought" : ord.side === "SELL" ? "Sold" : ord.side === "SHORT" ? "Shorted" : "Covered"} ${qtyDecimal.toString()} ${ord.instrument.symbol} at ${formatMoney(fillPriceMinor, instrumentCurrency)}.`;
      await tx.order.update({
        where: { id: ord.id },
        data: {
          status: "DONE",
          filledQuantity: ord.quantity,
          statusReason: msg,
          executedAt: now,
        },
      });

      const trade = await tx.trade.create({
        data: {
          orderId: ord.id,
          portfolioId: ord.portfolioId,
          instrumentId: ord.instrumentId,
          side: ord.side,
          quantity: ord.quantity,
          priceMinor: fillPriceMinor,
          totalMinor: tradeTotalPortfolio,
          feeMinor: fee,
          slippageMinor: BigInt(0),
          realizedPnlMinor,
          executedAt: now,
        },
      });

      if (ord.journalEntry && realizedPnlMinor !== null) {
        await tx.journalEntry.update({
          where: { id: ord.journalEntry.id },
          data: {
            tradeId: trade.id,
            outcomePnlMinor: realizedPnlMinor,
            reflectionPrompt:
              realizedPnlMinor >= BigInt(0)
                ? "This closed in profit. Did your plan play out the way you expected?"
                : "This closed at a small loss. What would you watch differently next time?",
          },
        });
      }

      filledCount += 1;
    });
  }

  return filledCount;
}
