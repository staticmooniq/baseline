import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { syncAndCheckUserUnlocks } from "@/lib/learn/unlock-engine";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await getCurrentUser();
    const wantsPreview = req.nextUrl.searchParams.get("preview") === "1";

    const lesson = await prisma.lesson.findUnique({
      where: { slug },
      include: {
        unlockRule: true,
        lessonSources: {
          include: { source: true },
        },
        module: {
          include: {
            unlockRule: true,
            quizzes: {
              where: { isCourseFinal: false },
              orderBy: { createdAt: "asc" },
              include: {
                questions: { orderBy: { orderIndex: "asc" } },
              },
            },
            course: {
              include: {
                modules: {
                  orderBy: { orderIndex: "asc" },
                  include: {
                    lessons: {
                      where: {
                        status: "PUBLISHED",
                        reviewStatus: "APPROVED",
                        isOutlineOnly: false,
                      },
                      orderBy: { orderIndex: "asc" },
                      select: { id: true, slug: true, title: true },
                    },
                  },
                },
                quizzes: {
                  select: { id: true, title: true },
                },
              },
            },
            track: {
              include: {
                modules: {
                  orderBy: { orderIndex: "asc" },
                  include: {
                    lessons: {
                      where: {
                        status: "PUBLISHED",
                        reviewStatus: "APPROVED",
                        isOutlineOnly: false,
                      },
                      orderBy: { orderIndex: "asc" },
                      select: { id: true, slug: true, title: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!lesson) {
      return jsonError("We couldn't find that lesson.", 404);
    }

    const isAdminPreview = wantsPreview && user?.role === "ADMIN";
    if (!isAdminPreview) {
      if (
        lesson.isOutlineOnly ||
        lesson.status !== "PUBLISHED" ||
        lesson.reviewStatus !== "APPROVED"
      ) {
        return jsonError("This lesson is currently in review and not yet published.", 404);
      }

      const requiredRule = lesson.unlockRule ?? lesson.module.unlockRule;
      const isHidden = lesson.visibility === "HIDDEN" || lesson.module.visibility === "HIDDEN";
      if (isHidden && requiredRule) {
        if (!user) {
          return jsonError("Sign in to unlock hidden modules.", 401);
        }
        const { unlockedRuleIds } = await syncAndCheckUserUnlocks(user.id);
        if (!unlockedRuleIds.has(requiredRule.id)) {
          return jsonError(
            requiredRule.hintText || "Complete the unlock requirement to open this hidden module.",
            403
          );
        }
      }
    }

    const containerModules = lesson.module.track?.modules ?? lesson.module.course?.modules ?? [];
    const orderedLessons = containerModules.flatMap((m) => m.lessons);
    const idx = orderedLessons.findIndex((l) => l.id === lesson.id);
    const prevLesson = idx > 0 ? (orderedLessons[idx - 1] ?? null) : null;
    const nextLesson =
      idx >= 0 && idx < orderedLessons.length - 1 ? (orderedLessons[idx + 1] ?? null) : null;

    let completed = false;
    if (user) {
      const progress = await prisma.lessonProgress.findUnique({
        where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
      });
      completed = Boolean(progress?.completed);
    }

    const glossary = await prisma.glossaryTerm.findMany({
      orderBy: { term: "asc" },
    });

    const quickCheckQuiz =
      lesson.module.quizzes.find((q) => q.title === `Quick check: ${lesson.title}`) ??
      lesson.module.quizzes[0] ??
      null;

    return jsonOk({
      lesson: {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        summary: lesson.summary,
        contentJson: lesson.contentJson,
        structuredJson: lesson.structuredJson,
        lessonType: lesson.lessonType,
        difficulty: lesson.difficulty,
        region: lesson.region,
        tags: lesson.tags,
        reviewStatus: lesson.reviewStatus,
        reviewedByName: lesson.reviewedByName,
        lastReviewedAt: lesson.lastReviewedAt ? lesson.lastReviewedAt.toISOString() : null,
        interactiveWidgetType: lesson.interactiveWidgetType,
        interactiveWidgetConfig: lesson.interactiveWidgetConfig,
        videoEmbedUrl: lesson.videoEmbedUrl,
        keyTakeaways: lesson.keyTakeaways,
        practiceInstrumentSymbol: lesson.practiceInstrumentSymbol,
        practiceScenarioJson: lesson.practiceScenarioJson,
        estimatedMinutes: lesson.estimatedMinutes,
        xpReward: lesson.xpReward,
        completed,
        parentType: lesson.module.track ? "TRACK" : "COURSE",
        course: {
          slug: lesson.module.track?.slug ?? lesson.module.course?.slug ?? "learn",
          title: lesson.module.track?.title ?? lesson.module.course?.title ?? "Learning",
          quizzes: lesson.module.course?.quizzes ?? [],
        },
        quickCheckQuiz: quickCheckQuiz
          ? {
              id: quickCheckQuiz.id,
              title: quickCheckQuiz.title,
              questions: quickCheckQuiz.questions.map((q) => ({
                id: q.id,
                prompt: q.prompt,
                type: q.type,
                options: Array.isArray(q.optionsJson) ? (q.optionsJson as string[]) : [],
              })),
            }
          : null,
        sources: lesson.lessonSources.map((ls) => ({
          title: ls.source.title,
          publisher: ls.source.publisher,
          url: ls.source.url,
          licence: ls.source.licence,
          shareAlikeRequired: ls.source.shareAlikeRequired,
          adaptationNote: ls.adaptationNote,
          retrievedOn: ls.retrievedOn,
        })),
        moduleTitle: lesson.module.title,
        position: Math.max(1, idx + 1),
        totalInCourse: Math.max(1, orderedLessons.length),
        prevLesson,
        nextLesson,
      },
      glossary,
    });
  } catch (err) {
    return serverError(err);
  }
}
