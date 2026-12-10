import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const quiz = await prisma.quiz.findUnique({
      where: { id },
      include: {
        course: { select: { slug: true, title: true } },
        questions: {
          orderBy: { orderIndex: "asc" },
          select: {
            id: true,
            type: true,
            prompt: true,
            optionsJson: true,
            orderIndex: true,
          },
        },
      },
    });

    if (!quiz) {
      return jsonError("We couldn't find that quiz.", 404);
    }

    return jsonOk({ quiz });
  } catch (err) {
    return serverError(err);
  }
}
