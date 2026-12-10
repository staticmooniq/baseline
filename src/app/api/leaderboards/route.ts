import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const scope = (req.nextUrl.searchParams.get("scope") ?? "GLOBAL").toUpperCase();
    const groupFilter = req.nextUrl.searchParams.get("group")?.trim();

    let followingIds: string[] = [];
    if (user && scope === "FRIENDS") {
      const follows = await prisma.follow.findMany({
        where: { followerId: user.id },
        select: { followingId: true },
      });
      followingIds = [user.id, ...follows.map((f) => f.followingId)];
    }

    const snapshots = await prisma.leaderboardSnapshot.findMany({
      where: {
        periodKey: "current",
        ...(scope === "FRIENDS" && user ? { userId: { in: followingIds } } : {}),
        ...(scope === "GROUP" && groupFilter
          ? { groupName: { contains: groupFilter, mode: "insensitive" } }
          : {}),
      },
      orderBy: { riskAdjustedScore: "desc" },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            profile: { select: { xp: true, collegeOrGroup: true, isPublicProfile: true } },
          },
        },
      },
      take: 50,
    });

    return jsonOk({
      scope,
      entries: snapshots.map((s, idx) => ({
        rank: idx + 1,
        userId: s.userId,
        name: s.user.name,
        collegeOrGroup: s.groupName ?? s.user.profile?.collegeOrGroup ?? null,
        isPublicProfile: s.user.profile?.isPublicProfile ?? false,
        xp: s.user.profile?.xp ?? 0,
        riskAdjustedScore: Number(s.riskAdjustedScore),
        totalReturnPercent: Number(s.totalReturnPercent),
        maxDrawdownPercent: Number(s.maxDrawdownPercent),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}
