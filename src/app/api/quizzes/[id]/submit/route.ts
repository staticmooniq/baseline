import crypto from "crypto";
import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { recordSpacedReviewAndMisses } from "@/lib/learn/adaptive";
import { syncAndCheckUserUnlocks } from "@/lib/learn/unlock-engine";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const submitSchema = z.object({
  answers: z.record(z.string(), z.number().int().min(0)),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to submit your quiz.", 401);
    }

    const { id } = await context.params;
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        questions: { orderBy: { orderIndex: "asc" } },
      },
    });
    if (!quiz || quiz.questions.length === 0) {
      return jsonError("We couldn't find that quiz.", 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Answer each question before submitting.", 400);
    }

    const answers = parsed.data.answers;
    let correctCount = 0;

    const feedback = quiz.questions.map((q) => {
      const selected = answers[q.id];
      const isCorrect = selected === q.correctAnswerIndex;
      if (isCorrect) correctCount += 1;
      return {
        questionId: q.id,
        selectedIndex: selected ?? -1,
        correctIndex: q.correctAnswerIndex,
        isCorrect,
        explanation: q.explanation,
      };
    });

    const scorePercent = Math.round((correctCount / quiz.questions.length) * 100);
    const passed = scorePercent >= quiz.passPercentage;

    await prisma.$transaction(async (tx) => {
      const prevPassed = await tx.quizAttempt.findFirst({
        where: { userId: user.id, quizId: quiz.id, passed: true },
      });

      await tx.quizAttempt.create({
        data: {
          userId: user.id,
          quizId: quiz.id,
          scorePercent,
          passed,
          answersJson: answers,
        },
      });

      if (passed && !prevPassed) {
        await tx.profile.update({
          where: { userId: user.id },
          data: { xp: { increment: 60 } },
        });
        const badge = await tx.badge.findUnique({ where: { slug: "course-grad" } });
        if (badge) {
          await tx.userBadge.upsert({
            where: { userId_badgeId: { userId: user.id, badgeId: badge.id } },
            update: {},
            create: { userId: user.id, badgeId: badge.id },
          });
        }
      }

      if (passed && quiz.isCourseFinal && quiz.courseId) {
        const existingCert = await tx.certificate.findUnique({
          where: { userId_courseId: { userId: user.id, courseId: quiz.courseId } },
        });
        if (!existingCert) {
          const code = `BL-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
          await tx.certificate.create({
            data: {
              userId: user.id,
              courseId: quiz.courseId,
              certificateCode: code,
              recipientName: user.name,
            },
          });
        }
      }
    });

    return jsonOk({
      scorePercent,
      correctCount,
      totalCount: quiz.questions.length,
      passed,
      passPercentage: quiz.passPercentage,
      feedback,
      newlyUnlocked: (
        await (async () => {
          await recordSpacedReviewAndMisses(
            user.id,
            quiz.questions.map((q, idx) => ({
              questionId: q.id,
              conceptTag: q.conceptTag,
              isCorrect: feedback[idx]?.isCorrect ?? false,
            }))
          );
          const { newlyUnlocked } = await syncAndCheckUserUnlocks(user.id);
          return newlyUnlocked;
        })()
      ),
      message: passed
        ? `Great job — you scored ${scorePercent}% and passed!`
        : `You scored ${scorePercent}%. You need ${quiz.passPercentage}% to pass — read the notes below and try again anytime.`,
    });
  } catch (err) {
    return serverError(err);
  }
}
