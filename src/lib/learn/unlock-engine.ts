import { prisma } from "@/lib/db";

export interface LearnerActivitySnapshot {
  xp: number;
  currentStreak: number;
  lessonsCompletedCount: number;
  completedTrackSlugs: Set<string>;
  maxQuizScorePercent: number;
  tradesCount: number;
  blueprintsCount: number;
  scenariosStartedCount: number;
  journalCount: number;
}

export interface UnlockConditionNode {
  type: string;
  trackSlug?: string;
  count?: number;
  xp?: number;
  days?: number;
  minScore?: number;
  conditions?: UnlockConditionNode[];
}

/**
 * Pure, data-driven rule evaluator shared by Track feeds, Module locks, and unit tests.
 */
export function evaluateRuleCondition(
  node: UnlockConditionNode | null | undefined,
  snapshot: LearnerActivitySnapshot
): boolean {
  if (!node || !node.type) return true;

  switch (node.type) {
    case "ALL":
      return (node.conditions ?? []).every((c) => evaluateRuleCondition(c, snapshot));
    case "ANY":
      return (node.conditions ?? []).some((c) => evaluateRuleCondition(c, snapshot));
    case "TRACK_COMPLETED":
      return Boolean(node.trackSlug && snapshot.completedTrackSlugs.has(node.trackSlug));
    case "LESSONS_COMPLETED":
      return snapshot.lessonsCompletedCount >= (node.count ?? 1);
    case "MIN_XP":
      return snapshot.xp >= (node.xp ?? 0);
    case "MIN_STREAK":
      return snapshot.currentStreak >= (node.days ?? 1);
    case "QUIZ_HIGH_SCORE":
      return snapshot.maxQuizScorePercent >= (node.minScore ?? 70);
    case "FIRST_TRADE":
      return snapshot.tradesCount >= 1;
    case "TRADES_COUNT":
      return snapshot.tradesCount >= (node.count ?? 1);
    case "PORTFOLIO_BLUEPRINT":
      return snapshot.blueprintsCount >= 1;
    case "SCENARIO_COMPLETED":
      return snapshot.scenariosStartedCount >= 1;
    case "JOURNAL_COUNT":
      return snapshot.journalCount >= (node.count ?? 1);
    default:
      return false;
  }
}

export async function getLearnerSnapshot(userId: string): Promise<LearnerActivitySnapshot> {
  const [
    profile,
    completedLessons,
    bestAttempt,
    tradesCount,
    blueprintsCount,
    scenariosCount,
    journalCount,
    tracks,
  ] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.lessonProgress.findMany({
      where: { userId, completed: true },
      select: { lessonId: true },
    }),
    prisma.quizAttempt.findFirst({
      where: { userId },
      orderBy: { scorePercent: "desc" },
      select: { scorePercent: true },
    }),
    prisma.trade.count({ where: { portfolio: { userId } } }),
    prisma.portfolioBlueprint.count({ where: { userId } }),
    prisma.portfolio.count({ where: { userId, scenarioId: { not: null } } }),
    prisma.journalEntry.count({ where: { userId } }),
    prisma.track.findMany({
      include: {
        modules: {
          where: { visibility: "PUBLIC" },
          include: {
            lessons: {
              where: { status: "PUBLISHED", reviewStatus: "APPROVED", isOutlineOnly: false },
              select: { id: true },
            },
          },
        },
      },
    }),
  ]);

  const doneSet = new Set(completedLessons.map((l) => l.lessonId));
  const completedTrackSlugs = new Set<string>();

  for (const t of tracks) {
    const publicApprovedIds = t.modules.flatMap((m) => m.lessons.map((l) => l.id));
    if (publicApprovedIds.length > 0 && publicApprovedIds.every((id) => doneSet.has(id))) {
      completedTrackSlugs.add(t.slug);
    }
  }

  return {
    xp: profile?.xp ?? 0,
    currentStreak: profile?.currentStreak ?? 0,
    lessonsCompletedCount: completedLessons.length,
    completedTrackSlugs,
    maxQuizScorePercent: bestAttempt?.scorePercent ?? 0,
    tradesCount,
    blueprintsCount,
    scenariosStartedCount: scenariosCount,
    journalCount,
  };
}

/**
 * Evaluates all UnlockRule records for a user and records any newly unlocked UserUnlock milestones.
 */
export async function syncAndCheckUserUnlocks(userId: string) {
  const [rules, existing, snapshot] = await Promise.all([
    prisma.unlockRule.findMany(),
    prisma.userUnlock.findMany({ where: { userId }, select: { ruleId: true } }),
    getLearnerSnapshot(userId),
  ]);

  const unlockedRuleIds = new Set(existing.map((e) => e.ruleId));
  const newlyUnlocked: Array<{ slug: string; title: string }> = [];

  for (const r of rules) {
    if (unlockedRuleIds.has(r.id)) continue;
    const ruleNode = r.ruleJson as unknown as UnlockConditionNode;
    if (evaluateRuleCondition(ruleNode, snapshot)) {
      await prisma.userUnlock.upsert({
        where: { userId_ruleId: { userId, ruleId: r.id } },
        update: {},
        create: { userId, ruleId: r.id },
      });
      unlockedRuleIds.add(r.id);
      newlyUnlocked.push({ slug: r.slug, title: r.title });
    }
  }

  if (newlyUnlocked.length > 0) {
    await prisma.notification.createMany({
      data: newlyUnlocked.map((u) => ({
        userId,
        type: "MODULE_UNLOCKED",
        title: `Unlocked: ${u.title}`,
        body: "A hidden vault module is now open in your Learn tracks.",
        actionUrl: "/learn",
      })),
    });
  }

  return { unlockedRuleIds, newlyUnlocked, snapshot };
}
