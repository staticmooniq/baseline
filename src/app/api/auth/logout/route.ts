import { NextRequest } from "next/server";
import { destroyCurrentSession, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh the page and try again.", 403);
    }
    await destroyCurrentSession();
    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
