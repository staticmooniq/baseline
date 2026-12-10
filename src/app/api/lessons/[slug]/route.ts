import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await getCurrentUser();

    const lesson = await prisma.lesson.findUnique({
      where: { slug },
      include: {
        module: {
          include: {
            course: {
              include: {
                modules: {
                  orderBy: { orderIndex: "asc" },
                  include: {
                    lessons: {
                      where: { status: "PUBLISHED" },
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
          },
        },
      },
    });

    if (!lesson || lesson.status !== "PUBLISHED") {
      return jsonError("We couldn't find that lesson.", 404);
    }

    const orderedLessons = lesson.module.course.modules.flatMap((m) => m.lessons);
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

    return jsonOk({
      lesson: {
        id: lesson.id,
        slug: lesson.slug,
        title: lesson.title,
        summary: lesson.summary,
        contentJson: lesson.contentJson,
        interactiveWidgetType: lesson.interactiveWidgetType,
        interactiveWidgetConfig: lesson.interactiveWidgetConfig,
        videoEmbedUrl: lesson.videoEmbedUrl,
        keyTakeaways: lesson.keyTakeaways,
        practiceInstrumentSymbol: lesson.practiceInstrumentSymbol,
        practiceScenarioJson: lesson.practiceScenarioJson,
        estimatedMinutes: lesson.estimatedMinutes,
        xpReward: lesson.xpReward,
        completed,
        course: {
          slug: lesson.module.course.slug,
          title: lesson.module.course.title,
          quizzes: lesson.module.course.quizzes,
        },
        moduleTitle: lesson.module.title,
        position: idx + 1,
        totalInCourse: orderedLessons.length,
        prevLesson,
        nextLesson,
      },
      glossary,
    });
  } catch (err) {
    return serverError(err);
  }
}
