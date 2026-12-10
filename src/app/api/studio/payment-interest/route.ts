import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const interestSchema = z.object({
  requestId: z.string().optional().nullable(),
  notifyWhenLive: z.boolean().default(true),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const body = await req.json().catch(() => null);
    const parsed = interestSchema.safeParse(body);
    if (!parsed.success) return jsonError("Could not save preference.", 400);

    await prisma.paymentInterest.create({
      data: {
        userId: user.id,
        requestId: parsed.data.requestId ?? null,
        notifyWhenLive: parsed.data.notifyWhenLive,
      },
    });

    return jsonOk({
      ok: true,
      message: "Got it — we'll notify you inside the app as soon as payments go live.",
    });
  } catch (err) {
    return serverError(err);
  }
}
