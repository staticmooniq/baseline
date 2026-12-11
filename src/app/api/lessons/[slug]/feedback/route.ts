import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const feedbackSchema = z.object({
  type: z.enum(["TOO_EASY", "TOO_HARD", "REPORT_MISTAKE"]),
  message: z.string().trim().max(1000).optional().default(""),
});

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("Could not verify request.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to send lesson feedback.", 401);
    }

    const { slug } = await context.params;
    const lesson = await prisma.lesson.findUnique({
      where: { slug },
      select: { id: true, title: true },
    });
    if (!lesson) {
      return jsonError("We couldn't find that lesson.", 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Pick a valid feedback option first.", 400);
    }
    if (parsed.data.type === "REPORT_MISTAKE" && parsed.data.message.length < 5) {
      return jsonError("Briefly describe the mistake so our reviewers can check and fix it.", 400);
    }

    const entry = await prisma.lessonFeedback.create({
      data: {
        lessonId: lesson.id,
        userId: user.id,
        type: parsed.data.type,
        message: parsed.data.message,
      },
    });

    const msg =
      parsed.data.type === "REPORT_MISTAKE"
        ? "Thank you — our review team will verify this and log any correction publicly."
        : parsed.data.type === "TOO_EASY"
          ? "Got it — we'll tune future lesson suggestions up a step."
          : "Got it — we'll recommend calmer starter refreshers next.";

    return jsonOk({ ok: true, id: entry.id, message: msg }, 201);
  } catch (err) {
    return serverError(err);
  }
}
