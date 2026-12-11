import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { createSession, getClientIp, hashPassword, verifyRequestOrigin } from "@/lib/auth/session";
import { checkRateLimit } from "@/lib/rate-limit";
import { signupSchema } from "@/lib/validators/schemas";

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh the page and try again.", 403);
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`signup:${ip}`, 10, 15 * 60 * 1000);
    if (!rate.allowed) {
      return jsonError("Slow down for a moment — try signing up again in a few minutes.", 429);
    }

    const body = await req.json().catch(() => null);
    const parsed = signupSchema.safeParse(body);
    if (!parsed.success) {
      const firstIssue = parsed.error.issues[0]?.message ?? "Check your details and try again.";
      return jsonError(firstIssue, 400);
    }

    const { name, email, password } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return jsonError("An account with this email already exists. Try signing in instead.", 409);
    }

    const passwordHash = await hashPassword(password);

    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          name,
          email,
          passwordHash,
          role: "LEARNER",
          profile: {
            create: {
              preferredCurrency: "INR",
              skillLevel: "BEGINNER",
              onboardingCompleted: false,
              tourCompleted: false,
              recommendedCourseIds: ["foundations", "markets-101"],
            },
          },
          portfolios: {
            create: {
              name: "My first portfolio",
              styleLabel: "Balanced",
              currency: "INR",
              startingCashMinor: BRAND.defaultStartingCash.INR,
              cashBalanceMinor: BRAND.defaultStartingCash.INR,
              isDefault: true,
            },
          },
          watchlists: {
            create: {
              name: "Starter watchlist",
              isDefault: true,
            },
          },
        },
        include: { profile: true },
      });

      const wl = await tx.watchlist.findFirst({
        where: { userId: created.id, isDefault: true },
      });
      if (wl) {
        const starterInstruments = await tx.instrument.findMany({
          where: {
            symbol: {
              in: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "NIFTYBEES.NS", "GOLDBEES.NS"],
            },
          },
        });
        for (const inst of starterInstruments) {
          await tx.watchlistItem.create({
            data: { watchlistId: wl.id, instrumentId: inst.id },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: created.id,
          action: "USER_SIGNUP",
          entityType: "User",
          entityId: created.id,
          metadataJson: { email },
        },
      });

      return created;
    });

    await createSession(user.id, req);

    return jsonOk(
      {
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          onboardingCompleted: user.profile?.onboardingCompleted ?? false,
        },
      },
      201
    );
  } catch (err) {
    return serverError(err);
  }
}
