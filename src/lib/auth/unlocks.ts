import { prisma } from "@/lib/db";

export interface UserUnlocks {
  SHORTING: boolean;
  LEVERAGE: boolean;
  OPTIONS_STYLE: boolean;
}

export const UNLOCK_REQUIREMENTS: Record<
  keyof UserUnlocks,
  { label: string; courseSlug: string; requirementText: string }
> = {
  SHORTING: {
    label: "Betting on a price drop (Shorting)",
    courseSlug: "strategy-and-risk",
    requirementText: "Pass the Strategy and Risk final quiz (70%+) to unlock shorting.",
  },
  LEVERAGE: {
    label: "2x Practice Leverage",
    courseSlug: "portfolio-management",
    requirementText: "Pass the Portfolio Management final quiz (70%+) to unlock 2x leverage.",
  },
  OPTIONS_STYLE: {
    label: "Options-Style Practice Trackers",
    courseSlug: "analysis",
    requirementText: "Pass the Analysis final quiz (70%+) to unlock options-style practice.",
  },
};

export async function getUserUnlocks(userId: string): Promise<UserUnlocks> {
  const passed = await prisma.quizAttempt.findMany({
    where: { userId, passed: true },
    include: { quiz: { select: { unlockFeature: true } } },
  });

  const unlocks: UserUnlocks = {
    SHORTING: false,
    LEVERAGE: false,
    OPTIONS_STYLE: false,
  };

  for (const att of passed) {
    const feat = att.quiz.unlockFeature;
    if (feat && feat in unlocks) {
      unlocks[feat] = true;
    }
  }

  return unlocks;
}
