import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

const joinSchema = z.object({
  challengeId: z.string().min(1),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    const challenges = await prisma.challenge.findMany({
      orderBy: { startsAt: "desc" },
      include: {
        entries: {
          orderBy: { riskAdjustedScore: "desc" },
          include: {
            user: { select: { id: true, name: true } },
          },
          take: 25,
        },
      },
    });

    return jsonOk({
      challenges: challenges.map((c) => {
        const myEntry = user ? c.entries.find((e) => e.userId === user.id) : null;
        return {
          id: c.id,
          slug: c.slug,
          title: c.title,
          description: c.description,
          status: c.status,
          currency: c.currency,
          startingCashDisplay: formatMoney(c.startingCashMinor, c.currency as SupportedCurrency),
          startsAt: c.startsAt.toISOString(),
          endsAt: c.endsAt.toISOString(),
          joined: Boolean(myEntry),
          myPortfolioId: myEntry?.portfolioId ?? null,
          entries: c.entries.map((e, idx) => ({
            rank: idx + 1,
            userId: e.userId,
            name: e.user.name,
            returnPercent: Number(e.returnPercent),
            riskAdjustedScore: Number(e.riskAdjustedScore),
            maxDrawdownPercent: Number(e.maxDrawdownPercent),
          })),
        };
      }),
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in to join a challenge.", 401);

    const body = await req.json().catch(() => null);
    const parsed = joinSchema.safeParse(body);
    if (!parsed.success) return jsonError("Pick a challenge to join.", 400);

    const challenge = await prisma.challenge.findUnique({ where: { id: parsed.data.challengeId } });
    if (!challenge) return jsonError("Challenge not found.", 404);

    const existing = await prisma.challengeEntry.findUnique({
      where: { challengeId_userId: { challengeId: challenge.id, userId: user.id } },
    });
    if (existing) {
      return jsonOk({ entry: existing, portfolioId: existing.portfolioId });
    }

    const result = await prisma.$transaction(async (tx) => {
      const port = await tx.portfolio.create({
        data: {
          userId: user.id,
          name: `${challenge.title} Sandbox`,
          styleLabel: "Challenge",
          currency: challenge.currency,
          startingCashMinor: challenge.startingCashMinor,
          cashBalanceMinor: challenge.startingCashMinor,
          isChallengeSandbox: true,
          challengeId: challenge.id,
        },
      });
      const entry = await tx.challengeEntry.create({
        data: {
          challengeId: challenge.id,
          userId: user.id,
          portfolioId: port.id,
          returnPercent: "0",
          riskAdjustedScore: "0",
          maxDrawdownPercent: "0",
        },
      });
      return { port, entry };
    });

    return jsonOk({ entry: result.entry, portfolioId: result.port.id }, 201);
  } catch (err) {
    return serverError(err);
  }
}
