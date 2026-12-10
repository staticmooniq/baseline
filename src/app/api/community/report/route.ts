import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const reportSchema = z.object({
  targetType: z.enum(["THREAD", "COMMENT"]),
  targetId: z.string().min(1),
  reason: z.string().trim().min(3, "Describe briefly why you're flagging this.").max(300),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const user = await getCurrentUser();
    if (!user) return jsonError("Sign in first.", 401);

    const body = await req.json().catch(() => null);
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) return jsonError("Provide a short reason for your report.", 400);

    await prisma.report.create({
      data: {
        reporterId: user.id,
        targetType: parsed.data.targetType,
        targetId: parsed.data.targetId,
        reason: parsed.data.reason,
      },
    });

    return jsonOk({ ok: true, message: "Thank you — our moderation team will review this." }, 201);
  } catch (err) {
    return serverError(err);
  }
}
