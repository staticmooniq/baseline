import path from "node:path";
import { PrismaClient } from "@prisma/client";
import { runContentImportCli } from "@/lib/content/importer";

const prisma = new PrismaClient();

async function main() {
  const contentDir = path.resolve(process.cwd(), "content");
  const res = await runContentImportCli(prisma, contentDir);

  if (!res.ok) {
    console.error("Content import aborted because validation failed:\n");
    for (const err of res.errors) {
      console.error(`  [FAIL] ${err.file}: ${err.message}`);
    }
    process.exit(1);
  }

  console.log("=== Baseline Content Import Summary ===");
  console.log(`Tracks upserted      : ${res.summary.tracksUpserted}`);
  console.log(`Modules upserted     : ${res.summary.modulesUpserted}`);
  console.log(`Unlock rules         : ${res.summary.unlockRulesUpserted}`);
  console.log(`Lessons created      : ${res.summary.lessonsCreated}`);
  console.log(`Lessons updated      : ${res.summary.lessonsUpdated}`);
  console.log(`Sources linked       : ${res.summary.sourcesUpserted}`);
  console.log(`Glossary terms synced: ${res.summary.glossaryUpserted}`);
  console.log("\nCounts by Track & Status:");
  for (const row of res.summary.countsByTrackAndStatus) {
    console.log(`  - ${row.track} [${row.status}]: ${row.count}`);
  }
}

main()
  .catch((err) => {
    console.error("Import failed unexpectedly:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
