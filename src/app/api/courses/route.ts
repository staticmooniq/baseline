import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const courses = await prisma.course.findMany({
      where: { status: "PUBLISHED" },
      orderBy: { orderIndex: "asc" },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              where: { status: "PUBLISHED" },
              select: { id: true, slug: true, title: true, estimatedMinutes: true },
            },
          },
        },
        quizzes: {
          select: { id: true, title: true, passPercentage: true },
        },
      },
    });

    const completedSet = new Set<string>();
    const passedQuizSet = new Set<string>();

    if (user) {
      const progress = await prisma.lessonProgress.findMany({
        where: { userId: user.id, completed: true },
        select: { lessonId: true },
      });
      progress.forEach((p) => completedSet.add(p.lessonId));

      const attempts = await prisma.quizAttempt.findMany({
        where: { userId: user.id, passed: true },
        select: { quizId: true },
      });
      attempts.forEach((a) => passedQuizSet.add(a.quizId));
    }

    const result = courses.map((course) => {
      const allLessonIds = course.modules.flatMap((m) => m.lessons.map((l) => l.id));
      const doneCount = allLessonIds.filter((id) => completedSet.has(id)).length;
      const totalCount = allLessonIds.length;
      const progressPercent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
      const quizPassed = course.quizzes.some((q) => passedQuizSet.has(q.id));

      return {
        id: course.id,
        slug: course.slug,
        title: course.title,
        subtitle: course.subtitle,
        description: course.description,
        difficulty: course.difficulty,
        estimatedMinutes: course.estimatedMinutes,
        isOutlineOnly: course.isOutlineOnly,
        moduleCount: course.modules.length,
        lessonCount: totalCount,
        completedLessonCount: doneCount,
        progressPercent,
        quizPassed,
        modules: course.modules.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          lessonCount: m.lessons.length,
        })),
      };
    });

    return jsonOk({ courses: result });
  } catch (err) {
    return serverError(err);
  }
}
