import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { settingsUpdateSchema } from "@/lib/validators/schemas";

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("You were signed out for your safety. Sign back in to continue.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = settingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Please check your setting choices and try again.", 400);
    }

    const { name, theme, afterHoursPractice, isPublicProfile, bio } = parsed.data;

    await prisma.$transaction(async (tx) => {
      if (name !== undefined) {
        await tx.user.update({ where: { id: user.id }, data: { name } });
      }
      await tx.profile.update({
        where: { userId: user.id },
        data: {
          ...(theme !== undefined ? { theme } : {}),
          ...(afterHoursPractice !== undefined ? { afterHoursPractice } : {}),
          ...(isPublicProfile !== undefined ? { isPublicProfile } : {}),
          ...(bio !== undefined ? { bio } : {}),
        },
      });
    });

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
