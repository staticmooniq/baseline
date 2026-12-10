import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await getCurrentUser();

    const course = await prisma.course.findUnique({
      where: { slug },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              where: { status: "PUBLISHED" },
              orderBy: { orderIndex: "asc" },
              select: {
                id: true,
                slug: true,
                title: true,
                summary: true,
                estimatedMinutes: true,
                xpReward: true,
                orderIndex: true,
              },
            },
          },
        },
        quizzes: {
          include: {
            questions: { select: { id: true } },
          },
        },
      },
    });

    if (!course || course.status !== "PUBLISHED") {
      return jsonError("We couldn't find that course.", 404);
    }

    const completedLessonIds = new Set<string>();
    const quizStatusMap = new Map<string, { passed: boolean; bestScore: number }>();

    if (user) {
      const progress = await prisma.lessonProgress.findMany({
        where: { userId: user.id, completed: true },
        select: { lessonId: true },
      });
      progress.forEach((p) => completedLessonIds.add(p.lessonId));

      const attempts = await prisma.quizAttempt.findMany({
        where: { userId: user.id },
      });
      for (const att of attempts) {
        const prev = quizStatusMap.get(att.quizId);
        quizStatusMap.set(att.quizId, {
          passed: Boolean(prev?.passed || att.passed),
          bestScore: Math.max(prev?.bestScore ?? 0, att.scorePercent),
        });
      }
    }

    return jsonOk({
      course: {
        id: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        difficulty: course.difficulty,
        estimatedMinutes: course.estimatedMinutes,
        isOutlineOnly: course.isOutlineOnly,
        modules: course.modules.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          lessons: m.lessons.map((l) => ({
            ...l,
            completed: completedLessonIds.has(l.id),
          })),
        })),
        quizzes: course.quizzes.map((q) => {
          const stat = quizStatusMap.get(q.id);
          return {
            id: q.id,
            title: q.title,
            description: q.description,
            passPercentage: q.passPercentage,
            questionCount: q.questions.length,
            passed: stat?.passed ?? false,
            bestScore: stat?.bestScore ?? null,
          };
        }),
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
