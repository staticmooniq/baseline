import { NextRequest } from "next/server";
import {
  ContentReviewStatus,
  ContentVisibility,
  LessonDifficulty,
  LessonType,
  PublishStatus,
} from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { PERMITTED_LICENCES } from "@/lib/content/validator";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const createTrackSchema = z.object({
  kind: z.literal("TRACK"),
  slug: z.string().trim().min(2),
  title: z.string().trim().min(3),
  subtitle: z.string().trim().min(3),
  description: z.string().trim().min(5),
  difficulty: z.enum(["STARTER", "CORE", "ADVANCED"]).default("STARTER"),
});

const createModuleSchema = z.object({
  kind: z.literal("MODULE"),
  trackId: z.string().min(1),
  slug: z.string().trim().min(2),
  title: z.string().trim().min(3),
  description: z.string().trim().min(5),
  visibility: z.enum(["PUBLIC", "HIDDEN"]).default("PUBLIC"),
});

const createLessonSchema = z.object({
  kind: z.literal("LESSON"),
  moduleId: z.string().min(1),
  slug: z.string().trim().min(3),
  title: z.string().trim().min(3),
  summary: z.string().trim().min(5),
  bodyMarkdown: z.string().trim().min(20),
  estimatedMinutes: z.number().int().min(1).max(20).default(4),
  difficulty: z.enum(["STARTER", "CORE", "ADVANCED"]).default("STARTER"),
  lessonType: z
    .enum([
      "CONCEPT",
      "STORY",
      "SPOT_THE_SCAM",
      "MYTH_VS_FACT",
      "SCENARIO",
      "CASE_STUDY",
      "MINI_GAME",
    ])
    .default("CONCEPT"),
  sourceTitle: z.string().trim().min(2),
  sourcePublisher: z.string().trim().min(2),
  sourceUrl: z.string().url(),
  sourceLicence: z
    .string()
    .refine((v) => (PERMITTED_LICENCES as readonly string[]).includes(v), "Invalid licence"),
  approveNow: z.boolean().optional().default(false),
});

const createUnion = z.discriminatedUnion("kind", [
  createTrackSchema,
  createModuleSchema,
  createLessonSchema,
]);

const updateSchema = z.object({
  lessonId: z.string().min(1),
  title: z.string().trim().min(3).optional(),
  summary: z.string().trim().min(5).optional(),
  bodyMarkdown: z.string().trim().min(10).optional(),
  orderIndex: z.number().int().positive().optional(),
  changeSummary: z.string().trim().max(240).optional(),
  restoreRevisionId: z.string().min(1).optional(),
});

function markdownToSections(md: string) {
  const sections: Array<{ heading: string; body: string }> = [];
  let active = "Plain explanation";
  let buf: string[] = [];

  for (const line of md.split(/\r?\n/)) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      if (buf.join("\n").trim()) sections.push({ heading: active, body: buf.join("\n").trim() });
      active = m[1]!;
      buf = [];
    } else {
      buf.push(line);
    }
  }
  if (buf.join("\n").trim()) sections.push({ heading: active, body: buf.join("\n").trim() });
  return sections.length > 0 ? sections : [{ heading: "Overview", body: md.trim() }];
}

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const lessonId = req.nextUrl.searchParams.get("lessonId");
    if (lessonId) {
      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        include: {
          revisions: {
            orderBy: { versionNumber: "desc" },
            include: { editedBy: { select: { name: true } } },
          },
          statusLogs: {
            orderBy: { createdAt: "desc" },
            include: { changedBy: { select: { name: true } } },
          },
          lessonSources: { include: { source: true } },
        },
      });
      if (!lesson) return jsonError("Lesson not found.", 404);
      return jsonOk({ lesson });
    }

    const tracks = await prisma.track.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          select: { id: true, slug: true, title: true, orderIndex: true, visibility: true },
        },
      },
    });
    return jsonOk({ tracks });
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
    const parsed = createUnion.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your content fields.", 400);
    }

    if (parsed.data.kind === "TRACK") {
      const maxOrder = await prisma.track.aggregate({ _max: { orderIndex: true } });
      const created = await prisma.track.create({
        data: {
          slug: parsed.data.slug,
          title: parsed.data.title,
          subtitle: parsed.data.subtitle,
          description: parsed.data.description,
          difficulty: parsed.data.difficulty as LessonDifficulty,
          orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
          status: PublishStatus.PUBLISHED,
        },
      });
      return jsonOk({ track: created }, 201);
    }

    if (parsed.data.kind === "MODULE") {
      const maxOrder = await prisma.module.aggregate({
        where: { trackId: parsed.data.trackId },
        _max: { orderIndex: true },
      });
      const created = await prisma.module.create({
        data: {
          trackId: parsed.data.trackId,
          slug: `${parsed.data.trackId.slice(0, 6)}--${parsed.data.slug}`,
          title: parsed.data.title,
          description: parsed.data.description,
          visibility: parsed.data.visibility as ContentVisibility,
          orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        },
      });
      return jsonOk({ module: created }, 201);
    }

    const d = parsed.data;
    const maxOrder = await prisma.lesson.aggregate({
      where: { moduleId: d.moduleId },
      _max: { orderIndex: true },
    });
    const sections = markdownToSections(d.bodyMarkdown);
    const searchText = `${d.title} ${d.summary} ${d.bodyMarkdown}`.slice(0, 8000);
    const reviewStatus: ContentReviewStatus = d.approveNow ? "APPROVED" : "DRAFT";

    const created = await prisma.lesson.create({
      data: {
        moduleId: d.moduleId,
        slug: d.slug,
        contentKey: d.slug,
        title: d.title,
        summary: d.summary,
        contentJson: { sections },
        bodyMarkdown: d.bodyMarkdown,
        searchText,
        lessonType: d.lessonType as LessonType,
        difficulty: d.difficulty as LessonDifficulty,
        estimatedMinutes: d.estimatedMinutes,
        orderIndex: (maxOrder._max.orderIndex ?? 0) + 1,
        reviewStatus,
        status: d.approveNow ? PublishStatus.PUBLISHED : PublishStatus.DRAFT,
        reviewedByName: d.approveNow ? admin.name : null,
        lastReviewedAt: d.approveNow ? new Date() : null,
        isOutlineOnly: false,
        sourceOrigin: "ADMIN",
        version: 1,
      },
    });

    const srcSlug = `admin-${d.sourcePublisher.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${Date.now()}`;
    const src = await prisma.contentSource.create({
      data: {
        slug: srcSlug,
        title: d.sourceTitle,
        publisher: d.sourcePublisher,
        url: d.sourceUrl,
        licence: d.sourceLicence,
        shareAlikeRequired: d.sourceLicence.includes("SA"),
      },
    });

    await prisma.lessonSource.create({
      data: {
        lessonId: created.id,
        sourceId: src.id,
        retrievedOn: new Date().toISOString().slice(0, 10),
      },
    });

    await prisma.lessonRevision.create({
      data: {
        lessonId: created.id,
        versionNumber: 1,
        title: d.title,
        summary: d.summary,
        bodyMarkdown: d.bodyMarkdown,
        contentJson: { sections },
        changeSummary: "Created inside Admin CMS",
        editedById: admin.id,
      },
    });

    await prisma.$executeRawUnsafe(
      `UPDATE "Lesson" SET "searchVector" = to_tsvector('english', coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("searchText", '')) WHERE id = $1`,
      created.id
    );

    return jsonOk({ lesson: created }, 201);
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = updateSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid lesson update.", 400);

    const lesson = await prisma.lesson.findUnique({ where: { id: parsed.data.lessonId } });
    if (!lesson) return jsonError("Lesson not found.", 404);

    if (parsed.data.restoreRevisionId) {
      const rev = await prisma.lessonRevision.findFirst({
        where: { id: parsed.data.restoreRevisionId, lessonId: lesson.id },
      });
      if (!rev) return jsonError("Revision snapshot not found.", 404);

      const nextVer = lesson.version + 1;
      const updated = await prisma.$transaction(async (tx) => {
        const l = await tx.lesson.update({
          where: { id: lesson.id },
          data: {
            title: rev.title,
            summary: rev.summary,
            bodyMarkdown: rev.bodyMarkdown,
            contentJson: rev.contentJson as object,
            searchText: `${rev.title} ${rev.summary} ${rev.bodyMarkdown}`.slice(0, 8000),
            version: nextVer,
            sourceOrigin: "ADMIN",
            isOutlineOnly: false,
          },
        });
        await tx.lessonRevision.create({
          data: {
            lessonId: lesson.id,
            versionNumber: nextVer,
            title: rev.title,
            summary: rev.summary,
            bodyMarkdown: rev.bodyMarkdown,
            contentJson: rev.contentJson as object,
            changeSummary: `Restored revision v${rev.versionNumber}`,
            editedById: admin.id,
          },
        });
        return l;
      });
      await prisma.$executeRawUnsafe(
        `UPDATE "Lesson" SET "searchVector" = to_tsvector('english', coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("searchText", '')) WHERE id = $1`,
        updated.id
      );

      return jsonOk({ lesson: updated });
    }

    const nextTitle = parsed.data.title ?? lesson.title;
    const nextSummary = parsed.data.summary ?? lesson.summary;
    const nextBody = parsed.data.bodyMarkdown ?? lesson.bodyMarkdown;
    const sections = markdownToSections(nextBody);
    const nextVersion = lesson.version + 1;

    const updated = await prisma.$transaction(async (tx) => {
      const l = await tx.lesson.update({
        where: { id: lesson.id },
        data: {
          title: nextTitle,
          summary: nextSummary,
          bodyMarkdown: nextBody,
          contentJson: { sections },
          searchText: `${nextTitle} ${nextSummary} ${nextBody}`.slice(0, 8000),
          orderIndex: parsed.data.orderIndex ?? lesson.orderIndex,
          version: nextVersion,
          sourceOrigin: "ADMIN",
          isOutlineOnly: false,
        },
      });
      await tx.lessonRevision.create({
        data: {
          lessonId: lesson.id,
          versionNumber: nextVersion,
          title: nextTitle,
          summary: nextSummary,
          bodyMarkdown: nextBody,
          contentJson: { sections },
          changeSummary: parsed.data.changeSummary ?? `Admin edit v${nextVersion}`,
          editedById: admin.id,
        },
      });
      return l;
    });

    await prisma.$executeRawUnsafe(
      `UPDATE "Lesson" SET "searchVector" = to_tsvector('english', coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("searchText", '')) WHERE id = $1`,
      updated.id
    );

    return jsonOk({ lesson: updated });
  } catch (err) {
    return serverError(err);
  }
}
