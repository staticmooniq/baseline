import { expect, test } from "@playwright/test";

test("Phase 4 polish: scroll-driven landing visuals, reading progress, PWA manifest, and reduced-motion parity", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  // 1. PWA manifest & service worker shell are reachable
  const manifestRes = await page.request.get("/manifest.webmanifest");
  expect(manifestRes.status()).toBe(200);
  const manifestJson = await manifestRes.json();
  expect(manifestJson.name).toContain("Baseline");

  // 2. Landing page scroll progress bar + interactive scroll-scrubbed compounding curve
  await page.goto("/");
  await expect(page.getByRole("progressbar", { name: /scroll progress/i })).toBeAttached();
  await expect(
    page.getByRole("heading", { name: /Time beats timing every single time/i })
  ).toBeVisible();

  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.65));
  await page.waitForTimeout(350);
  // As user scrolls through the compounding section, year counter advances beyond Year 0
  await expect(page.getByText(/Year (?:[2-9]|1[0-9]|20) \/ 20/)).toBeVisible();

  // 3. Reduced motion emulation keeps hero & compounding visual readable at Year 20
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.getByText("Year 20 / 20")).toBeVisible();

  // Reset motion preference and sign in as learner to check sticky lesson scroll meter
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("learner@baseline.demo");
  await page.getByLabel("Password").fill("LearnSafe123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");

  const skipTour = page.getByRole("button", { name: "Skip tour" });
  if (
    await skipTour
      .waitFor({ state: "visible", timeout: 2500 })
      .then(() => true)
      .catch(() => false)
  ) {
    await skipTour.click();
  }

  await page.goto("/learn/lessons/what-money-really-does");
  await expect(page.getByText("In this lesson")).toBeVisible();
  await expect(page.getByText(/\d+% read/)).toBeVisible();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);
  await expect(page.getByText(/(?:8\d|9\d|100)% read/)).toBeVisible();
  expect(pageErrors).toEqual([]);
});
