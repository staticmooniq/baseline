import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const followSchema = z.object({
  targetUserId: z.string().min(1),
});

export async function GET() {
  try {
    const me = await getCurrentUser();
    const publicUsers = await prisma.user.findMany({
      where: {
        deletedAt: null,
        profile: { isPublicProfile: true },
      },
      select: {
        id: true,
        name: true,
        profile: {
          select: {
            skillLevel: true,
            xp: true,
            currentStreak: true,
            bio: true,
            collegeOrGroup: true,
          },
        },
        badges: { include: { badge: { select: { title: true } } } },
        _count: { select: { followers: true } },
      },
      take: 40,
    });

    const myFollows = me
      ? await prisma.follow.findMany({
          where: { followerId: me.id },
          select: { followingId: true },
        })
      : [];
    const followSet = new Set(myFollows.map((f) => f.followingId));

    return jsonOk({
      profiles: publicUsers.map((u) => ({
        id: u.id,
        name: u.name,
        isMe: me?.id === u.id,
        isFollowing: followSet.has(u.id),
        followersCount: u._count.followers,
        skillLevel: u.profile?.skillLevel ?? "BEGINNER",
        xp: u.profile?.xp ?? 0,
        currentStreak: u.profile?.currentStreak ?? 0,
        bio: u.profile?.bio ?? "",
        collegeOrGroup: u.profile?.collegeOrGroup ?? null,
        badges: u.badges.map((b) => b.badge.title),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const me = await getCurrentUser();
    if (!me) return jsonError("Please sign in to follow learners.", 401);

    const body = await req.json().catch(() => null);
    const parsed = followSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid user.", 400);

    if (parsed.data.targetUserId === me.id) {
      return jsonError("You can't follow yourself.", 400);
    }

    const existing = await prisma.follow.findUnique({
      where: {
        followerId_followingId: {
          followerId: me.id,
          followingId: parsed.data.targetUserId,
        },
      },
    });

    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      return jsonOk({ following: false });
    }

    await prisma.follow.create({
      data: { followerId: me.id, followingId: parsed.data.targetUserId },
    });
    return jsonOk({ following: true });
  } catch (err) {
    return serverError(err);
  }
}
