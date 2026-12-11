import { NextRequest } from "next/server";
import { ContentReviewStatus, PublishStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { PERMITTED_LICENCES } from "@/lib/content/validator";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const reviewActionSchema = z.discriminatedUnion("action", [
  z.object({
    action: z.enum(["APPROVE", "REQUEST_CHANGES", "REJECT", "MARK_REVIEWED"]),
    lessonId: z.string().min(1),
    comment: z.string().max(600).optional(),
  }),
  z.object({
    action: z.literal("BULK_APPROVE"),
    lessonIds: z.array(z.string().min(1)).min(1).max(150),
    comment: z.string().max(600).optional(),
  }),
]);

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const statusParam = req.nextUrl.searchParams.get("status")?.toUpperCase() ?? "ALL";
    const trackSlug = req.nextUrl.searchParams.get("track")?.trim() ?? "ALL";
    const includeOutlines = req.nextUrl.searchParams.get("outlines") === "1";

    const [tracks, lessons] = await Promise.all([
      prisma.track.findMany({
        orderBy: { orderIndex: "asc" },
        select: { id: true, slug: true, title: true },
      }),
      prisma.lesson.findMany({
        where: {
          ...(includeOutlines ? {} : { isOutlineOnly: false }),
          ...(statusParam !== "ALL" ? { reviewStatus: statusParam as ContentReviewStatus } : {}),
          ...(trackSlug !== "ALL" ? { module: { track: { slug: trackSlug } } } : {}),
        },
        orderBy: [{ reviewStatus: "asc" }, { updatedAt: "desc" }],
        include: {
          module: {
            select: {
              id: true,
              title: true,
              visibility: true,
              track: { select: { slug: true, title: true } },
              course: { select: { slug: true, title: true } },
            },
          },
          lessonSources: { include: { source: true } },
          statusLogs: { orderBy: { createdAt: "desc" }, take: 3 },
        },
        take: 150,
      }),
    ]);

    // Compute counts by track and status across ALL lessons in DB
    const allStats = await prisma.lesson.findMany({
      select: {
        reviewStatus: true,
        isOutlineOnly: true,
        module: {
          select: {
            track: { select: { slug: true, title: true } },
            course: { select: { slug: true, title: true } },
          },
        },
      },
    });

    const summaryMap = new Map<
      string,
      {
        track: string;
        slug: string;
        draftFull: number;
        reviewed: number;
        approved: number;
        changesRequested: number;
        rejected: number;
        outlines: number;
      }
    >();

    for (const row of allStats) {
      const isTrack = Boolean(row.module.track);
      const tSlug = row.module.track?.slug ?? row.module.course?.slug ?? "unassigned";
      const key = `${isTrack ? "track" : "course"}:${tSlug}`;
      const rawTitle = row.module.track?.title ?? row.module.course?.title ?? "Unassigned";
      const tTitle = isTrack ? `${rawTitle} (Track)` : `${rawTitle} (Core Course)`;
      if (!summaryMap.has(key)) {
        summaryMap.set(key, {
          track: tTitle,
          slug: tSlug,
          draftFull: 0,
          reviewed: 0,
          approved: 0,
          changesRequested: 0,
          rejected: 0,
          outlines: 0,
        });
      }
      const entry = summaryMap.get(key)!;
      if (row.isOutlineOnly) {
        entry.outlines++;
      } else if (row.reviewStatus === "APPROVED") {
        entry.approved++;
      } else if (row.reviewStatus === "REVIEWED") {
        entry.reviewed++;
      } else if (row.reviewStatus === "CHANGES_REQUESTED") {
        entry.changesRequested++;
      } else if (row.reviewStatus === "REJECTED") {
        entry.rejected++;
      } else {
        entry.draftFull++;
      }
    }

    return jsonOk({
      tracks,
      countsByTrack: Array.from(summaryMap.values()),
      lessons: lessons.map((l) => {
        const hasSources = l.lessonSources.length > 0;
        const allLicencesPermitted = l.lessonSources.every((ls) =>
          (PERMITTED_LICENCES as readonly string[]).includes(ls.source.licence)
        );
        return {
          id: l.id,
          slug: l.slug,
          title: l.title,
          summary: l.summary,
          lessonType: l.lessonType,
          difficulty: l.difficulty,
          reviewStatus: l.reviewStatus,
          reviewedByName: l.reviewedByName,
          lastReviewedAt: l.lastReviewedAt?.toISOString() ?? null,
          isOutlineOnly: l.isOutlineOnly,
          version: l.version,
          trackTitle: l.module.track?.title ?? l.module.course?.title ?? "General",
          trackSlug: l.module.track?.slug ?? l.module.course?.slug ?? "",
          moduleTitle: l.module.title,
          moduleVisibility: l.module.visibility,
          bodyMarkdown: l.bodyMarkdown,
          contentJson: l.contentJson,
          sources: l.lessonSources.map((ls) => ({
            title: ls.source.title,
            publisher: ls.source.publisher,
            url: ls.source.url,
            licence: ls.source.licence,
            retrievedOn: ls.retrievedOn,
          })),
          checklist: {
            hasSources,
            allLicencesPermitted,
            isFullLesson: !l.isOutlineOnly,
          },
          recentLogs: l.statusLogs,
        };
      }),
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = reviewActionSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid review action.", 400);

    const now = new Date();

    if (parsed.data.action === "BULK_APPROVE") {
      const targets = await prisma.lesson.findMany({
        where: { id: { in: parsed.data.lessonIds } },
        include: { lessonSources: { include: { source: true } } },
      });

      const approvedIds: string[] = [];
      const blockedReasons: Array<{ slug: string; reason: string }> = [];

      for (const t of targets) {
        if (t.isOutlineOnly) {
          blockedReasons.push({
            slug: t.slug,
            reason: "Outline-only stubs cannot be approved yet.",
          });
          continue;
        }
        if (t.lessonSources.length === 0) {
          blockedReasons.push({ slug: t.slug, reason: "Missing licensed sources." });
          continue;
        }
        const validLicence = t.lessonSources.every((ls) =>
          (PERMITTED_LICENCES as readonly string[]).includes(ls.source.licence)
        );
        if (!validLicence) {
          blockedReasons.push({ slug: t.slug, reason: "Unknown or unpermitted source licence." });
          continue;
        }
        approvedIds.push(t.id);
      }

      if (approvedIds.length > 0) {
        await prisma.$transaction(async (tx) => {
          await tx.lesson.updateMany({
            where: { id: { in: approvedIds } },
            data: {
              reviewStatus: ContentReviewStatus.APPROVED,
              status: PublishStatus.PUBLISHED,
              reviewedByName: admin.name,
              lastReviewedAt: now,
            },
          });

          for (const id of approvedIds) {
            await tx.lessonStatusLog.create({
              data: {
                lessonId: id,
                toStatus: ContentReviewStatus.APPROVED,
                changedById: admin.id,
                comment: parsed.data.comment ?? "Bulk approved after review",
              },
            });
          }
        });
      }

      return jsonOk({
        approvedCount: approvedIds.length,
        blocked: blockedReasons,
        message:
          blockedReasons.length > 0
            ? `Approved ${approvedIds.length} lessons; ${blockedReasons.length} blocked due to missing sources or draft outline.`
            : `Approved ${approvedIds.length} lessons — now live to learners without redeploying!`,
      });
    }

    const { lessonId, action, comment } = parsed.data;
    const target = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { lessonSources: { include: { source: true } } },
    });
    if (!target) return jsonError("Lesson not found.", 404);

    if (action === "APPROVE") {
      if (target.isOutlineOnly) {
        return jsonError(
          "Cannot approve an outline-only placeholder until full text is added.",
          400
        );
      }
      if (target.lessonSources.length === 0) {
        return jsonError("Cannot approve a lesson with zero attributed sources.", 400);
      }
      const validLic = target.lessonSources.every((ls) =>
        (PERMITTED_LICENCES as readonly string[]).includes(ls.source.licence)
      );
      if (!validLic) {
        return jsonError("Cannot approve a lesson containing an unknown source licence.", 400);
      }
    }

    const nextReviewStatus: ContentReviewStatus =
      action === "APPROVE"
        ? "APPROVED"
        : action === "MARK_REVIEWED"
          ? "REVIEWED"
          : action === "REQUEST_CHANGES"
            ? "CHANGES_REQUESTED"
            : "REJECTED";

    const nextPublishStatus: PublishStatus =
      nextReviewStatus === "APPROVED" ? "PUBLISHED" : "DRAFT";

    await prisma.$transaction([
      prisma.lesson.update({
        where: { id: lessonId },
        data: {
          reviewStatus: nextReviewStatus,
          status: nextPublishStatus,
          reviewedByName: admin.name,
          lastReviewedAt: now,
        },
      }),
      prisma.lessonStatusLog.create({
        data: {
          lessonId,
          fromStatus: target.reviewStatus,
          toStatus: nextReviewStatus,
          changedById: admin.id,
          comment: comment ?? `Action: ${action}`,
        },
      }),
    ]);

    return jsonOk({ ok: true, reviewStatus: nextReviewStatus });
  } catch (err) {
    return serverError(err);
  }
}
