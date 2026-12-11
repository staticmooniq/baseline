import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to see your certificates and badges.", 401);
    }

    const [certificates, badges] = await Promise.all([
      prisma.certificate.findMany({
        where: { userId: user.id },
        include: {
          course: { select: { slug: true, title: true } },
          track: { select: { slug: true, title: true } },
        },
        orderBy: { issuedAt: "desc" },
      }),
      prisma.userBadge.findMany({
        where: { userId: user.id },
        include: { badge: true },
        orderBy: { earnedAt: "desc" },
      }),
    ]);

    return jsonOk({
      certificates: certificates.map((c) => ({
        id: c.id,
        certificateCode: c.certificateCode,
        recipientName: c.recipientName,
        courseTitle: c.course?.title ?? c.track?.title ?? "Learning Track",
        courseSlug: c.course?.slug ?? c.track?.slug ?? "learn",
        issuedAt: c.issuedAt.toISOString(),
      })),
      badges: badges.map((ub) => ({
        id: ub.id,
        slug: ub.badge.slug,
        title: ub.badge.title,
        description: ub.badge.description,
        iconName: ub.badge.iconName,
        earnedAt: ub.earnedAt.toISOString(),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}
