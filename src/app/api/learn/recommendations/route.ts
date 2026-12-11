import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { getAdaptiveLearningFeed, recordSpacedReviewAndMisses } from "@/lib/learn/adaptive";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const reviewAnswerSchema = z.object({
  scheduleId: z.string().min(1),
  selectedIndex: z.number().int().min(0),
});

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in to load your learning recommendations.", 401);
    }
    const feed = await getAdaptiveLearningFeed(user.id);
    return jsonOk(feed);
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("Could not verify request.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in first.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = reviewAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Pick an answer before checking.", 400);
    }

    const sched = await prisma.reviewSchedule.findFirst({
      where: { id: parsed.data.scheduleId, userId: user.id },
      include: { question: true },
    });
    if (!sched) {
      return jsonError("We couldn't find that refresher item.", 404);
    }

    const isCorrect = parsed.data.selectedIndex === sched.question.correctAnswerIndex;
    await recordSpacedReviewAndMisses(user.id, [
      {
        questionId: sched.questionId,
        conceptTag: sched.conceptTag,
        isCorrect,
      },
    ]);

    return jsonOk({
      isCorrect,
      correctIndex: sched.question.correctAnswerIndex,
      explanation: sched.question.explanation,
      message: isCorrect
        ? "Sharp memory — spaced out for a longer interval!"
        : "No worries — we'll bring this concept back gently soon.",
    });
  } catch (err) {
    return serverError(err);
  }
}
