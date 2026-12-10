import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, getClientIp, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { placeOrderSchema } from "@/lib/validators/schemas";
import { placePaperOrder } from "@/lib/trading/engine";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

const ORDER_TYPE_LABELS: Record<string, string> = {
  MARKET: "Buy/sell now",
  LIMIT: "At my price",
  STOP_LOSS: "Safety exit",
  TAKE_PROFIT: "Take profit",
};

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to see your orders.", 401);
    }

    const statusFilter = req.nextUrl.searchParams.get("status");
    const sideFilter = req.nextUrl.searchParams.get("side");
    const portfolioIdFilter = req.nextUrl.searchParams.get("portfolioId");
    const format = req.nextUrl.searchParams.get("format");

    const orders = await prisma.order.findMany({
      where: {
        portfolio: { userId: user.id },
        ...(portfolioIdFilter ? { portfolioId: portfolioIdFilter } : {}),
        ...(statusFilter && statusFilter !== "ALL" ? { status: statusFilter as never } : {}),
        ...(sideFilter && sideFilter !== "ALL" ? { side: sideFilter as never } : {}),
      },
      include: {
        instrument: {
          select: { symbol: true, name: true, currency: true, exchange: true },
        },
        portfolio: {
          select: { id: true, name: true, currency: true },
        },
        trades: {
          take: 1,
          select: { priceMinor: true, totalMinor: true, executedAt: true },
        },
      },
      orderBy: { createdAt: "desc" },
      take: 200,
    });

    if (format === "csv") {
      const headers = [
        "Order ID",
        "Date",
        "Symbol",
        "Name",
        "Side",
        "Type",
        "Quantity",
        "Status",
        "Reason",
        "Fee",
      ];
      const rows = orders.map((o) => {
        const portCurrency = o.portfolio.currency as SupportedCurrency;
        return [
          o.id,
          o.createdAt.toISOString(),
          o.instrument.symbol,
          `"${o.instrument.name.replace(/"/g, '""')}"`,
          o.side,
          ORDER_TYPE_LABELS[o.orderType] ?? o.orderType,
          o.quantity.toString(),
          o.status,
          `"${o.statusReason.replace(/"/g, '""')}"`,
          formatMoney(o.brokerageFeeMinor, portCurrency),
        ].join(",");
      });

      const csvContent = [headers.join(","), ...rows].join("\n");
      return new NextResponse(csvContent, {
        status: 200,
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": 'attachment; filename="baseline-orders.csv"',
        },
      });
    }

    const mapped = orders.map((o) => {
      const portCurrency = o.portfolio.currency as SupportedCurrency;
      const instCurrency = o.instrument.currency as SupportedCurrency;
      const trade = o.trades[0];
      return {
        id: o.id,
        symbol: o.instrument.symbol,
        name: o.instrument.name,
        exchange: o.instrument.exchange,
        portfolioId: o.portfolioId,
        portfolioName: o.portfolio.name,
        side: o.side,
        orderType: o.orderType,
        orderTypeLabel: ORDER_TYPE_LABELS[o.orderType] ?? o.orderType,
        quantity: o.quantity.toString(),
        limitPriceDisplay: o.limitPriceMinor ? formatMoney(o.limitPriceMinor, instCurrency) : null,
        stopPriceDisplay: o.stopPriceMinor ? formatMoney(o.stopPriceMinor, instCurrency) : null,
        takeProfitPriceDisplay: o.takeProfitPriceMinor
          ? formatMoney(o.takeProfitPriceMinor, instCurrency)
          : null,
        fillPriceDisplay: trade ? formatMoney(trade.priceMinor, instCurrency) : null,
        feeDisplay: formatMoney(o.brokerageFeeMinor, portCurrency),
        status: o.status,
        statusReason: o.statusReason,
        isOutsideMarketHours: o.isOutsideMarketHours,
        createdAt: o.createdAt.toISOString(),
        executedAt: o.executedAt?.toISOString() ?? null,
      };
    });

    return jsonOk({ orders: mapped });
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
      return jsonError("Sign in to place a practice order.", 401);
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`order:${user.id}:${ip}`, 40, 60 * 1000);
    if (!rate.allowed) {
      return jsonError(
        "You're placing orders very quickly. Wait a few seconds and try again.",
        429
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = placeOrderSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(
        parsed.error.issues[0]?.message ?? "Check your order details and try again.",
        400
      );
    }

    const afterHoursPractice = Boolean(user.profile?.afterHoursPractice);

    const result = await placePaperOrder({
      userId: user.id,
      portfolioId: parsed.data.portfolioId,
      symbol: parsed.data.symbol,
      side: parsed.data.side,
      orderType: parsed.data.orderType,
      quantity: parsed.data.quantity,
      leverage: parsed.data.leverage,
      limitPriceDisplay: parsed.data.limitPriceDisplay,
      stopPriceDisplay: parsed.data.stopPriceDisplay,
      takeProfitPriceDisplay: parsed.data.takeProfitPriceDisplay,
      idempotencyKey: parsed.data.idempotencyKey,
      note: parsed.data.note,
      confidenceLevel: parsed.data.confidenceLevel,
      afterHoursPractice,
    });

    if (result.order.status === "DONE") {
      const badge = await prisma.badge.findUnique({ where: { slug: "first-trade" } });
      if (badge) {
        await prisma.userBadge.upsert({
          where: { userId_badgeId: { userId: user.id, badgeId: badge.id } },
          update: {},
          create: { userId: user.id, badgeId: badge.id },
        });
      }

      if (parsed.data.side === "SELL") {
        const profitTrade = await prisma.trade.findFirst({
          where: { orderId: result.order.id, realizedPnlMinor: { gt: BigInt(0) } },
        });
        if (profitTrade) {
          const profitBadge = await prisma.badge.findUnique({ where: { slug: "first-profit" } });
          if (profitBadge) {
            await prisma.userBadge.upsert({
              where: { userId_badgeId: { userId: user.id, badgeId: profitBadge.id } },
              update: {},
              create: { userId: user.id, badgeId: profitBadge.id },
            });
          }
        }
      }
    }

    return jsonOk(result, result.ok ? 201 : 400);
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "PORTFOLIO_NOT_FOUND")
        return jsonError("We couldn't find that portfolio.", 404);
      if (err.message === "INSTRUMENT_NOT_TRADABLE")
        return jsonError("That item isn't open for trading.", 400);
      if (err.message === "FEATURE_LOCKED")
        return jsonError("Finish the matching course quiz to unlock this feature.", 403);
      if (err.message.startsWith("LOCKED:"))
        return jsonError(err.message.replace("LOCKED:", ""), 403);
      if (err.message === "INVALID_LIMIT_PRICE")
        return jsonError("Enter a price above zero for your limit order.", 400);
      if (err.message === "INVALID_STOP_PRICE")
        return jsonError("Enter a safety exit price above zero.", 400);
      if (err.message === "INVALID_TAKE_PROFIT_PRICE")
        return jsonError("Enter a target profit price above zero.", 400);
    }
    return serverError(err);
  }
}
