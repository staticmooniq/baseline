import { prisma } from "@/lib/db";

/**
 * Updates missed-concept and spaced-review intervals cleanly on every question answer.
 */
export async function recordSpacedReviewAndMisses(
  userId: string,
  items: Array<{
    questionId: string;
    conceptTag: string | null;
    isCorrect: boolean;
    lessonId?: string | null;
  }>
) {
  const now = new Date();

  for (const item of items) {
    const tag = item.conceptTag ?? "general";

    if (!item.isCorrect) {
      await prisma.missedConcept.upsert({
        where: { userId_conceptTag: { userId, conceptTag: tag } },
        update: {
          missCount: { increment: 1 },
          lastMissedAt: now,
          resolvedAt: null,
          ...(item.lessonId ? { lessonId: item.lessonId } : {}),
        },
        create: {
          userId,
          conceptTag: tag,
          lessonId: item.lessonId ?? null,
          missCount: 1,
          lastMissedAt: now,
        },
      });
    } else {
      await prisma.missedConcept
        .updateMany({
          where: { userId, conceptTag: tag, resolvedAt: null },
          data: { resolvedAt: now },
        })
        .catch(() => undefined);
    }

    const existing = await prisma.reviewSchedule.findUnique({
      where: { userId_questionId: { userId, questionId: item.questionId } },
    });

    if (!existing) {
      const firstInterval = item.isCorrect ? 3 : 1;
      await prisma.reviewSchedule.create({
        data: {
          userId,
          questionId: item.questionId,
          conceptTag: tag,
          intervalDays: firstInterval,
          repetitions: item.isCorrect ? 1 : 0,
          easeFactor: item.isCorrect ? 2.5 : 2.1,
          nextDueAt: new Date(now.getTime() + firstInterval * 24 * 3600 * 1000),
          lastAnsweredAt: now,
          lastCorrect: item.isCorrect,
        },
      });
    } else {
      const nextInterval = item.isCorrect
        ? Math.min(
            30,
            Math.max(1, Math.round(existing.intervalDays * (existing.repetitions === 0 ? 3 : 2)))
          )
        : 1;
      await prisma.reviewSchedule.update({
        where: { id: existing.id },
        data: {
          intervalDays: nextInterval,
          repetitions: item.isCorrect ? existing.repetitions + 1 : 0,
          nextDueAt: new Date(now.getTime() + nextInterval * 24 * 3600 * 1000),
          lastAnsweredAt: now,
          lastCorrect: item.isCorrect,
        },
      });
    }
  }
}

/**
 * Generates zero-cost adaptive recommendations, "Revisit these" refresher items,
 * spaced review prompts, and a daily 1-minute approved money lesson.
 */
export async function getAdaptiveLearningFeed(userId: string) {
  const [
    profile,
    completedRows,
    missedRows,
    dueReviews,
    recentOrders,
    feedbackRows,
    approvedLessons,
  ] = await Promise.all([
    prisma.profile.findUnique({ where: { userId } }),
    prisma.lessonProgress.findMany({
      where: { userId, completed: true },
      select: { lessonId: true },
    }),
    prisma.missedConcept.findMany({
      where: { userId, resolvedAt: null },
      orderBy: { lastMissedAt: "desc" },
      take: 6,
    }),
    prisma.reviewSchedule.findMany({
      where: { userId, nextDueAt: { lte: new Date() } },
      include: {
        question: {
          select: {
            id: true,
            prompt: true,
            optionsJson: true,
            explanation: true,
            correctAnswerIndex: true,
          },
        },
      },
      orderBy: { nextDueAt: "asc" },
      take: 3,
    }),
    prisma.order.findMany({
      where: { portfolio: { userId } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { orderType: true, side: true },
    }),
    prisma.lessonFeedback.findMany({
      where: { userId, type: { in: ["TOO_EASY", "TOO_HARD"] } },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
    prisma.lesson.findMany({
      where: {
        status: "PUBLISHED",
        reviewStatus: "APPROVED",
        isOutlineOnly: false,
        visibility: "PUBLIC",
      },
      orderBy: [{ estimatedMinutes: "asc" }, { orderIndex: "asc" }],
      select: {
        id: true,
        slug: true,
        title: true,
        summary: true,
        estimatedMinutes: true,
        difficulty: true,
        tags: true,
        prerequisites: true,
        contentKey: true,
        module: {
          select: {
            title: true,
            track: { select: { slug: true, title: true } },
            course: { select: { slug: true, title: true } },
          },
        },
      },
      take: 100,
    }),
  ]);

  const doneIds = new Set(completedRows.map((c) => c.lessonId));
  const doneKeys = new Set(
    approvedLessons.filter((l) => doneIds.has(l.id)).map((l) => l.contentKey ?? l.slug)
  );

  // Tune preferred difficulty gently using onboarding + "too easy" / "too hard" feedback
  const tooEasyCount = feedbackRows.filter((f) => f.type === "TOO_EASY").length;
  const tooHardCount = feedbackRows.filter((f) => f.type === "TOO_HARD").length;
  let targetDiff: "STARTER" | "CORE" | "ADVANCED" =
    profile?.skillLevel === "SOME_KNOWLEDGE" ? "CORE" : "STARTER";
  if (tooEasyCount > tooHardCount && targetDiff === "STARTER") targetDiff = "CORE";
  if (tooHardCount > tooEasyCount) targetDiff = "STARTER";

  const missedTags = new Set(missedRows.map((m) => m.conceptTag.toLowerCase()));
  const placedLimitOrStop = recentOrders.some(
    (o) => o.orderType === "LIMIT" || o.orderType === "STOP_LOSS"
  );

  // Revisit-these items matched to missed concepts
  const revisitThese = missedRows.map((m) => {
    const matchedLesson = approvedLessons.find(
      (l) =>
        l.id === m.lessonId ||
        l.tags.some((t) => t.toLowerCase().includes(m.conceptTag.toLowerCase()))
    );
    return {
      conceptTag: m.conceptTag,
      missCount: m.missCount,
      recommendedLesson: matchedLesson
        ? { slug: matchedLesson.slug, title: matchedLesson.title }
        : null,
    };
  });

  // Next recommended uncompleted lessons honoring prerequisites & recent activity
  const incomplete = approvedLessons.filter((l) => !doneIds.has(l.id));
  const scored = incomplete
    .filter((l) => l.prerequisites.every((p) => doneKeys.has(p)))
    .map((l) => {
      let score = 0;
      let reason = "Matches your learning path";
      if (l.difficulty === targetDiff) score += 4;
      if ((profile?.weeklyTimeMinutes ?? 60) <= 30 && l.estimatedMinutes <= 4) {
        score += 3;
        reason = "Fits your short weekly schedule";
      }
      if (l.tags.some((t) => missedTags.has(t.toLowerCase()))) {
        score += 8;
        reason = "Refresher for a concept you missed earlier";
      }
      if (placedLimitOrStop && l.tags.some((t) => ["orders", "stop-loss", "limit"].includes(t))) {
        score += 6;
        reason = "Tied to your recent simulator order";
      }
      return { lesson: l, score, reason };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 4)
    .map((x) => ({
      slug: x.lesson.slug,
      title: x.lesson.title,
      summary: x.lesson.summary,
      estimatedMinutes: x.lesson.estimatedMinutes,
      reason: x.reason,
      trackOrCourse: x.lesson.module.track?.title ?? x.lesson.module.course?.title ?? "Learning",
    }));

  // Deterministic Daily 1-Minute Money Lesson based on day-of-year index
  const shortCandidates = approvedLessons.filter((l) => l.estimatedMinutes <= 4);
  const pool = shortCandidates.length > 0 ? shortCandidates : approvedLessons;
  const daySeed = Math.floor(Date.now() / (24 * 3600 * 1000));
  const dailyLesson = pool.length > 0 ? pool[daySeed % pool.length]! : null;

  return {
    dailyOneMinuteLesson: dailyLesson
      ? {
          slug: dailyLesson.slug,
          title: dailyLesson.title,
          summary: dailyLesson.summary,
          estimatedMinutes: dailyLesson.estimatedMinutes,
        }
      : null,
    recommendedNext: scored,
    revisitThese,
    dueReviews: dueReviews.map((r) => ({
      scheduleId: r.id,
      conceptTag: r.conceptTag,
      questionId: r.questionId,
      prompt: r.question.prompt,
      options: Array.isArray(r.question.optionsJson) ? (r.question.optionsJson as string[]) : [],
      correctAnswerIndex: r.question.correctAnswerIndex,
      explanation: r.question.explanation,
    })),
    tuningNote:
      tooHardCount > tooEasyCount
        ? "Adjusted toward calmer starter-paced steps based on your feedback."
        : tooEasyCount > tooHardCount
          ? "Adjusted toward slightly deeper core lessons based on your feedback."
          : null,
  };
}
