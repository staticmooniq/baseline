import path from "node:path";
import { validateContentDirectory } from "@/lib/content/validator";

function main() {
  const contentDir = path.resolve(process.cwd(), "content");
  const result = validateContentDirectory(contentDir);

  const errors = result.issues.filter((i) => i.severity === "error");
  const warnings = result.issues.filter((i) => i.severity === "warning");

  console.log("=== Baseline Content Validation Report ===");
  console.log(`Tracks scanned   : ${result.tracks.length}`);
  console.log(`Modules scanned  : ${result.modules.length}`);
  console.log(`Lessons scanned  : ${result.lessons.length}`);
  console.log(`Glossary terms   : ${result.glossaryTerms.length}`);
  console.log(`Warnings         : ${warnings.length}`);
  console.log(`Errors           : ${errors.length}`);

  if (warnings.length > 0) {
    console.log("\n--- Warnings (non-blocking suggestions) ---");
    for (const w of warnings.slice(0, 30)) {
      console.log(`  [WARN] ${w.file}: ${w.message}`);
    }
    if (warnings.length > 30) {
      console.log(`  ... and ${warnings.length - 30} more warnings.`);
    }
  }

  if (errors.length > 0) {
    console.error("\n--- Validation Errors ---");
    for (const e of errors) {
      console.error(`  [FAIL] ${e.file}: ${e.message}`);
    }
    process.exit(1);
  }

  console.log("\nContent validation passed with zero errors.");
}

main();
