import { prisma } from "@/lib/db";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const sources = await prisma.contentSource.findMany({
      orderBy: [{ publisher: "asc" }, { title: "asc" }],
      include: {
        lessons: {
          where: {
            lesson: {
              reviewStatus: "APPROVED",
              status: "PUBLISHED",
              isOutlineOnly: false,
            },
          },
          include: {
            lesson: { select: { slug: true, title: true } },
          },
        },
      },
    });

    const licenceBreakdown = new Map<string, number>();
    for (const s of sources) {
      licenceBreakdown.set(s.licence, (licenceBreakdown.get(s.licence) ?? 0) + 1);
    }

    return jsonOk({
      sources: sources.map((s) => ({
        id: s.id,
        title: s.title,
        publisher: s.publisher,
        url: s.url,
        licence: s.licence,
        shareAlikeRequired: s.shareAlikeRequired,
        approvedLessonsUsingCount: s.lessons.length,
        sampleLessons: s.lessons.slice(0, 5).map((ls) => ls.lesson),
      })),
      licenceSummary: Array.from(licenceBreakdown.entries()).map(([licence, count]) => ({
        licence,
        count,
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}
