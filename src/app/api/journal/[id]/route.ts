import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const reflectionSchema = z.object({
  reflectionText: z.string().trim().min(2, "Write a short thought to save.").max(800),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    const { id } = await context.params;
    const entry = await prisma.journalEntry.findFirst({ where: { id, userId: user.id } });
    if (!entry) {
      return jsonError("We couldn't find that journal entry.", 404);
    }

    const body = await req.json().catch(() => null);
    const parsed = reflectionSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Enter a short note.", 400);
    }

    const updated = await prisma.journalEntry.update({
      where: { id: entry.id },
      data: { reflectionText: parsed.data.reflectionText },
    });

    return jsonOk({ entry: { id: updated.id, reflectionText: updated.reflectionText } });
  } catch (err) {
    return serverError(err);
  }
}
