import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) {
      return jsonError("Admin access required.", 403);
    }

    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000);

    const [
      totalUsers,
      lessonsCompletedCount,
      activeTradersGroups,
      retainedProfiles,
      requestsTotal,
      requestsWaiting,
      notifyInterestCount,
      openReportsCount,
    ] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.lessonProgress.count({ where: { completed: true } }),
      prisma.trade.groupBy({ by: ["portfolioId"] }),
      prisma.profile.count({ where: { lastActiveDate: { gte: sevenDaysAgo } } }),
      prisma.portfolioRequest.count(),
      prisma.portfolioRequest.count({ where: { status: "WAITING_FOR_PAYMENT" } }),
      prisma.paymentInterest.count({ where: { notifyWhenLive: true } }),
      prisma.report.count({ where: { status: "OPEN" } }),
    ]);

    return jsonOk({
      analytics: {
        totalUsers,
        lessonsCompletedCount,
        activeTradersCount: activeTradersGroups.length,
        weeklyRetainedLearners: retainedProfiles,
        requestsTotal,
        requestsWaiting,
        notifyInterestCount,
        openReportsCount,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
