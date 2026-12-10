import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { BRAND } from "@/lib/brand";
import { createSession } from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const code = req.nextUrl.searchParams.get("code");
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";

  if (!code || !clientId || !clientSecret) {
    return NextResponse.redirect(`${appUrl}/auth/login`);
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokens = (await tokenRes.json()) as { access_token?: string };
    if (!tokens.access_token) {
      return NextResponse.redirect(`${appUrl}/auth/login`);
    }

    const userRes = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const info = (await userRes.json()) as {
      sub?: string;
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    if (!info.email || !info.sub) {
      return NextResponse.redirect(`${appUrl}/auth/login`);
    }

    const email = info.email.toLowerCase();
    let user = await prisma.user.findUnique({
      where: { email },
      include: { profile: true },
    });

    if (!user) {
      user = await prisma.user.create({
        data: {
          email,
          googleId: info.sub,
          name: info.name ?? email.split("@")[0] ?? "Learner",
          emailVerifiedAt: info.email_verified ? new Date() : null,
          role: "LEARNER",
          profile: {
            create: {
              preferredCurrency: "INR",
              skillLevel: "BEGINNER",
              onboardingCompleted: false,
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
            create: { name: "Starter watchlist", isDefault: true },
          },
        },
        include: { profile: true },
      });
    } else if (!user.googleId) {
      await prisma.user.update({
        where: { id: user.id },
        data: { googleId: info.sub },
      });
    }

    await createSession(user.id, req);
    const nextPath = user.profile?.onboardingCompleted ? "/dashboard" : "/onboarding";
    return NextResponse.redirect(`${appUrl}${nextPath}`);
  } catch (err) {
    console.error("[Google OAuth Error]", err);
    return NextResponse.redirect(`${appUrl}/auth/login`);
  }
}
