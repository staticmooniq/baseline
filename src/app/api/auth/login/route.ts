import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import {
  createSession,
  getClientIp,
  verifyPassword,
  verifyRequestOrigin,
} from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validators/schemas";

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh the page and try again.", 403);
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`login:${ip}`, 20, 10 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError("Too many sign-in tries right now. Wait a few minutes and try again.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Enter your email and password.", 400);
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    if (!user || !user.passwordHash || user.deletedAt) {
      return jsonError("Those sign-in details didn't match. Check your email or password.", 401);
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return jsonError("Those sign-in details didn't match. Check your email or password.", 401);
    }

    await createSession(user.id, req);

    return jsonOk({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        onboardingCompleted: user.profile?.onboardingCompleted ?? false,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
