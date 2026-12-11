import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { load as loadYaml } from "js-yaml";
import { z } from "zod";

export const PERMITTED_LICENCES = [
  "Public Domain (US Government)",
  "Public Domain",
  "CC BY 4.0",
  "CC BY 3.0",
  "CC BY-SA 4.0",
  "CC BY-SA 3.0",
  "RBI Educational Attribution",
  "SEBI Educational Attribution",
  "NSE / BSE Educational Attribution",
  "Wikimedia CC BY-SA 4.0",
] as const;

const UNLOCK_RULE_TYPES = new Set([
  "ALL",
  "ANY",
  "TRACK_COMPLETED",
  "LESSONS_COMPLETED",
  "MIN_XP",
  "MIN_STREAK",
  "QUIZ_HIGH_SCORE",
  "FIRST_TRADE",
  "PORTFOLIO_BLUEPRINT",
  "SCENARIO_COMPLETED",
  "TRADES_COUNT",
  "JOURNAL_COUNT",
  "SCAM_SCORE",
]);

export const unlockConditionSchema: z.ZodType<Record<string, unknown>> = z.lazy(() =>
  z.object({
    type: z.string().refine((v) => UNLOCK_RULE_TYPES.has(v), "Unknown unlock condition type"),
    trackSlug: z.string().optional(),
    count: z.number().int().positive().optional(),
    xp: z.number().int().nonnegative().optional(),
    days: z.number().int().positive().optional(),
    minScore: z.number().int().min(1).max(100).optional(),
    lessonType: z.string().optional(),
    conditions: z.array(unlockConditionSchema).optional(),
  })
);

export const unlockRuleObjectSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(2),
  description: z.string().min(5),
  hintText: z.string().min(5),
  ruleJson: unlockConditionSchema,
});

export const trackMetaSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(2),
  subtitle: z.string().min(3),
  description: z.string().min(5),
  order: z.number().int().positive(),
  difficulty: z.enum(["starter", "core", "advanced"]).default("starter"),
  region: z.enum(["global", "india"]).default("global"),
  isOptional: z.boolean().default(false),
});

export const moduleMetaSchema = z.object({
  slug: z.string().min(2),
  title: z.string().min(2),
  description: z.string().min(5),
  order: z.number().int().positive(),
  visibility: z.enum(["public", "hidden"]).default("public"),
  unlockRule: unlockRuleObjectSchema.nullable().optional(),
});

export const sourceSchema = z.object({
  title: z.string().min(2, "Source title is required"),
  publisher: z.string().min(2, "Source publisher is required"),
  url: z.string().url("Source URL must be valid"),
  licence: z
    .string()
    .refine(
      (v) => (PERMITTED_LICENCES as readonly string[]).includes(v),
      `Unknown or unpermitted licence. Must be one of: ${PERMITTED_LICENCES.join(", ")}`
    ),
  retrievedOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "retrievedOn must use YYYY-MM-DD"),
  adaptationNote: z.string().optional(),
});

export const quickCheckQuestionSchema = z.object({
  prompt: z.string().min(6),
  type: z.enum(["multiple_choice", "true_false"]).default("multiple_choice"),
  options: z.array(z.string().min(1)).min(2),
  correctAnswerIndex: z.number().int().nonnegative(),
  explanation: z.string().min(8),
  conceptTag: z.string().min(2).optional(),
});

export const lessonFrontmatterSchema = z.object({
  id: z.string().min(3),
  track: z.string().min(2),
  module: z.string().min(2),
  order: z.number().int().positive(),
  title: z.string().min(3),
  summary: z.string().min(8),
  estimatedMinutes: z.number().int().min(1).max(20),
  difficulty: z.enum(["starter", "core", "advanced"]),
  lessonType: z
    .enum([
      "concept",
      "story",
      "spot_the_scam",
      "myth_vs_fact",
      "scenario",
      "case_study",
      "mini_game",
    ])
    .default("concept"),
  prerequisites: z.array(z.string()).default([]),
  tags: z.array(z.string()).min(1),
  glossaryTerms: z.array(z.string()).default([]),
  widget: z.string().nullable().optional(),
  practiceSymbol: z.string().nullable().optional(),
  visibility: z.enum(["public", "hidden"]).default("public"),
  unlockRule: z.union([z.string(), unlockRuleObjectSchema]).nullable().optional(),
  region: z.enum(["global", "india"]).default("india"),
  reviewStatus: z.enum(["draft", "reviewed", "approved"]).default("draft"),
  reviewedBy: z.string().nullable().optional(),
  lastReviewed: z.string().nullable().optional(),
  isOutlineOnly: z.boolean().default(false),
  structuredConfig: z.record(z.unknown()).nullable().optional(),
  sources: z.array(sourceSchema).min(1, "Every lesson must include at least one licensed source"),
});

export type TrackMeta = z.infer<typeof trackMetaSchema>;
export type ModuleMeta = z.infer<typeof moduleMetaSchema>;
export type LessonFrontmatter = z.infer<typeof lessonFrontmatterSchema>;
export type QuickCheckQuestion = z.infer<typeof quickCheckQuestionSchema>;

export interface ParsedLessonFile {
  filePath: string;
  frontmatter: LessonFrontmatter;
  sections: {
    hook: string;
    plainExplanation: string;
    realLifeExample: string;
    tryIt: string;
    commonMistake: string;
    quickCheckRaw: string;
    sourcesText: string;
  };
  bodyMarkdown: string;
  questions: QuickCheckQuestion[];
  warnings: string[];
}

export interface ValidationIssue {
  file: string;
  message: string;
  severity: "error" | "warning";
}

export interface ValidatedContentSet {
  tracks: TrackMeta[];
  modules: Array<ModuleMeta & { trackSlug: string; filePath: string }>;
  lessons: ParsedLessonFile[];
  glossaryTerms: Array<{
    slug: string;
    term: string;
    plainLabel: string;
    shortExplanation: string;
    exampleText: string;
    category: string;
    relatedLessonSlug?: string | null;
    sourceTitle: string;
    sourceLicence: string;
    sourceUrl: string;
  }>;
  issues: ValidationIssue[];
}

const REQUIRED_SECTIONS = [
  "Hook",
  "Plain explanation",
  "Real-life example",
  "Try it",
  "Common mistake",
  "Quick check",
  "Sources",
] as const;

const BANNED_PROSE_REGEXES: Array<{ label: string; re: RegExp }> = [
  { label: "Placeholder text", re: /\blorem ipsum\b|\btodo:/i },
  {
    label: "Hype phrase",
    re: /\b(unlock the power of|revolutionize your|cutting-edge|empower your)\b/i,
  },
  {
    label: "Developer jargon",
    re: /\b(session expired \(401\)|sync failed|invalid input|rate limit|stack trace|null pointer)\b/i,
  },
  {
    label: "Directive investment advice",
    re: /\b(you should buy|you must buy|you should sell|guaranteed returns|guaranteed profit)\b/i,
  },
  { label: "Emoji character", re: /[\u{1F300}-\u{1FAFF}]/u },
];

const JARGON_NEEDING_EXPLANATION = [
  "sharpe ratio",
  "max drawdown",
  "stop-loss",
  "limit order",
  "arbitrage",
  "derivatives",
  "beta",
  "p/e ratio",
];

function extractSections(markdownBody: string): {
  headingsFound: string[];
  sectionsByName: Record<string, string>;
} {
  const lines = markdownBody.split(/\r?\n/);
  const headingsFound: string[] = [];
  const sectionsByName: Record<string, string> = {};
  let active: string | null = null;
  let buffer: string[] = [];

  for (const line of lines) {
    const m = /^##\s+(.+?)\s*$/.exec(line);
    if (m) {
      if (active) {
        sectionsByName[active] = buffer.join("\n").trim();
      }
      active = m[1]!;
      headingsFound.push(active);
      buffer = [];
    } else if (active) {
      buffer.push(line);
    }
  }
  if (active) {
    sectionsByName[active] = buffer.join("\n").trim();
  }
  return { headingsFound, sectionsByName };
}

function parseQuestions(
  rawSection: string,
  siblingQuizPath: string
): { questions: QuickCheckQuestion[]; error?: string } {
  if (fs.existsSync(siblingQuizPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(siblingQuizPath, "utf8"));
      const arr = z.array(quickCheckQuestionSchema).min(2).max(4).safeParse(parsed);
      if (!arr.success) {
        return {
          questions: [],
          error: `Sibling quiz JSON invalid: ${arr.error.issues[0]?.message}`,
        };
      }
      return { questions: arr.data };
    } catch {
      return { questions: [], error: "Could not parse sibling .quiz.json file." };
    }
  }

  const fenceMatch = /```(?:json|yaml|yml)\s*\r?\n([\s\S]*?)```/i.exec(rawSection);
  if (!fenceMatch) {
    return {
      questions: [],
      error: "Quick check section must include a ```yaml or ```json block of 2-4 questions.",
    };
  }
  try {
    const loaded = loadYaml(fenceMatch[1]!);
    const arr = z.array(quickCheckQuestionSchema).min(2).max(4).safeParse(loaded);
    if (!arr.success) {
      return {
        questions: [],
        error: `Quick check schema invalid: ${arr.error.issues[0]?.message}`,
      };
    }
    for (const q of arr.data) {
      if (q.correctAnswerIndex >= q.options.length) {
        return {
          questions: [],
          error: `Question "${q.prompt}" has correctAnswerIndex out of bounds.`,
        };
      }
    }
    return { questions: arr.data };
  } catch (err) {
    return { questions: [], error: `Quick check YAML/JSON parse error: ${String(err)}` };
  }
}

function lintPlainLanguage(
  fileRel: string,
  text: string,
  glossaryTerms: string[],
  issues: ValidationIssue[]
) {
  for (const { label, re } of BANNED_PROSE_REGEXES) {
    if (re.test(text)) {
      issues.push({
        file: fileRel,
        severity: "error",
        message: `Banned prose (${label}) detected.`,
      });
    }
  }

  const lower = text.toLowerCase();
  for (const term of JARGON_NEEDING_EXPLANATION) {
    if (lower.includes(term)) {
      const idx = lower.indexOf(term);
      const windowSlice = lower.slice(Math.max(0, idx - 80), Math.min(lower.length, idx + 80));
      const hasParenOrTerm =
        windowSlice.includes("(") ||
        windowSlice.includes("means") ||
        windowSlice.includes("called") ||
        glossaryTerms.some((t) => term.includes(t.replace(/-/g, " ")) || term.includes(t));
      if (!hasParenOrTerm) {
        issues.push({
          file: fileRel,
          severity: "warning",
          message: `Finance term "${term}" appears without inline plain explanation or matching glossaryTerms entry.`,
        });
      }
    }
  }

  // Flag overly long sentences (> 48 words error, > 34 warning) outside code blocks
  const proseOnly = text.replace(/```[\s\S]*?```/g, " ").replace(/[#*_>`-]/g, " ");
  const sentences = proseOnly
    .split(/[.!?]+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  for (const s of sentences) {
    const words = s.split(/\s+/).filter(Boolean).length;
    if (words > 55) {
      issues.push({
        file: fileRel,
        severity: "error",
        message: `Overly long sentence (${words} words; keep under 45 words for clarity): "${s.slice(0, 60)}..."`,
      });
    } else if (words > 36) {
      issues.push({
        file: fileRel,
        severity: "warning",
        message: `Long sentence (${words} words) could be shorter for ages 16-30.`,
      });
    }
  }
}

export function validateContentDirectory(rootDir: string): ValidatedContentSet {
  const issues: ValidationIssue[] = [];
  const tracks: TrackMeta[] = [];
  const modules: Array<ModuleMeta & { trackSlug: string; filePath: string }> = [];
  const lessons: ParsedLessonFile[] = [];
  const glossaryTerms: ValidatedContentSet["glossaryTerms"] = [];

  if (!fs.existsSync(rootDir)) {
    issues.push({ file: rootDir, severity: "error", message: "Content folder does not exist." });
    return { tracks, modules, lessons, glossaryTerms, issues };
  }

  // Optional glossary/terms.json
  const glossaryPath = path.join(rootDir, "glossary", "terms.json");
  if (fs.existsSync(glossaryPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(glossaryPath, "utf8"));
      const gSchema = z.array(
        z.object({
          slug: z.string().min(2),
          term: z.string().min(2),
          plainLabel: z.string().min(2),
          shortExplanation: z.string().min(8),
          exampleText: z.string().min(8),
          category: z.string().min(2),
          relatedLessonSlug: z.string().nullable().optional(),
          sourceTitle: z.string().min(2),
          sourceLicence: z
            .string()
            .refine(
              (v) => (PERMITTED_LICENCES as readonly string[]).includes(v),
              "Invalid glossary licence"
            ),
          sourceUrl: z.string().url(),
        })
      );
      const parsed = gSchema.safeParse(raw);
      if (!parsed.success) {
        issues.push({
          file: "content/glossary/terms.json",
          severity: "error",
          message: parsed.error.issues[0]?.message ?? "Invalid glossary JSON.",
        });
      } else {
        glossaryTerms.push(...parsed.data);
      }
    } catch (e) {
      issues.push({
        file: "content/glossary/terms.json",
        severity: "error",
        message: `Could not parse glossary JSON: ${String(e)}`,
      });
    }
  }

  const seenTrackSlugs = new Set<string>();
  const seenModuleKeys = new Set<string>();
  const seenLessonIds = new Set<string>();

  const entries = fs.readdirSync(rootDir, { withFileTypes: true });
  for (const trackDir of entries) {
    if (!trackDir.isDirectory() || trackDir.name === "glossary") continue;
    const trackPath = path.join(rootDir, trackDir.name);
    const trackYamlPath = path.join(trackPath, "_track.yaml");
    if (!fs.existsSync(trackYamlPath)) {
      issues.push({
        file: path.relative(process.cwd(), trackPath),
        severity: "error",
        message: "Track folder missing _track.yaml",
      });
      continue;
    }

    const rawTrack = loadYaml(fs.readFileSync(trackYamlPath, "utf8"));
    const parsedTrack = trackMetaSchema.safeParse(rawTrack);
    if (!parsedTrack.success) {
      issues.push({
        file: path.relative(process.cwd(), trackYamlPath),
        severity: "error",
        message: `Invalid _track.yaml: ${parsedTrack.error.issues[0]?.message}`,
      });
      continue;
    }

    if (seenTrackSlugs.has(parsedTrack.data.slug)) {
      issues.push({
        file: path.relative(process.cwd(), trackYamlPath),
        severity: "error",
        message: `Duplicate track slug "${parsedTrack.data.slug}"`,
      });
      continue;
    }
    seenTrackSlugs.add(parsedTrack.data.slug);
    tracks.push(parsedTrack.data);

    // Modules inside track
    const modDirs = fs.readdirSync(trackPath, { withFileTypes: true });
    for (const modDir of modDirs) {
      if (!modDir.isDirectory()) continue;
      const modPath = path.join(trackPath, modDir.name);
      const modYamlPath = path.join(modPath, "_module.yaml");
      if (!fs.existsSync(modYamlPath)) {
        issues.push({
          file: path.relative(process.cwd(), modPath),
          severity: "error",
          message: "Module folder missing _module.yaml",
        });
        continue;
      }

      const rawMod = loadYaml(fs.readFileSync(modYamlPath, "utf8"));
      const parsedMod = moduleMetaSchema.safeParse(rawMod);
      if (!parsedMod.success) {
        issues.push({
          file: path.relative(process.cwd(), modYamlPath),
          severity: "error",
          message: `Invalid _module.yaml: ${parsedMod.error.issues[0]?.message}`,
        });
        continue;
      }

      if (parsedMod.data.visibility === "hidden" && !parsedMod.data.unlockRule) {
        issues.push({
          file: path.relative(process.cwd(), modYamlPath),
          severity: "error",
          message: `Hidden module "${parsedMod.data.slug}" must specify an unlockRule.`,
        });
      }

      const modKey = `${parsedTrack.data.slug}::${parsedMod.data.slug}`;
      if (seenModuleKeys.has(modKey)) {
        issues.push({
          file: path.relative(process.cwd(), modYamlPath),
          severity: "error",
          message: `Duplicate module slug "${parsedMod.data.slug}" in track "${parsedTrack.data.slug}".`,
        });
        continue;
      }
      seenModuleKeys.add(modKey);
      modules.push({
        ...parsedMod.data,
        trackSlug: parsedTrack.data.slug,
        filePath: modYamlPath,
      });

      // Lesson markdown files inside module
      const files = fs.readdirSync(modPath, { withFileTypes: true });
      for (const f of files) {
        if (!f.isFile() || !f.name.endsWith(".md")) continue;
        const lessonPath = path.join(modPath, f.name);
        const relPath = path.relative(process.cwd(), lessonPath).replace(/\\/g, "/");
        let parsedMd: matter.GrayMatterFile<string>;
        try {
          parsedMd = matter(fs.readFileSync(lessonPath, "utf8"));
        } catch (err) {
          issues.push({
            file: relPath,
            severity: "error",
            message: `Frontmatter parse error: ${String(err)}`,
          });
          continue;
        }

        const fmRes = lessonFrontmatterSchema.safeParse(parsedMd.data);
        if (!fmRes.success) {
          const first = fmRes.error.issues[0];
          issues.push({
            file: relPath,
            severity: "error",
            message: `Frontmatter "${first?.path.join(".")}" invalid: ${first?.message}`,
          });
          continue;
        }

        const fm = fmRes.data;
        if (fm.track !== parsedTrack.data.slug || fm.module !== parsedMod.data.slug) {
          issues.push({
            file: relPath,
            severity: "error",
            message: `Frontmatter track/module (${fm.track}/${fm.module}) does not match folder (${parsedTrack.data.slug}/${parsedMod.data.slug}).`,
          });
        }

        if (seenLessonIds.has(fm.id)) {
          issues.push({
            file: relPath,
            severity: "error",
            message: `Duplicate lesson id "${fm.id}".`,
          });
          continue;
        }
        seenLessonIds.add(fm.id);

        if (
          (fm.reviewStatus === "reviewed" || fm.reviewStatus === "approved") &&
          (!fm.reviewedBy || !fm.lastReviewed)
        ) {
          issues.push({
            file: relPath,
            severity: "error",
            message: `Lessons marked "${fm.reviewStatus}" must include reviewedBy and lastReviewed.`,
          });
        }

        const { headingsFound, sectionsByName } = extractSections(parsedMd.content);
        const warnings: string[] = [];

        if (!fm.isOutlineOnly) {
          const missing = REQUIRED_SECTIONS.filter((h) => !sectionsByName[h]);
          if (missing.length > 0) {
            issues.push({
              file: relPath,
              severity: "error",
              message: `Missing required lesson sections: ${missing.join(", ")}`,
            });
            continue;
          }

          // Ensure section order matches spec
          const expectedIdx = REQUIRED_SECTIONS.map((s) => headingsFound.indexOf(s));
          for (let k = 1; k < expectedIdx.length; k++) {
            if (expectedIdx[k]! <= expectedIdx[k - 1]!) {
              issues.push({
                file: relPath,
                severity: "error",
                message: `Section order mismatch: expected ${REQUIRED_SECTIONS.join(" -> ")}`,
              });
              break;
            }
          }

          const siblingQuiz = lessonPath.replace(/\.md$/, ".quiz.json");
          const qParsed = parseQuestions(sectionsByName["Quick check"] ?? "", siblingQuiz);
          if (qParsed.error) {
            issues.push({ file: relPath, severity: "error", message: qParsed.error });
            continue;
          }

          const hookLines = (sectionsByName["Hook"] ?? "").split(/\r?\n/).filter(Boolean);
          if (hookLines.length === 0 || hookLines.length > 4) {
            issues.push({
              file: relPath,
              severity: "warning",
              message: "Hook should stay concise (1-2 punchy lines).",
            });
          }

          const combinedProse = [
            fm.title,
            fm.summary,
            sectionsByName["Hook"] ?? "",
            sectionsByName["Plain explanation"] ?? "",
            sectionsByName["Real-life example"] ?? "",
            sectionsByName["Common mistake"] ?? "",
          ].join("\n");

          lintPlainLanguage(relPath, combinedProse, fm.glossaryTerms, issues);

          lessons.push({
            filePath: relPath,
            frontmatter: fm,
            sections: {
              hook: sectionsByName["Hook"] ?? "",
              plainExplanation: sectionsByName["Plain explanation"] ?? "",
              realLifeExample: sectionsByName["Real-life example"] ?? "",
              tryIt: sectionsByName["Try it"] ?? "",
              commonMistake: sectionsByName["Common mistake"] ?? "",
              quickCheckRaw: sectionsByName["Quick check"] ?? "",
              sourcesText: sectionsByName["Sources"] ?? "",
            },
            bodyMarkdown: parsedMd.content.trim(),
            questions: qParsed.questions,
            warnings,
          });
        } else {
          lintPlainLanguage(relPath, `${fm.title}\n${fm.summary}`, fm.glossaryTerms, issues);
          lessons.push({
            filePath: relPath,
            frontmatter: fm,
            sections: {
              hook: sectionsByName["Hook"] ?? fm.summary,
              plainExplanation: sectionsByName["Plain explanation"] ?? "",
              realLifeExample: sectionsByName["Real-life example"] ?? "",
              tryIt: sectionsByName["Try it"] ?? "",
              commonMistake: sectionsByName["Common mistake"] ?? "",
              quickCheckRaw: "",
              sourcesText: sectionsByName["Sources"] ?? "",
            },
            bodyMarkdown: parsedMd.content.trim(),
            questions: [],
            warnings,
          });
        }
      }
    }
  }

  // Prerequisite integrity & cycle detection across all validated lessons
  const prereqGraph = new Map<string, string[]>();
  for (const l of lessons) {
    prereqGraph.set(l.frontmatter.id, l.frontmatter.prerequisites);
    for (const reqId of l.frontmatter.prerequisites) {
      if (!seenLessonIds.has(reqId)) {
        issues.push({
          file: l.filePath,
          severity: "error",
          message: `Broken prerequisite "${reqId}" — lesson ID not found in /content.`,
        });
      }
    }
  }

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function hasCycle(node: string): boolean {
    if (visiting.has(node)) return true;
    if (visited.has(node)) return false;
    visiting.add(node);
    for (const dep of prereqGraph.get(node) ?? []) {
      if (hasCycle(dep)) return true;
    }
    visiting.delete(node);
    visited.add(node);
    return false;
  }

  for (const id of prereqGraph.keys()) {
    if (hasCycle(id)) {
      issues.push({
        file: "content/prerequisites",
        severity: "error",
        message: `Circular prerequisite detected involving lesson "${id}".`,
      });
      break;
    }
  }

  return { tracks, modules, lessons, glossaryTerms, issues };
}
