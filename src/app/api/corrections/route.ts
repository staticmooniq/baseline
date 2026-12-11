import { prisma } from "@/lib/db";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const corrections = await prisma.lessonFeedback.findMany({
      where: {
        type: "REPORT_MISTAKE",
        resolutionStatus: "RESOLVED",
        publicCorrectionNote: { not: null },
      },
      orderBy: { resolvedAt: "desc" },
      include: {
        lesson: { select: { slug: true, title: true } },
      },
      take: 50,
    });

    return jsonOk({
      corrections: corrections.map((c) => ({
        id: c.id,
        lessonSlug: c.lesson.slug,
        lessonTitle: c.lesson.title,
        reportedIssue: c.message,
        publicCorrectionNote: c.publicCorrectionNote,
        resolvedAt: c.resolvedAt?.toISOString() ?? c.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}
