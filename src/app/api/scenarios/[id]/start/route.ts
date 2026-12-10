import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in to start a historical scenario.", 401);

    const { id } = await context.params;
    const scenario = await prisma.scenario.findUnique({ where: { id } });
    if (!scenario) return jsonError("Scenario not found.", 404);

    const existing = await prisma.portfolio.findFirst({
      where: { userId: user.id, scenarioId: scenario.id },
    });

    if (existing) {
      await prisma.$transaction([
        prisma.holding.deleteMany({ where: { portfolioId: existing.id } }),
        prisma.portfolio.update({
          where: { id: existing.id },
          data: {
            cashBalanceMinor: scenario.startingCashMinor,
            scenarioStepIndex: 0,
          },
        }),
      ]);
      return jsonOk({ portfolioId: existing.id });
    }

    const created = await prisma.portfolio.create({
      data: {
        userId: user.id,
        name: `${scenario.title} Replay`,
        styleLabel: "Scenario Sandbox",
        currency: scenario.currency,
        startingCashMinor: scenario.startingCashMinor,
        cashBalanceMinor: scenario.startingCashMinor,
        isChallengeSandbox: true,
        scenarioId: scenario.id,
        scenarioStepIndex: 0,
      },
    });

    return jsonOk({ portfolioId: created.id }, 201);
  } catch (err) {
    return serverError(err);
  }
}
