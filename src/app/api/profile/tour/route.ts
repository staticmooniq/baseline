import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const tourSchema = z.object({
  tourCompleted: z.boolean(),
  tourStep: z.number().int().min(0).max(10).optional(),
});

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = tourSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Could not save tour progress.", 400);
    }

    await prisma.profile.update({
      where: { userId: user.id },
      data: {
        tourCompleted: parsed.data.tourCompleted,
        tourStep: parsed.data.tourStep ?? 0,
      },
    });

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
