import { NextRequest } from "next/server";
import { getCurrentUser, getClientIp, hashIp, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { checkRateLimit } from "@/lib/rate-limit";
import { tutorChatSchema } from "@/lib/validators/schemas";
import { getTutorProvider } from "@/lib/tutor/provider";

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }

    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in to ask the study guide a question.", 401);
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`tutor:${user.id}:${ip}`, 30, 60 * 1000);
    if (!rate.allowed) {
      return jsonError("Give the study guide a quick breath — try asking again in a minute.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = tutorChatSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Type a short question to ask.", 400);
    }

    const provider = getTutorProvider();
    const reply = await provider.reply(user.id, parsed.data.message, {
      ...parsed.data.context,
      ipHash: hashIp(ip),
    });

    return jsonOk({ reply });
  } catch (err) {
    return serverError(err);
  }
}
