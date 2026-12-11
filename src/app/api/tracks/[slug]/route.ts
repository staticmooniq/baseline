import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { syncAndCheckUserUnlocks } from "@/lib/learn/unlock-engine";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const user = await getCurrentUser();

    const [track, completedRows, unlockSync] = await Promise.all([
      prisma.track.findUnique({
        where: { slug },
        include: {
          modules: {
            orderBy: { orderIndex: "asc" },
            include: {
              unlockRule: true,
              lessons: {
                orderBy: { orderIndex: "asc" },
                select: {
                  id: true,
                  slug: true,
                  title: true,
                  summary: true,
                  lessonType: true,
                  difficulty: true,
                  region: true,
                  estimatedMinutes: true,
                  xpReward: true,
                  visibility: true,
                  reviewStatus: true,
                  status: true,
                  isOutlineOnly: true,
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

    if (!track || track.status !== "PUBLISHED") {
      return jsonError("We couldn't find that learning track.", 404);
    }

    const doneSet = new Set(completedRows.map((c) => c.lessonId));
    const unlockedRuleIds = unlockSync?.unlockedRuleIds ?? new Set<string>();

    const modules = track.modules.map((m) => {
      const isHidden = m.visibility === "HIDDEN";
      const isUnlocked =
        !isHidden || Boolean(m.unlockRuleId && unlockedRuleIds.has(m.unlockRuleId));

      if (isHidden && !isUnlocked) {
        return {
          id: m.id,
          slug: m.slug,
          title: m.title,
          description: m.description,
          visibility: "HIDDEN" as const,
          isLocked: true,
          unlockHint:
            m.unlockRule?.hintText ?? "Keep learning and practising to unlock this module.",
          lessons: [],
          comingSoonCount: m.lessons.length,
        };
      }

      // Only APPROVED non-outline lessons are open; outline drafts show strictly as quiet "Coming soon" items
      const visibleApproved = m.lessons
        .filter(
          (l) => !l.isOutlineOnly && l.reviewStatus === "APPROVED" && l.status === "PUBLISHED"
        )
        .map((l) => ({
          id: l.id,
          slug: l.slug,
          title: l.title,
          summary: l.summary,
          lessonType: l.lessonType,
          difficulty: l.difficulty,
          estimatedMinutes: l.estimatedMinutes,
          xpReward: l.xpReward,
          completed: doneSet.has(l.id),
        }));

      const comingSoonTitles = m.lessons
        .filter((l) => l.isOutlineOnly)
        .map((l) => ({ id: l.id, title: l.title }));

      return {
        id: m.id,
        slug: m.slug,
        title: m.title,
        description: m.description,
        visibility: m.visibility,
        isLocked: false,
        unlockHint: m.unlockRule?.hintText ?? null,
        lessons: visibleApproved,
        comingSoonTitles,
        comingSoonCount: comingSoonTitles.length,
      };
    });

    return jsonOk({
      track: {
        id: track.id,
        slug: track.slug,
        title: track.title,
        subtitle: track.subtitle,
        description: track.description,
        difficulty: track.difficulty,
        region: track.region,
        modules,
      },
      newlyUnlocked: unlockSync?.newlyUnlocked ?? [],
    });
  } catch (err) {
    return serverError(err);
  }
}
