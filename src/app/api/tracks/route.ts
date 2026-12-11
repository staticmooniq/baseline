import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { syncAndCheckUserUnlocks } from "@/lib/learn/unlock-engine";
import { serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();

    const [tracks, completedProgress, unlockSync] = await Promise.all([
      prisma.track.findMany({
        where: { status: "PUBLISHED" },
        orderBy: { orderIndex: "asc" },
        include: {
          modules: {
            orderBy: { orderIndex: "asc" },
            include: {
              unlockRule: true,
              lessons: {
                select: {
                  id: true,
                  reviewStatus: true,
                  status: true,
                  isOutlineOnly: true,
                  visibility: true,
                  estimatedMinutes: true,
                },
              },
            },
          },
        },
      }),
      user
        ? prisma.lessonProgress.findMany({
            where: { userId: user.id, completed: true },
            select: { lessonId: true },
          })
        : Promise.resolve([]),
      user ? syncAndCheckUserUnlocks(user.id) : Promise.resolve(null),
    ]);

    const completedSet = new Set(completedProgress.map((p) => p.lessonId));
    const unlockedRuleIds = unlockSync?.unlockedRuleIds ?? new Set<string>();

    const payload = tracks.map((t) => {
      let approvedLessonCount = 0;
      let outlineCount = 0;
      let completedCount = 0;
      let hiddenCount = 0;
      let unlockedHiddenCount = 0;

      for (const m of t.modules) {
        if (m.visibility === "HIDDEN") {
          hiddenCount++;
          if (m.unlockRuleId && unlockedRuleIds.has(m.unlockRuleId)) {
            unlockedHiddenCount++;
          }
        }
        for (const l of m.lessons) {
          if (l.isOutlineOnly || l.reviewStatus !== "APPROVED") {
            outlineCount++;
          } else {
            approvedLessonCount++;
            if (completedSet.has(l.id)) completedCount++;
          }
        }
      }

      const progressPercent =
        approvedLessonCount > 0 ? Math.round((completedCount / approvedLessonCount) * 100) : 0;

      return {
        id: t.id,
        slug: t.slug,
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        difficulty: t.difficulty,
        region: t.region,
        isOptional: t.isOptional,
        moduleCount: t.modules.length,
        approvedLessonCount,
        outlineCount,
        hiddenCount,
        unlockedHiddenCount,
        completedCount,
        progressPercent,
      };
    });

    const res = NextResponse.json({
      tracks: payload,
      newlyUnlocked: unlockSync?.newlyUnlocked ?? [],
    });
    res.headers.set("Cache-Control", "private, max-age=15, stale-while-revalidate=30");
    return res;
  } catch (err) {
    return serverError(err);
  }
}
