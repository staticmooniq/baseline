import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const commentSchema = z.object({
  body: z.string().trim().min(2, "Write a short reply.").max(1000),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Sign in to reply.", 401);

    const { id } = await context.params;
    const thread = await prisma.thread.findUnique({ where: { id } });
    if (!thread || thread.isHidden) return jsonError("Thread not found.", 404);

    const body = await req.json().catch(() => null);
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) return jsonError("Write a reply first.", 400);

    const comment = await prisma.comment.create({
      data: {
        threadId: thread.id,
        authorId: user.id,
        body: parsed.data.body,
      },
      include: { author: { select: { id: true, name: true } } },
    });

    return jsonOk({ comment }, 201);
  } catch (err) {
    return serverError(err);
  }
}
