import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { BRAND, SupportedCurrency } from "@/lib/brand";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney, toMinor } from "@/lib/money";
import { createPortfolioSchema } from "@/lib/validators/schemas";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to see your portfolios.", 401);
    }

    const portfolios = await prisma.portfolio.findMany({
      where: { userId: user.id, isChallengeSandbox: false },
      orderBy: [{ isDefault: "desc" }, { createdAt: "asc" }],
      include: {
        _count: { select: { holdings: true, orders: true } },
      },
    });

    return jsonOk({
      portfolios: portfolios.map((p) => {
        const currency = p.currency as SupportedCurrency;
        return {
          id: p.id,
          name: p.name,
          styleLabel: p.styleLabel,
          currency,
          isDefault: p.isDefault,
          cashBalanceMinor: p.cashBalanceMinor.toString(),
          cashDisplay: formatMoney(p.cashBalanceMinor, currency),
          startingCashDisplay: formatMoney(p.startingCashMinor, currency),
          holdingsCount: p._count.holdings,
          ordersCount: p._count.orders,
        };
      }),
    });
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

    const count = await prisma.portfolio.count({
      where: { userId: user.id, isChallengeSandbox: false },
    });
    if (count >= 8) {
      return jsonError("You can keep up to 8 practice portfolios at once.", 400);
    }

    const body = await req.json().catch(() => null);
    const parsed = createPortfolioSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your portfolio details.", 400);
    }

    const currency = parsed.data.currency as SupportedCurrency;
    const startingCashMinor = parsed.data.startingCashDisplay
      ? toMinor(parsed.data.startingCashDisplay)
      : BRAND.defaultStartingCash[currency];

    const created = await prisma.portfolio.create({
      data: {
        userId: user.id,
        name: parsed.data.name,
        styleLabel: parsed.data.styleLabel,
        currency,
        startingCashMinor,
        cashBalanceMinor: startingCashMinor,
        isDefault: false,
      },
    });

    return jsonOk(
      {
        portfolio: {
          id: created.id,
          name: created.name,
          styleLabel: created.styleLabel,
          currency,
        },
      },
      201
    );
  } catch (err) {
    return serverError(err);
  }
}
