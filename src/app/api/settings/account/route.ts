import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { destroyCurrentSession, getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function DELETE(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    await prisma.user.delete({ where: { id: user.id } });
    await destroyCurrentSession();

    return jsonOk({ ok: true, message: "Your account and practice data have been deleted." });
  } catch (err) {
    return serverError(err);
  }
}
