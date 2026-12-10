import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { onboardingQuizSchema } from "@/lib/validators/schemas";
import { toMinor } from "@/lib/money";

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }

    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to save your setup.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = onboardingQuizSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your answers and try again.", 400);
    }

    const data = parsed.data;
    const skillLevel =
      data.experienceLevel === "never_invested" || data.experienceLevel === "read_a_little"
        ? "BEGINNER"
        : "SOME_KNOWLEDGE";

    const recommendedCourseIds =
      skillLevel === "BEGINNER" ? ["foundations", "markets-101"] : ["markets-101", "foundations"];

    const startingMinor = data.startingAmountDisplay
      ? toMinor(data.startingAmountDisplay)
      : BRAND.defaultStartingCash[data.preferredCurrency];

    await prisma.$transaction(async (tx) => {
      await tx.profile.upsert({
        where: { userId: user.id },
        update: {
          experienceLevel: data.experienceLevel,
          goals: data.goals,
          riskComfort: data.riskComfort,
          weeklyTimeMinutes: data.weeklyTimeMinutes,
          skillLevel,
          preferredCurrency: data.preferredCurrency,
          onboardingCompleted: true,
          recommendedCourseIds,
        },
        create: {
          userId: user.id,
          experienceLevel: data.experienceLevel,
          goals: data.goals,
          riskComfort: data.riskComfort,
          weeklyTimeMinutes: data.weeklyTimeMinutes,
          skillLevel,
          preferredCurrency: data.preferredCurrency,
          onboardingCompleted: true,
          recommendedCourseIds,
        },
      });

      const defaultPortfolio = await tx.portfolio.findFirst({
        where: { userId: user.id, isDefault: true },
        include: { trades: { take: 1 } },
      });

      if (defaultPortfolio && defaultPortfolio.trades.length === 0) {
        await tx.portfolio.update({
          where: { id: defaultPortfolio.id },
          data: {
            currency: data.preferredCurrency,
            startingCashMinor: startingMinor,
            cashBalanceMinor: startingMinor,
          },
        });
      }

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "ONBOARDING_COMPLETED",
          entityType: "Profile",
          entityId: user.id,
          metadataJson: { skillLevel, currency: data.preferredCurrency },
        },
      });
    });

    return jsonOk({
      skillLevel,
      recommendedCourseIds,
      preferredCurrency: data.preferredCurrency,
    });
  } catch (err) {
    return serverError(err);
  }
}
