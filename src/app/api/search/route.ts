import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonOk, serverError } from "@/lib/api-response";

interface LessonFtsRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  estimatedMinutes: number;
  lessonType: string;
  trackTitle: string | null;
  trackSlug: string | null;
  rank: number;
}

interface GlossaryFtsRow {
  id: string;
  slug: string;
  term: string;
  plainLabel: string;
  shortExplanation: string;
  category: string;
}

export async function GET(req: NextRequest) {
  try {
    const q = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
    if (q.length < 2) {
      return jsonOk({ lessons: [], glossary: [] });
    }

    // PostgreSQL built-in full-text search (GIN indexed tsvector + plainto_tsquery + ts_rank)
    let lessonMatches = await prisma.$queryRaw<LessonFtsRow[]>`
      SELECT
        l.id,
        l.slug,
        l.title,
        l.summary,
        l."estimatedMinutes",
        l."lessonType"::text AS "lessonType",
        COALESCE(t.title, c.title) AS "trackTitle",
        COALESCE(t.slug, c.slug) AS "trackSlug",
        ts_rank(l."searchVector", plainto_tsquery('english', ${q})) AS rank
      FROM "Lesson" l
      JOIN "Module" m ON m.id = l."moduleId"
      LEFT JOIN "Track" t ON t.id = m."trackId"
      LEFT JOIN "Course" c ON c.id = m."courseId"
      WHERE l.status = 'PUBLISHED'
        AND l."reviewStatus" = 'APPROVED'
        AND l."isOutlineOnly" = false
        AND l.visibility = 'PUBLIC'
        AND m.visibility = 'PUBLIC'
        AND l."searchVector" @@ plainto_tsquery('english', ${q})
      ORDER BY rank DESC, l."orderIndex" ASC
      LIMIT 12
    `;

    // Friendly prefix fallback if user typed a short stem
    if (lessonMatches.length === 0) {
      const likeTerm = `%${q}%`;
      lessonMatches = await prisma.$queryRaw<LessonFtsRow[]>`
        SELECT
          l.id,
          l.slug,
          l.title,
          l.summary,
          l."estimatedMinutes",
          l."lessonType"::text AS "lessonType",
          COALESCE(t.title, c.title) AS "trackTitle",
          COALESCE(t.slug, c.slug) AS "trackSlug",
          0.1::float AS rank
        FROM "Lesson" l
        JOIN "Module" m ON m.id = l."moduleId"
        LEFT JOIN "Track" t ON t.id = m."trackId"
        LEFT JOIN "Course" c ON c.id = m."courseId"
        WHERE l.status = 'PUBLISHED'
          AND l."reviewStatus" = 'APPROVED'
          AND l."isOutlineOnly" = false
          AND l.visibility = 'PUBLIC'
          AND m.visibility = 'PUBLIC'
          AND (l.title ILIKE ${likeTerm} OR l.summary ILIKE ${likeTerm})
        ORDER BY l."orderIndex" ASC
        LIMIT 12
      `;
    }

    let glossaryMatches = await prisma.$queryRaw<GlossaryFtsRow[]>`
      SELECT id, slug, term, "plainLabel", "shortExplanation", category
      FROM "GlossaryTerm"
      WHERE "searchVector" @@ plainto_tsquery('english', ${q})
      ORDER BY ts_rank("searchVector", plainto_tsquery('english', ${q})) DESC
      LIMIT 8
    `;

    if (glossaryMatches.length === 0) {
      const likeTerm = `%${q}%`;
      glossaryMatches = await prisma.$queryRaw<GlossaryFtsRow[]>`
        SELECT id, slug, term, "plainLabel", "shortExplanation", category
        FROM "GlossaryTerm"
        WHERE term ILIKE ${likeTerm} OR "plainLabel" ILIKE ${likeTerm}
        ORDER BY term ASC
        LIMIT 8
      `;
    }

    return jsonOk({ lessons: lessonMatches, glossary: glossaryMatches });
  } catch (err) {
    return serverError(err);
  }
}
