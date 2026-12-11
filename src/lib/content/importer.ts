import crypto from "node:crypto";
import {
  ContentRegion,
  ContentReviewStatus,
  ContentVisibility,
  LessonDifficulty,
  LessonType,
  PrismaClient,
  PublishStatus,
  QuestionType,
} from "@prisma/client";
import { validateContentDirectory, ValidatedContentSet } from "@/lib/content/validator";

const DIFFICULTY_MAP: Record<string, LessonDifficulty> = {
  starter: "STARTER",
  core: "CORE",
  advanced: "ADVANCED",
};

const REGION_MAP: Record<string, ContentRegion> = {
  global: "GLOBAL",
  india: "INDIA",
};

const LESSON_TYPE_MAP: Record<string, LessonType> = {
  concept: "CONCEPT",
  story: "STORY",
  spot_the_scam: "SPOT_THE_SCAM",
  myth_vs_fact: "MYTH_VS_FACT",
  scenario: "SCENARIO",
  case_study: "CASE_STUDY",
  mini_game: "MINI_GAME",
};

const REVIEW_MAP: Record<string, ContentReviewStatus> = {
  draft: "DRAFT",
  reviewed: "REVIEWED",
  approved: "APPROVED",
};

function slugifySource(publisher: string, title: string): string {
  const base = `${publisher}-${title}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const hash = crypto.createHash("sha1").update(`${publisher}::${title}`).digest("hex").slice(0, 6);
  return `${base}-${hash}`;
}

export interface ImportSummary {
  tracksUpserted: number;
  modulesUpserted: number;
  unlockRulesUpserted: number;
  lessonsCreated: number;
  lessonsUpdated: number;
  sourcesUpserted: number;
  glossaryUpserted: number;
  countsByTrackAndStatus: Array<{ track: string; status: string; count: number }>;
}

export async function importValidatedContent(
  prisma: PrismaClient,
  validated: ValidatedContentSet
): Promise<ImportSummary> {
  let tracksUpserted = 0;
  let modulesUpserted = 0;
  let unlockRulesUpserted = 0;
  let lessonsCreated = 0;
  let lessonsUpdated = 0;
  let sourcesUpserted = 0;
  let glossaryUpserted = 0;

  // 1. Glossary terms from content/glossary/terms.json
  for (const g of validated.glossaryTerms) {
    await prisma.glossaryTerm.upsert({
      where: { slug: g.slug },
      update: {
        term: g.term,
        plainLabel: g.plainLabel,
        shortExplanation: g.shortExplanation,
        exampleText: g.exampleText,
        category: g.category,
        relatedLessonSlug: g.relatedLessonSlug ?? null,
        sourceTitle: g.sourceTitle,
        sourceLicence: g.sourceLicence,
        sourceUrl: g.sourceUrl,
      },
      create: {
        slug: g.slug,
        term: g.term,
        plainLabel: g.plainLabel,
        shortExplanation: g.shortExplanation,
        exampleText: g.exampleText,
        category: g.category,
        relatedLessonSlug: g.relatedLessonSlug ?? null,
        sourceTitle: g.sourceTitle,
        sourceLicence: g.sourceLicence,
        sourceUrl: g.sourceUrl,
      },
    });
    glossaryUpserted++;
  }

  // 2. Tracks
  const trackIdBySlug = new Map<string, string>();
  for (const t of validated.tracks) {
    const row = await prisma.track.upsert({
      where: { slug: t.slug },
      update: {
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        orderIndex: t.order,
        difficulty: DIFFICULTY_MAP[t.difficulty] ?? "STARTER",
        region: REGION_MAP[t.region] ?? "GLOBAL",
        isOptional: t.isOptional,
      },
      create: {
        slug: t.slug,
        title: t.title,
        subtitle: t.subtitle,
        description: t.description,
        orderIndex: t.order,
        difficulty: DIFFICULTY_MAP[t.difficulty] ?? "STARTER",
        region: REGION_MAP[t.region] ?? "GLOBAL",
        isOptional: t.isOptional,
        status: PublishStatus.PUBLISHED,
      },
    });
    trackIdBySlug.set(t.slug, row.id);
    tracksUpserted++;
  }

  // 3. UnlockRules & Modules
  const moduleIdByKey = new Map<string, string>();
  const unlockRuleIdBySlug = new Map<string, string>();

  for (const m of validated.modules) {
    let unlockRuleId: string | null = null;
    if (m.unlockRule) {
      const ruleRow = await prisma.unlockRule.upsert({
        where: { slug: m.unlockRule.slug },
        update: {
          title: m.unlockRule.title,
          description: m.unlockRule.description,
          hintText: m.unlockRule.hintText,
          ruleJson: m.unlockRule.ruleJson as object,
        },
        create: {
          slug: m.unlockRule.slug,
          title: m.unlockRule.title,
          description: m.unlockRule.description,
          hintText: m.unlockRule.hintText,
          ruleJson: m.unlockRule.ruleJson as object,
        },
      });
      unlockRuleId = ruleRow.id;
      unlockRuleIdBySlug.set(m.unlockRule.slug, ruleRow.id);
      unlockRulesUpserted++;
    }

    const trackId = trackIdBySlug.get(m.trackSlug);
    if (!trackId) continue;

    const moduleUniqueSlug = `${m.trackSlug}--${m.slug}`;
    const modRow = await prisma.module.upsert({
      where: { slug: moduleUniqueSlug },
      update: {
        trackId,
        title: m.title,
        description: m.description,
        orderIndex: m.order,
        visibility: m.visibility === "hidden" ? ContentVisibility.HIDDEN : ContentVisibility.PUBLIC,
        unlockRuleId,
      },
      create: {
        slug: moduleUniqueSlug,
        trackId,
        title: m.title,
        description: m.description,
        orderIndex: m.order,
        visibility: m.visibility === "hidden" ? ContentVisibility.HIDDEN : ContentVisibility.PUBLIC,
        unlockRuleId,
      },
    });
    moduleIdByKey.set(`${m.trackSlug}::${m.slug}`, modRow.id);
    modulesUpserted++;
  }

  // 4. Lessons, Sources, Revisions (preserving Admin edits & Learner progress!)
  const sourceCache = new Map<string, string>();

  for (const item of validated.lessons) {
    const fm = item.frontmatter;
    const moduleId = moduleIdByKey.get(`${fm.track}::${fm.module}`);
    if (!moduleId) continue;

    let lessonUnlockId: string | null = null;
    if (fm.unlockRule && typeof fm.unlockRule === "object") {
      const ruleRow = await prisma.unlockRule.upsert({
        where: { slug: fm.unlockRule.slug },
        update: {
          title: fm.unlockRule.title,
          description: fm.unlockRule.description,
          hintText: fm.unlockRule.hintText,
          ruleJson: fm.unlockRule.ruleJson as object,
        },
        create: {
          slug: fm.unlockRule.slug,
          title: fm.unlockRule.title,
          description: fm.unlockRule.description,
          hintText: fm.unlockRule.hintText,
          ruleJson: fm.unlockRule.ruleJson as object,
        },
      });
      lessonUnlockId = ruleRow.id;
      unlockRuleIdBySlug.set(fm.unlockRule.slug, ruleRow.id);
      unlockRulesUpserted++;
    } else if (typeof fm.unlockRule === "string") {
      lessonUnlockId = unlockRuleIdBySlug.get(fm.unlockRule) ?? null;
    }

    const contentSections = [
      { heading: "Hook", body: item.sections.hook },
      { heading: "Plain explanation", body: item.sections.plainExplanation },
      { heading: "Real-life example", body: item.sections.realLifeExample },
      { heading: "Try it", body: item.sections.tryIt },
      { heading: "Common mistake", body: item.sections.commonMistake },
    ].filter((s) => s.body.trim().length > 0);

    const searchText = [
      fm.title,
      fm.summary,
      fm.tags.join(" "),
      fm.glossaryTerms.join(" "),
      item.sections.hook,
      item.sections.plainExplanation,
      item.sections.realLifeExample,
      item.sections.commonMistake,
    ]
      .join(" ")
      .replace(/\s+/g, " ")
      .trim();

    const lessonSlug = fm.id;
    const existing = await prisma.lesson.findFirst({
      where: { OR: [{ contentKey: fm.id }, { slug: lessonSlug }] },
    });

    const mappedReview = REVIEW_MAP[fm.reviewStatus] ?? ContentReviewStatus.DRAFT;

    let lessonId: string;
    if (!existing) {
      const created = await prisma.lesson.create({
        data: {
          moduleId,
          slug: lessonSlug,
          contentKey: fm.id,
          title: fm.title,
          summary: fm.summary,
          contentJson: { sections: contentSections },
          structuredJson: (fm.structuredConfig as object) ?? undefined,
          bodyMarkdown: item.bodyMarkdown,
          searchText,
          lessonType: LESSON_TYPE_MAP[fm.lessonType] ?? LessonType.CONCEPT,
          difficulty: DIFFICULTY_MAP[fm.difficulty] ?? LessonDifficulty.STARTER,
          region: REGION_MAP[fm.region] ?? ContentRegion.INDIA,
          visibility:
            fm.visibility === "hidden" ? ContentVisibility.HIDDEN : ContentVisibility.PUBLIC,
          unlockRuleId: lessonUnlockId,
          prerequisites: fm.prerequisites,
          tags: fm.tags,
          glossaryTerms: fm.glossaryTerms,
          interactiveWidgetType: fm.widget ?? null,
          keyTakeaways: item.sections.hook ? [item.sections.hook.split(/\r?\n/)[0]!] : [],
          practiceInstrumentSymbol: fm.practiceSymbol ?? null,
          estimatedMinutes: fm.estimatedMinutes,
          orderIndex: fm.order,
          status:
            mappedReview === ContentReviewStatus.APPROVED
              ? PublishStatus.PUBLISHED
              : PublishStatus.DRAFT,
          reviewStatus: mappedReview,
          reviewedByName: fm.reviewedBy ?? null,
          lastReviewedAt: fm.lastReviewed ? new Date(fm.lastReviewed) : null,
          isOutlineOnly: fm.isOutlineOnly,
          sourceOrigin: "FILE",
          version: 1,
        },
      });
      lessonId = created.id;
      lessonsCreated++;

      await prisma.lessonRevision.create({
        data: {
          lessonId,
          versionNumber: 1,
          title: fm.title,
          summary: fm.summary,
          bodyMarkdown: item.bodyMarkdown,
          contentJson: { sections: contentSections },
          structuredJson: (fm.structuredConfig as object) ?? undefined,
          changeSummary: "Initial content import from Markdown file",
        },
      });
    } else {
      lessonId = existing.id;
      // Preserve Admin approval & live edits; only overwrite content when sourceOrigin !== "ADMIN"
      const preserveAdmin = existing.sourceOrigin === "ADMIN";
      const nextReviewStatus =
        existing.reviewStatus === ContentReviewStatus.APPROVED
          ? ContentReviewStatus.APPROVED
          : mappedReview;

      if (!preserveAdmin) {
        const bodyChanged =
          existing.bodyMarkdown !== item.bodyMarkdown || existing.title !== fm.title;
        const nextVersion = bodyChanged ? existing.version + 1 : existing.version;
        await prisma.lesson.update({
          where: { id: existing.id },
          data: {
            moduleId,
            contentKey: fm.id,
            title: fm.title,
            summary: fm.summary,
            contentJson: { sections: contentSections },
            structuredJson: (fm.structuredConfig as object) ?? undefined,
            bodyMarkdown: item.bodyMarkdown,
            searchText,
            lessonType: LESSON_TYPE_MAP[fm.lessonType] ?? LessonType.CONCEPT,
            difficulty: DIFFICULTY_MAP[fm.difficulty] ?? LessonDifficulty.STARTER,
            region: REGION_MAP[fm.region] ?? ContentRegion.INDIA,
            visibility:
              fm.visibility === "hidden" ? ContentVisibility.HIDDEN : ContentVisibility.PUBLIC,
            unlockRuleId: lessonUnlockId,
            prerequisites: fm.prerequisites,
            tags: fm.tags,
            glossaryTerms: fm.glossaryTerms,
            interactiveWidgetType: fm.widget ?? null,
            practiceInstrumentSymbol: fm.practiceSymbol ?? null,
            estimatedMinutes: fm.estimatedMinutes,
            orderIndex: fm.order,
            reviewStatus: nextReviewStatus,
            status:
              nextReviewStatus === ContentReviewStatus.APPROVED
                ? PublishStatus.PUBLISHED
                : PublishStatus.DRAFT,
            isOutlineOnly: fm.isOutlineOnly,
            version: nextVersion,
          },
        });
        if (bodyChanged) {
          await prisma.lessonRevision.create({
            data: {
              lessonId: existing.id,
              versionNumber: nextVersion,
              title: fm.title,
              summary: fm.summary,
              bodyMarkdown: item.bodyMarkdown,
              contentJson: { sections: contentSections },
              structuredJson: (fm.structuredConfig as object) ?? undefined,
              changeSummary: "Updated from /content Markdown import",
            },
          });
        }
      }
      lessonsUpdated++;
    }

    // Link ContentSource attribution cleanly
    for (const s of fm.sources) {
      const srcSlug = slugifySource(s.publisher, s.title);
      let sourceId = sourceCache.get(srcSlug);
      if (!sourceId) {
        const srcRow = await prisma.contentSource.upsert({
          where: { slug: srcSlug },
          update: {
            title: s.title,
            publisher: s.publisher,
            url: s.url,
            licence: s.licence,
            shareAlikeRequired: s.licence.includes("SA"),
          },
          create: {
            slug: srcSlug,
            title: s.title,
            publisher: s.publisher,
            url: s.url,
            licence: s.licence,
            shareAlikeRequired: s.licence.includes("SA"),
          },
        });
        sourceId = srcRow.id;
        sourceCache.set(srcSlug, sourceId);
        sourcesUpserted++;
      }

      await prisma.lessonSource.upsert({
        where: { lessonId_sourceId: { lessonId, sourceId } },
        update: {
          adaptationNote: s.adaptationNote ?? null,
          retrievedOn: s.retrievedOn,
        },
        create: {
          lessonId,
          sourceId,
          adaptationNote: s.adaptationNote ?? null,
          retrievedOn: s.retrievedOn,
        },
      });
    }

    // Quick-check questions scoped per lesson (idempotent replace ONLY on unattempted/clean or upsert by prompt order)
    if (!fm.isOutlineOnly && item.questions.length > 0) {
      const existingQuiz = await prisma.quiz.findFirst({
        where: { moduleId, title: `Quick check: ${fm.title}` },
        include: { questions: true },
      });

      if (!existingQuiz) {
        await prisma.quiz.create({
          data: {
            moduleId,
            title: `Quick check: ${fm.title}`,
            description: `Check your understanding of ${fm.title}.`,
            passPercentage: 65,
            isCourseFinal: false,
            questions: {
              create: item.questions.map((q, idx) => ({
                type:
                  q.type === "true_false" ? QuestionType.TRUE_FALSE : QuestionType.MULTIPLE_CHOICE,
                prompt: q.prompt,
                optionsJson: q.options,
                correctAnswerIndex: q.correctAnswerIndex,
                explanation: q.explanation,
                conceptTag: q.conceptTag ?? fm.tags[0] ?? fm.id,
                orderIndex: idx + 1,
              })),
            },
          },
        });
      }
    }
  }

  // 5. Recompute PostgreSQL GIN full-text search vectors in SQL
  await prisma.$executeRawUnsafe(`
    UPDATE "Lesson"
    SET "searchVector" = to_tsvector('english', coalesce("title", '') || ' ' || coalesce("summary", '') || ' ' || coalesce("searchText", ''))
  `);
  await prisma.$executeRawUnsafe(`
    UPDATE "GlossaryTerm"
    SET "searchVector" = to_tsvector('english', coalesce("term", '') || ' ' || coalesce("plainLabel", '') || ' ' || coalesce("shortExplanation", ''))
  `);

  const grouped = await prisma.lesson.findMany({
    select: {
      reviewStatus: true,
      module: {
        select: { track: { select: { title: true } }, course: { select: { title: true } } },
      },
    },
  });

  const counter = new Map<string, number>();
  for (const row of grouped) {
    const tName = row.module.track?.title ?? row.module.course?.title ?? "Unassigned";
    const key = `${tName}::${row.reviewStatus}`;
    counter.set(key, (counter.get(key) ?? 0) + 1);
  }

  const countsByTrackAndStatus = Array.from(counter.entries()).map(([k, count]) => {
    const [track, status] = k.split("::");
    return { track: track!, status: status!, count };
  });

  return {
    tracksUpserted,
    modulesUpserted,
    unlockRulesUpserted,
    lessonsCreated,
    lessonsUpdated,
    sourcesUpserted,
    glossaryUpserted,
    countsByTrackAndStatus,
  };
}

export async function runContentImportCli(prisma: PrismaClient, contentDir: string) {
  const validated = validateContentDirectory(contentDir);
  const errors = validated.issues.filter((i) => i.severity === "error");
  if (errors.length > 0) {
    return { ok: false as const, validated, errors };
  }
  const summary = await importValidatedContent(prisma, validated);
  return { ok: true as const, validated, summary };
}
