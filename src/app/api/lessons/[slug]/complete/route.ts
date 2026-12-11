import crypto from "crypto";
import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { syncAndCheckUserUnlocks } from "@/lib/learn/unlock-engine";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getUTCFullYear() === b.getUTCFullYear() &&
    a.getUTCMonth() === b.getUTCMonth() &&
    a.getUTCDate() === b.getUTCDate()
  );
}

function isYesterday(prev: Date, now: Date): boolean {
  const yesterday = new Date(now);
  yesterday.setUTCDate(now.getUTCDate() - 1);
  return isSameDay(prev, yesterday);
}

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in to save your lesson progress.", 401);
    }

    const { slug } = await context.params;
    const lesson = await prisma.lesson.findUnique({
      where: { slug },
      include: { module: { select: { trackId: true } } },
    });
    if (!lesson) {
      return jsonError("We couldn't find that lesson.", 404);
    }

    const now = new Date();
    const existing = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
    });

    const alreadyCompleted = Boolean(existing?.completed);

    await prisma.$transaction(async (tx) => {
      await tx.lessonProgress.upsert({
        where: { userId_lessonId: { userId: user.id, lessonId: lesson.id } },
        update: {
          completed: true,
          completedAt: existing?.completedAt ?? now,
          lastReadPercent: 100,
        },
        create: {
          userId: user.id,
          lessonId: lesson.id,
          completed: true,
          completedAt: now,
          lastReadPercent: 100,
        },
      });

      const profile = await tx.profile.findUnique({ where: { userId: user.id } });
      if (profile) {
        let nextStreak = profile.currentStreak;
        if (!profile.lastActiveDate) {
          nextStreak = 1;
        } else if (!isSameDay(profile.lastActiveDate, now)) {
          nextStreak = isYesterday(profile.lastActiveDate, now) ? profile.currentStreak + 1 : 1;
        }

        await tx.profile.update({
          where: { userId: user.id },
          data: {
            xp: alreadyCompleted ? profile.xp : profile.xp + lesson.xpReward,
            currentStreak: nextStreak,
            longestStreak: Math.max(profile.longestStreak, nextStreak),
            lastActiveDate: now,
          },
        });
      }

      const firstBadge = await tx.badge.findUnique({ where: { slug: "first-lesson" } });
      if (firstBadge) {
        await tx.userBadge.upsert({
          where: { userId_badgeId: { userId: user.id, badgeId: firstBadge.id } },
          update: {},
          create: { userId: user.id, badgeId: firstBadge.id },
        });
      }
    });

    // Award Track completion certificate if all approved public lessons in Track are done
    if (lesson.module.trackId) {
      const trackApproved = await prisma.lesson.findMany({
        where: {
          module: { trackId: lesson.module.trackId, visibility: "PUBLIC" },
          status: "PUBLISHED",
          reviewStatus: "APPROVED",
          isOutlineOnly: false,
        },
        select: { id: true },
      });
      if (trackApproved.length > 0) {
        const doneCount = await prisma.lessonProgress.count({
          where: {
            userId: user.id,
            completed: true,
            lessonId: { in: trackApproved.map((l) => l.id) },
          },
        });
        if (doneCount === trackApproved.length) {
          const existingTrackCert = await prisma.certificate.findUnique({
            where: { userId_trackId: { userId: user.id, trackId: lesson.module.trackId } },
          });
          if (!existingTrackCert) {
            await prisma.certificate.create({
              data: {
                userId: user.id,
                trackId: lesson.module.trackId,
                certificateCode: `BLT-${crypto.randomBytes(4).toString("hex").toUpperCase()}`,
                recipientName: user.name,
              },
            });
          }
        }
      }
    }

    const { newlyUnlocked } = await syncAndCheckUserUnlocks(user.id);

    return jsonOk({
      ok: true,
      xpAwarded: alreadyCompleted ? 0 : lesson.xpReward,
      newlyUnlocked,
      message: alreadyCompleted
        ? "Lesson reviewed — nice refresher."
        : `Nice work! You earned ${lesson.xpReward} learning points.`,
    });
  } catch (err) {
    return serverError(err);
  }
}
