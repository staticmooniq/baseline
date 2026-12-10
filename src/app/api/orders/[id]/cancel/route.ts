import { NextRequest } from "next/server";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { cancelPaperOrder } from "@/lib/trading/engine";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in to manage your orders.", 401);
    }

    const { id } = await context.params;
    const cancelled = await cancelPaperOrder(id, user.id);

    return jsonOk({
      ok: true,
      order: { id: cancelled.id, status: cancelled.status, statusReason: cancelled.statusReason },
    });
  } catch (err) {
    if (err instanceof Error) {
      if (err.message === "ORDER_NOT_FOUND") {
        return jsonError("We couldn't find that waiting order.", 404);
      }
      if (err.message === "ORDER_NOT_WAITING") {
        return jsonError("Only waiting orders can be cancelled.", 400);
      }
    }
    return serverError(err);
  }
}
