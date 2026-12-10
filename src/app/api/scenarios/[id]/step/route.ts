import { NextRequest } from "next/server";
import { z } from "zod";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { toMinor, multiplyPriceByQuantity } from "@/lib/money";

const stepSchema = z.object({
  action: z.enum(["ADVANCE", "BUY", "SELL"]),
  symbol: z.string().optional(),
  quantity: z.number().positive().optional(),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const scenario = await prisma.scenario.findUnique({ where: { id } });
    if (!scenario) return jsonError("Scenario not found.", 404);

    const run = await prisma.portfolio.findFirst({
      where: { userId: user.id, scenarioId: scenario.id },
      include: { holdings: { include: { instrument: true } } },
    });
    if (!run) return jsonError("Start this scenario first.", 400);

    const frozen = scenario.frozenDataJson as {
      steps: Array<{ label: string; prices: Record<string, number> }>;
    };
    const currentIdx = Math.min(run.scenarioStepIndex, frozen.steps.length - 1);
    const stepData = frozen.steps[currentIdx]!;

    const body = await req.json().catch(() => null);
    const parsed = stepSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid scenario step.", 400);

    if (parsed.data.action === "ADVANCE") {
      const nextIdx = Math.min(currentIdx + 1, frozen.steps.length - 1);
      await prisma.portfolio.update({
        where: { id: run.id },
        data: { scenarioStepIndex: nextIdx },
      });
      return jsonOk({ stepIndex: nextIdx, label: frozen.steps[nextIdx]?.label });
    }

    const sym = parsed.data.symbol?.toUpperCase();
    const qty = parsed.data.quantity;
    if (!sym || !qty || stepData.prices[sym] === undefined) {
      return jsonError("Pick a valid asset and quantity for this scenario.", 400);
    }

    const inst = await prisma.instrument.findUnique({ where: { symbol: sym } });
    if (!inst) return jsonError("Instrument not found.", 404);

    const priceMinor = toMinor(stepData.prices[sym]!);
    const qtyDec = new Decimal(qty);
    const totalMinor = multiplyPriceByQuantity(priceMinor, qtyDec);

    const existingHolding = run.holdings.find((h) => h.instrumentId === inst.id);

    if (parsed.data.action === "BUY") {
      if (run.cashBalanceMinor < totalMinor) {
        return jsonError("Not enough virtual cash in this scenario sandbox.", 400);
      }
      await prisma.$transaction(async (tx) => {
        await tx.portfolio.update({
          where: { id: run.id },
          data: { cashBalanceMinor: run.cashBalanceMinor - totalMinor },
        });
        if (existingHolding) {
          const nextQty = new Decimal(existingHolding.quantity.toString()).plus(qtyDec);
          await tx.holding.update({
            where: { id: existingHolding.id },
            data: { quantity: nextQty.toFixed(6) },
          });
        } else {
          await tx.holding.create({
            data: {
              portfolioId: run.id,
              instrumentId: inst.id,
              side: "LONG",
              quantity: qtyDec.toFixed(6),
              avgCostMinor: priceMinor,
            },
          });
        }
      });
    } else {
      const held = existingHolding
        ? new Decimal(existingHolding.quantity.toString())
        : new Decimal(0);
      if (held.lt(qtyDec)) {
        return jsonError(`You only hold ${held.toString()} ${sym} in this scenario.`, 400);
      }
      await prisma.$transaction(async (tx) => {
        await tx.portfolio.update({
          where: { id: run.id },
          data: { cashBalanceMinor: run.cashBalanceMinor + totalMinor },
        });
        const rem = held.minus(qtyDec);
        if (rem.lte("0.000001")) {
          await tx.holding.delete({ where: { id: existingHolding!.id } });
        } else {
          await tx.holding.update({
            where: { id: existingHolding!.id },
            data: { quantity: rem.toFixed(6) },
          });
        }
      });
    }

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
