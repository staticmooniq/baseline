import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  calcBudgetBalance,
  calcCompoundingFutureValue,
  calcInflationPurchasingPower,
  calcLoanEmiBreakdown,
} from "@/lib/analytics/finance-math";
import { validateContentDirectory } from "@/lib/content/validator";
import { evaluateRuleCondition, type LearnerActivitySnapshot } from "@/lib/learn/unlock-engine";

const tempDirs: string[] = [];

function makeTempContentFixture(files: Record<string, string>) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "baseline-content-test-"));
  tempDirs.push(dir);
  for (const [rel, content] of Object.entries(files)) {
    const full = path.join(dir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
  }
  return dir;
}

afterEach(() => {
  while (tempDirs.length > 0) {
    const d = tempDirs.pop()!;
    fs.rmSync(d, { recursive: true, force: true });
  }
});

describe("Shared finance math helpers (tested formulas for lessons & widgets)", () => {
  it("computes inflation purchasing power erosion accurately", () => {
    expect(calcInflationPurchasingPower(100000, 6, 10)).toBe(55839);
    expect(calcInflationPurchasingPower(0, 6, 10)).toBe(0);
    expect(calcInflationPurchasingPower(50000, 0, 5)).toBe(50000);
  });

  it("computes compounding future value with monthly SIP additions", () => {
    const res = calcCompoundingFutureValue(100000, 5000, 12, 10);
    expect(res.totalPutIn).toBe(700000);
    expect(res.compoundedTotal).toBeGreaterThan(1400000);
    expect(res.growthEarned).toBe(res.compoundedTotal - res.totalPutIn);

    const zeroMonths = calcCompoundingFutureValue(10000, 500, 10, 0);
    expect(zeroMonths.compoundedTotal).toBe(10000);
    expect(zeroMonths.growthEarned).toBe(0);
  });

  it("computes reducing-balance loan EMI and zero-interest edge case", () => {
    const loan = calcLoanEmiBreakdown(500000, 10, 5);
    expect(loan.monthlyEmi).toBe(10624);
    expect(loan.totalPayable).toBeGreaterThan(630000);
    expect(loan.totalInterest).toBe(loan.totalPayable - 500000);

    const zeroRate = calcLoanEmiBreakdown(120000, 0, 1);
    expect(zeroRate.monthlyEmi).toBe(10000);
    expect(zeroRate.totalInterest).toBe(0);
  });

  it("evaluates monthly budget health status accurately", () => {
    expect(calcBudgetBalance(50000, 25000, 15000, 10000).healthStatus).toBe("balanced");
    expect(calcBudgetBalance(50000, 35000, 15000, 5000).healthStatus).toBe("over");
    expect(calcBudgetBalance(50000, 25000, 15000, 2500).healthStatus).toBe("low-savings");
  });
});

describe("Data-driven hidden module unlock engine (all 13 rule patterns)", () => {
  const starterSnapshot: LearnerActivitySnapshot = {
    xp: 0,
    currentStreak: 0,
    lessonsCompletedCount: 0,
    completedTrackSlugs: new Set(),
    maxQuizScorePercent: 0,
    tradesCount: 0,
    blueprintsCount: 0,
    scenariosStartedCount: 0,
    journalCount: 0,
  };

  const veteranSnapshot: LearnerActivitySnapshot = {
    xp: 600,
    currentStreak: 5,
    lessonsCompletedCount: 12,
    completedTrackSlugs: new Set(["money-basics"]),
    maxQuizScorePercent: 90,
    tradesCount: 4,
    blueprintsCount: 1,
    scenariosStartedCount: 1,
    journalCount: 3,
  };

  const hiddenModuleRules = [
    {
      name: "History of Money (4 lessons + 100 XP)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "LESSONS_COMPLETED", count: 4 },
          { type: "MIN_XP", xp: 100 },
        ],
      },
    },
    {
      name: "Inside Banking Traps (150 XP + 2d streak)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "MIN_XP", xp: 150 },
          { type: "MIN_STREAK", days: 2 },
        ],
      },
    },
    {
      name: "Inside Exchange Order Book (first trade)",
      rule: { type: "FIRST_TRADE" },
    },
    {
      name: "Spotting Fragile Cash Flows (6 lessons + 200 XP)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "LESSONS_COMPLETED", count: 6 },
          { type: "MIN_XP", xp: 200 },
        ],
      },
    },
    {
      name: "Chart Pattern Survival Lab (250 XP + 80% quiz)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "MIN_XP", xp: 250 },
          { type: "QUIZ_HIGH_SCORE", minScore: 80 },
        ],
      },
    },
    {
      name: "Inside a Trader's Mind (blueprint OR 2 trades)",
      rule: {
        type: "ANY",
        conditions: [{ type: "PORTFOLIO_BLUEPRINT" }, { type: "TRADES_COUNT", count: 2 }],
      },
    },
    {
      name: "Build a Portfolio Like a Pro (blueprint)",
      rule: { type: "PORTFOLIO_BLUEPRINT" },
    },
    {
      name: "Overtrading Cost Lab (3 trades)",
      rule: { type: "TRADES_COUNT", count: 3 },
    },
    {
      name: "Inside a 2-Second UPI Hop (300 XP)",
      rule: { type: "MIN_XP", xp: 300 },
    },
    {
      name: "Decoding Central Bank Rate Days (scenario completed)",
      rule: { type: "SCENARIO_COMPLETED" },
    },
    {
      name: "Advanced Scam Hunting (8 lessons + 3d streak)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "LESSONS_COMPLETED", count: 8 },
          { type: "MIN_STREAK", days: 3 },
        ],
      },
    },
    {
      name: "Legendary Market Crashes (10 lessons + 400 XP)",
      rule: {
        type: "ALL",
        conditions: [
          { type: "LESSONS_COMPLETED", count: 10 },
          { type: "MIN_XP", xp: 400 },
        ],
      },
    },
    {
      name: "Complete Personal Finance Checklist (500 XP + blueprint)",
      rule: {
        type: "ALL",
        conditions: [{ type: "MIN_XP", xp: 500 }, { type: "PORTFOLIO_BLUEPRINT" }],
      },
    },
  ];

  it("keeps all 13 hidden modules locked initially and unlocks each when conditions are met", () => {
    expect(hiddenModuleRules.length).toBeGreaterThanOrEqual(12);
    for (const item of hiddenModuleRules) {
      expect(evaluateRuleCondition(item.rule, starterSnapshot), `${item.name} starts locked`).toBe(
        false
      );
      expect(evaluateRuleCondition(item.rule, veteranSnapshot), `${item.name} unlocks`).toBe(true);
    }
    expect(
      evaluateRuleCondition({ type: "TRACK_COMPLETED", trackSlug: "money-basics" }, veteranSnapshot)
    ).toBe(true);
    expect(evaluateRuleCondition({ type: "JOURNAL_COUNT", count: 2 }, veteranSnapshot)).toBe(true);
  });
});

describe("Content validator & plain-language lint pipeline", () => {
  it("validates the full production /content directory with 0 errors and >= 12 hidden modules", () => {
    const root = path.resolve(process.cwd(), "content");
    const result = validateContentDirectory(root);
    const errors = result.issues.filter((i) => i.severity === "error");
    expect(errors).toEqual([]);
    expect(result.tracks.length).toBe(12);
    expect(result.modules.filter((m) => m.visibility === "hidden").length).toBeGreaterThanOrEqual(
      12
    );
    expect(result.lessons.length).toBeGreaterThanOrEqual(300);
    expect(result.glossaryTerms.length).toBeGreaterThanOrEqual(30);
  });

  it("blocks missing sources, unpermitted licences, broken prerequisites, and banned copy", () => {
    const validTrack = `slug: demo-track\ntitle: Demo Track\nsubtitle: Sub\ndescription: A beginner track.\norder: 1\ndifficulty: starter\nregion: india\nisOptional: false\n`;
    const validMod = `slug: demo-mod\ntitle: Demo Module\ndescription: Module summary.\norder: 1\nvisibility: public\n`;
    const badLicenceLesson = `---
id: bad-lesson-one
track: demo-track
module: demo-mod
order: 1
title: Bad Licence Lesson
summary: Summary text for checking validator licence rules.
estimatedMinutes: 3
difficulty: starter
lessonType: concept
prerequisites: []
tags: [budget]
glossaryTerms: []
visibility: public
reviewStatus: draft
region: india
sources:
  - title: Blog Post
    publisher: Random Site
    url: https://example.com
    licence: Proprietary Copyrighted
    retrievedOn: '2026-12-11'
---

## Hook
Short valid hook.
`;

    const badProsePrereqLesson = `---
id: bad-lesson-two
track: demo-track
module: demo-mod
order: 2
title: Bad Prose And Prereq Lesson
summary: Summary text checking banned prose and missing prerequisite IDs.
estimatedMinutes: 3
difficulty: starter
lessonType: concept
prerequisites:
  - missing-prereq-id
tags: [budget]
glossaryTerms: []
visibility: public
reviewStatus: draft
region: india
sources:
  - title: OpenStax Principles of Finance
    publisher: OpenStax
    url: https://openstax.org/books/principles-of-finance/pages/1-introduction
    licence: CC BY 4.0
    retrievedOn: '2026-12-11'
---

## Hook
Unlock the power of wealth!

## Plain explanation
Short plain text.

## Real-life example
Simple everyday example.

## Try it
Practise once.

## Common mistake
Do not guess.

## Quick check
\`\`\`yaml
- prompt: Example question one for quick check?
  type: multiple_choice
  options: [Option A, Option B]
  correctAnswerIndex: 0
  explanation: Option A is right because it matches the definition.
- prompt: Example question two for quick check?
  type: true_false
  options: ["True", "False"]
  correctAnswerIndex: 1
  explanation: Second item ensures minimum two questions are validated.
\`\`\`

## Sources
OpenStax Principles of Finance (CC BY 4.0).
`;

    const tmpRoot = makeTempContentFixture({
      "demo-track/_track.yaml": validTrack,
      "demo-track/demo-mod/_module.yaml": validMod,
      "demo-track/demo-mod/01-bad-licence.md": badLicenceLesson,
      "demo-track/demo-mod/02-bad-prose.md": badProsePrereqLesson,
    });

    const out = validateContentDirectory(tmpRoot);
    const errText = out.issues
      .filter((i) => i.severity === "error")
      .map((i) => i.message)
      .join(" | ");

    expect(errText).toContain("Unknown or unpermitted licence");
    expect(errText).toContain("Banned prose");
    expect(errText).toContain('Broken prerequisite "missing-prereq-id"');
  });
});
