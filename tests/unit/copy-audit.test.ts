import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(full));
    } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
      results.push(full);
    }
  }
  return results;
}

const BANNED_UI_PATTERNS = [
  /["'`][^"'`\n]*\blorem ipsum\b/i,
  /["'`][^"'`\n]*todo:/i,
  /["'`][^"'`\n]*unlock the power/i,
  /["'`][^"'`\n]*revolutionize/i,
  /["'`][^"'`\n]*cutting-edge/i,
  /["'`][^"'`\n]*empower your/i,
  /["'`][^"'`\n]*session expired\s*\(401\)/i,
  /["'`][^"'`\n]*sync failed/i,
  /["'`][^"'`\n]*invalid input/i,
  /["'`][^"'`\n]*\brate limit/i,
  /["'`][^"'`\n]*\bendpoint\b/i,
  /["'`][^"'`\n]*\bpayload\b/i,
  /["'`][^"'`\n]*stack trace/i,
  /["'`][^"'`\n]*internal server error/i,
  /["'`][^"'`\n]*\bjwt\b/i,
  /[\u{1F300}-\u{1FAFF}]/u,
];

describe("Plain-language, disclaimer, and anti-slop UI audit", () => {
  it("contains zero banned jargon, emojis, lorem ipsum, or placeholder markers across screens and components", () => {
    const appDir = path.resolve(process.cwd(), "src/app");
    const compDir = path.resolve(process.cwd(), "src/components");
    const files = [...collectSourceFiles(appDir), ...collectSourceFiles(compDir)];

    const violations: string[] = [];
    for (const file of files) {
      const lines = fs.readFileSync(file, "utf8").split(/\r?\n/);
      lines.forEach((line, idx) => {
        if (line.trim().startsWith("//") || line.trim().startsWith("*")) return;
        for (const re of BANNED_UI_PATTERNS) {
          if (re.test(line)) {
            violations.push(`${path.relative(process.cwd(), file)}:${idx + 1}: ${line.trim()}`);
          }
        }
      });
    }

    expect(violations).toEqual([]);
  });

  it("includes educational disclaimers on onboarding, trade, portfolio, studio, challenges, tutor, and landing", () => {
    const required = [
      "src/app/page.tsx",
      "src/app/onboarding/page.tsx",
      "src/app/(app)/trade/page.tsx",
      "src/app/(app)/portfolio/page.tsx",
      "src/app/(app)/studio/page.tsx",
      "src/app/(app)/challenges/page.tsx",
      "src/components/tutor/tutor-drawer.tsx",
    ];

    for (const rel of required) {
      const content = fs.readFileSync(path.resolve(process.cwd(), rel), "utf8");
      expect(content).toMatch(/Disclaimer|disclaimer|Educational simulation only/);
    }
  });
});
