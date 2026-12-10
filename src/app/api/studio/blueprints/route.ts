import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney, toMinor } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";
import { blueprintSchema } from "@/lib/validators/schemas";

const GOAL_LABELS: Record<string, string> = {
  grow_wealth: "Grow wealth steadily",
  steady_income: "Earn calm, steady income",
  save_for_goal: "Save for a specific milestone",
  learn_and_experiment: "Learn and experiment safely",
};

function serializeBlueprint(bp: {
  id: string;
  name: string;
  goal: string;
  timeHorizonYears: number;
  drawdownComfortLevel: number;
  drawdownReactionNote: string | null;
  targetMixJson: unknown;
  likedThemes: string[];
  avoidedThemes: string[];
  startingAmountMinor: bigint;
  monthlyTopUpMinor: bigint;
  currency: string;
  rulesJson: unknown;
  summaryText: string;
  createdAt: Date;
}) {
  const cur = bp.currency as SupportedCurrency;
  return {
    id: bp.id,
    name: bp.name,
    goal: bp.goal,
    goalLabel: GOAL_LABELS[bp.goal] ?? bp.goal,
    timeHorizonYears: bp.timeHorizonYears,
    drawdownComfortLevel: bp.drawdownComfortLevel,
    drawdownReactionNote: bp.drawdownReactionNote,
    targetMix: bp.targetMixJson,
    likedThemes: bp.likedThemes,
    avoidedThemes: bp.avoidedThemes,
    startingAmountDisplay: formatMoney(bp.startingAmountMinor, cur),
    startingAmountNumeric: Number(bp.startingAmountMinor) / 100,
    monthlyTopUpDisplay: formatMoney(bp.monthlyTopUpMinor, cur),
    monthlyTopUpNumeric: Number(bp.monthlyTopUpMinor) / 100,
    currency: cur,
    rules: bp.rulesJson,
    summaryText: bp.summaryText,
    createdAt: bp.createdAt.toISOString(),
  };
}

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in to see your blueprints.", 401);

    const blueprints = await prisma.portfolioBlueprint.findMany({
      where: { userId: user.id },
      orderBy: { updatedAt: "desc" },
    });

    return jsonOk({ blueprints: blueprints.map(serializeBlueprint) });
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
    if (!user) return jsonError("Please sign in first.", 401);

    const body = await req.json().catch(() => null);
    const parsed = blueprintSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your blueprint choices.", 400);
    }

    const d = parsed.data;
    const sum = Object.values(d.targetMix).reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 100) > 1) {
      return jsonError("Make sure your preferred mix percentages add up to 100%.", 400);
    }

    const cur = d.currency as SupportedCurrency;
    const startMinor = toMinor(d.startingAmountDisplay);
    const topUpMinor = toMinor(d.monthlyTopUpDisplay);

    const comfortText =
      d.drawdownComfortLevel <= 2
        ? "prefers a gentle, low-bump path"
        : d.drawdownComfortLevel === 3
          ? "balances moderate bumps with long-term growth"
          : "stays patient through sharper ups and downs";

    const summaryText = `${GOAL_LABELS[d.goal] ?? d.goal} over ${d.timeHorizonYears} years — ${comfortText}, starting with ${formatMoney(startMinor, cur)} and adding ${formatMoney(topUpMinor, cur)} monthly.`;

    const created = await prisma.$transaction(async (tx) => {
      const bp = await tx.portfolioBlueprint.create({
        data: {
          userId: user.id,
          name: d.name,
          goal: d.goal,
          timeHorizonYears: d.timeHorizonYears,
          drawdownComfortLevel: d.drawdownComfortLevel,
          drawdownReactionNote: d.drawdownReactionNote ?? null,
          targetMixJson: d.targetMix,
          likedThemes: d.likedThemes,
          avoidedThemes: d.avoidedThemes,
          startingAmountMinor: startMinor,
          monthlyTopUpMinor: topUpMinor,
          currency: d.currency,
          rulesJson: d.rules,
          summaryText,
        },
      });

      const badge = await tx.badge.findUnique({ where: { slug: "blueprint-builder" } });
      if (badge) {
        await tx.userBadge.upsert({
          where: { userId_badgeId: { userId: user.id, badgeId: badge.id } },
          update: {},
          create: { userId: user.id, badgeId: badge.id },
        });
      }

      return bp;
    });

    return jsonOk({ blueprint: serializeBlueprint(created) }, 201);
  } catch (err) {
    return serverError(err);
  }
}
