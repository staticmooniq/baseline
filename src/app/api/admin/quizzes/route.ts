import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const createQuestionSchema = z.object({
  quizId: z.string().min(1),
  type: z.enum(["MULTIPLE_CHOICE", "TRUE_FALSE"]).default("MULTIPLE_CHOICE"),
  prompt: z.string().trim().min(5).max(300),
  options: z.array(z.string().trim().min(1)).min(2).max(5),
  correctAnswerIndex: z.number().int().min(0).max(4),
  explanation: z.string().trim().min(5).max(400),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = createQuestionSchema.safeParse(body);
    if (!parsed.success) return jsonError("Check question fields.", 400);

    const count = await prisma.question.count({ where: { quizId: parsed.data.quizId } });
    const q = await prisma.question.create({
      data: {
        quizId: parsed.data.quizId,
        type: parsed.data.type,
        prompt: parsed.data.prompt,
        optionsJson: parsed.data.options,
        correctAnswerIndex: parsed.data.correctAnswerIndex,
        explanation: parsed.data.explanation,
        orderIndex: count + 1,
      },
    });
    return jsonOk({ question: q }, 201);
  } catch (err) {
    return serverError(err);
  }
}
