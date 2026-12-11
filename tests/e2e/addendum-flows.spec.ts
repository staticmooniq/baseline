import { expect, test } from "@playwright/test";

test("Addendum end-to-end: About/Credits/Corrections, Draft visibility gate, Admin review & CMS publish, Mistake reporting, and Hidden unlock", async ({
  page,
}) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (err) => pageErrors.push(err.message));

  const stamp = Date.now();
  const learnerEmail = `e2e.addendum.${stamp}@baseline.demo`;
  const customSlug = `e2e-db-lesson-${stamp}`;
  const customTitle = `Live Database Check ${stamp}`;

  // 1. Public About, Credits, and Corrections pages work cleanly while signed out
  await page.goto("/about");
  await expect(
    page.getByRole("heading", { name: "Built by a student, for beginners." })
  ).toBeVisible();
  await expect(page.getByText(/Loyola College of Social Sciences/).first()).toBeVisible();
  await expect(page.getByText("Draft note — awaiting creator review")).toBeVisible();

  await page.getByPlaceholder("Aarav, Priya, or Sam").fill("Rohan E2E");
  await page
    .getByPlaceholder(/Write your feedback/i)
    .fill("Clean explanations without heavy jargon.");
  await page.getByRole("button", { name: "Send message" }).click();
  await expect(page.getByText(/Your message has been saved cleanly inside the app/i)).toBeVisible();

  await page.goto("/credits");
  await expect(page.getByRole("heading", { name: "Sources and open licences" })).toBeVisible();
  await expect(page.getByText("CC BY 4.0").first()).toBeVisible();

  await page.goto("/corrections");
  await expect(page.getByRole("heading", { name: "Public corrections log" })).toBeVisible();

  // 2. Admin creates an unapproved DRAFT lesson via CMS + verifies Admin About editor & feedback inbox
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("admin@baseline.demo");
  await page.getByLabel("Password").fill("AdminBaseline123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/admin");

  await page.getByRole("button", { name: "Review & CMS" }).click();
  await expect(page.getByText("Library counts by track and status")).toBeVisible();

  await page.getByPlaceholder("e.g. emergency-cushion-check").fill(customSlug);
  await page.getByPlaceholder("Plain-English lesson title").fill(customTitle);
  await page
    .getByPlaceholder("What the learner takes away in one sentence")
    .fill("A quick live-created lesson verified end to end.");

  // Leave "Publish and mark Approved immediately" unchecked -> creates DRAFT lesson
  const approveCheckbox = page.getByLabel("Publish and mark Approved immediately");
  if (await approveCheckbox.isChecked()) {
    await approveCheckbox.uncheck();
  }
  await page.getByRole("button", { name: "Create database lesson" }).click();
  await expect(
    page.getByText(new RegExp(`Created lesson "${customTitle}" \\(DRAFT\\)`))
  ).toBeVisible();

  // 3. Learner cannot view unapproved DRAFT lesson OR search it, and hidden module starts locked
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");

  await page.goto("/auth/signup");
  await page.getByLabel("Your name").fill("Anya Addendum");
  await page.getByLabel("Email address").fill(learnerEmail);
  await page.getByLabel(/Password/i).fill("TestLearn123!");
  await page.getByRole("button", { name: "Create account" }).click();
  await page.waitForURL("**/onboarding");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Finish setup" }).click();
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

  // Verify draft lesson is hidden from learners via API and full-text search
  const draftLessonRes = await page.request.get(`/api/lessons/${customSlug}`);
  expect(draftLessonRes.status()).toBe(404);
  const searchDraftRes = await page.request.get(`/api/search?q=${encodeURIComponent(customSlug)}`);
  const searchDraftJson = await searchDraftRes.json();
  expect(searchDraftJson.lessons).toHaveLength(0);

  // Hidden module in Markets 101 starts locked before first trade
  await page.goto("/learn/tracks/markets-101");
  await expect(
    page.getByTestId("locked-module-markets-101--inside-exchange-order-book")
  ).toBeVisible();

  // Place first simulated trade -> triggers FIRST_TRADE hidden module unlock!
  await page.goto("/trade?symbol=RELIANCE.NS");
  const afterHoursBtn = page.getByRole("button", { name: /Practice after-hours/i });
  if (await afterHoursBtn.isVisible().catch(() => false)) {
    await afterHoursBtn.click();
    await expect(page.getByText("After-hours practice")).toBeVisible();
  }
  await page.getByLabel("How many shares / units?").fill("1");
  await page.getByRole("button", { name: "Place virtual buy" }).click();
  await expect(page.getByRole("status").getByText(/Bought 1 RELIANCE\.NS/i)).toBeVisible();

  await page.goto("/learn/tracks/markets-101");
  await expect(page.getByText("Hidden module unlocked", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Inside an Exchange Order Book" })).toBeVisible();

  // Sign back in as Admin, edit & approve the custom lesson cleanly
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("admin@baseline.demo");
  await page.getByLabel("Password").fill("AdminBaseline123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/admin");

  await page.getByRole("button", { name: "Review & CMS" }).click();
  await expect(page.getByText(customTitle)).toBeVisible();

  const lessonRow = page
    .locator(".rounded-2xl")
    .filter({ hasText: customTitle })
    .filter({ hasText: "Edit & history" })
    .first();
  await lessonRow.getByRole("button", { name: /Edit & history/i }).click();
  await page.getByPlaceholder("What did you update?").fill("Polished E2E example");
  await page.getByRole("button", { name: "Save new revision" }).click();
  await expect(page.getByText(/Saved new version v2/)).toBeVisible();

  await lessonRow.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText(/Lesson updated \(approve\)/)).toBeVisible();

  // Switch back to learner and open the newly approved lesson immediately without redeploy!
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill(learnerEmail);
  await page.getByLabel("Password").fill("TestLearn123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");

  await page.goto("/learn");
  await expect(page.getByRole("heading", { name: "Learning tracks" })).toBeVisible();
  await page.getByLabel("Search lessons and glossary").fill(customTitle);
  await expect(page.getByRole("link", { name: new RegExp(customTitle) })).toBeVisible();

  await page.goto(`/learn/lessons/${customSlug}`);
  await expect(page.getByRole("heading", { name: customTitle })).toBeVisible();
  await expect(page.getByText("CC BY 4.0").first()).toBeVisible();

  // Report a mistake from the lesson page
  await page.getByRole("button", { name: "Too easy" }).click();
  await expect(page.getByText(/Got it — we'll tune future lesson suggestions/)).toBeVisible();

  await page.getByRole("button", { name: "Report a mistake" }).click();
  await page
    .getByPlaceholder(/Tell us what looks wrong/)
    .fill(`Typo spotted in check ${stamp} — needs clarity.`);
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText(/log any correction publicly/)).toBeVisible();

  // Admin resolves the mistake report and verifies it publishes on /corrections
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("admin@baseline.demo");
  await page.getByLabel("Password").fill("AdminBaseline123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");
  await page.goto("/admin");

  await page.getByRole("button", { name: "About & reports" }).click();
  await expect(page.getByText("Rohan E2E").first()).toBeVisible();

  const reportBlock = page
    .locator(".rounded-xl")
    .filter({ hasText: `Typo spotted in check ${stamp}` })
    .first();
  await reportBlock
    .getByPlaceholder(/Public correction note/i)
    .fill(`Clarified phrasing in E2E lesson (${stamp}).`);
  await reportBlock.getByRole("button", { name: /Resolve & publish correction/i }).click();
  await expect(
    page.getByText(`Published correction: Clarified phrasing in E2E lesson (${stamp}).`)
  ).toBeVisible();

  await page.goto("/corrections");
  await expect(page.getByText(`Clarified phrasing in E2E lesson (${stamp}).`)).toBeVisible();
  expect(pageErrors).toEqual([]);
});
