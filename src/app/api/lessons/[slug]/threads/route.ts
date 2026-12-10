import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const threadSchema = z.object({
  title: z.string().trim().min(3, "Add a short title.").max(140),
  body: z.string().trim().min(4, "Write your question or thought.").max(1200),
});

export async function GET(_req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    const { slug } = await context.params;
    const lesson = await prisma.lesson.findUnique({ where: { slug } });
    if (!lesson) return jsonError("Lesson not found.", 404);

    const threads = await prisma.thread.findMany({
      where: { lessonId: lesson.id, isHidden: false },
      orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }],
      include: {
        author: { select: { id: true, name: true } },
        comments: {
          where: { isHidden: false },
          orderBy: { createdAt: "asc" },
          include: { author: { select: { id: true, name: true } } },
        },
      },
    });

    return jsonOk({ threads });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest, context: { params: Promise<{ slug: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Sign in to post a discussion note.", 401);

    const { slug } = await context.params;
    const lesson = await prisma.lesson.findUnique({ where: { slug } });
    if (!lesson) return jsonError("Lesson not found.", 404);

    const body = await req.json().catch(() => null);
    const parsed = threadSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your discussion post.", 400);
    }

    const thread = await prisma.thread.create({
      data: {
        lessonId: lesson.id,
        authorId: user.id,
        title: parsed.data.title,
        body: parsed.data.body,
      },
      include: {
        author: { select: { id: true, name: true } },
        comments: true,
      },
    });

    return jsonOk({ thread }, 201);
  } catch (err) {
    return serverError(err);
  }
}
