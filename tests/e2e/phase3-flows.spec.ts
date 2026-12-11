import { expect, test } from "@playwright/test";

test("Phase 3 flows: unlock gates, scenarios, community leaderboard & discussions, and admin inbox", async ({
  page,
}) => {
  // 1. Sign in as learner
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("learner@idkstock.demo");
  await page.getByLabel("Password").fill("LearnSafe123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");

  const skipTour = page.getByRole("button", { name: "Skip tour" });
  if (
    await skipTour
      .waitFor({ state: "visible", timeout: 3000 })
      .then(() => true)
      .catch(() => false)
  ) {
    await skipTour.click();
  }

  // 2. Non-admin learner cannot access /admin (redirected back to /dashboard)
  await page.goto("/admin");
  await page.waitForURL("**/dashboard");

  // 3. Submit a Portfolio Studio request + Notify me so Admin Inbox & analytics are populated
  await page.goto("/studio");
  await page.getByRole("button", { name: "Build it for me" }).click();
  await page.getByRole("button", { name: "Review request" }).click();
  await page.getByRole("button", { name: "Pay and request" }).click();
  await expect(
    page.getByText(
      "Payments are under development. We're working on it and this will be live soon."
    )
  ).toBeVisible();
  const notifyBox = page.getByLabel("Notify me when it's live");
  if (!(await notifyBox.isChecked())) {
    await notifyBox.check();
  }
  await page.getByRole("button", { name: "Got it" }).click();

  // 4. Trade unlock gates: Shorting, 2x Leverage, and Options-style tracker
  await page.goto("/trade");
  await page.getByRole("button", { name: /Short\s*Bet on drop/i }).click();
  await expect(
    page.getByText("Pass the Strategy and Risk final quiz (70%+) to unlock shorting.")
  ).toBeVisible();

  await page.getByRole("button", { name: /2x · Practice margin/i }).click();
  await expect(
    page.getByText("Pass the Portfolio Management final quiz (70%+) to unlock 2x leverage.")
  ).toBeVisible();

  await page.getByPlaceholder("Search ticker or name...").fill("NIFTY-OPT-SIM");
  await page.getByRole("button", { name: /^NIFTY-OPT-SIM/i }).click();
  await expect(page.getByText(/Quiz unlock required/i)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Complete required quiz to unlock" })
  ).toBeDisabled();

  // 5. Challenges & Historical Scenarios
  await page.goto("/challenges");
  await expect(
    page.getByRole("heading", { name: "Challenges & Historical Scenarios" })
  ).toBeVisible();
  await page
    .getByRole("button", { name: /Start replay|Restart replay/i })
    .first()
    .click();
  await expect(page.getByText(/Checkpoint 1 \//i).first()).toBeVisible();
  await page
    .getByRole("button", { name: /^Buy (5|10)$/ })
    .first()
    .click();
  await page.getByRole("button", { name: "Next period" }).first().click();
  await expect(page.getByText(/Checkpoint 2 \//i).first()).toBeVisible();

  await page.getByRole("button", { name: "Weekly challenge" }).click();
  await expect(page.getByText(/Calm Growth Weekly Challenge/i)).toBeVisible();

  // 6. Community Leaderboard, Follow Toggle & Lesson Discussion + Report
  await page.goto("/community");
  await expect(page.getByRole("heading", { name: "Community & Leaderboards" })).toBeVisible();
  await expect(page.getByText(/Ananya Verma/i).first()).toBeVisible();

  await page.getByRole("button", { name: "Public learners" }).click();
  const followBtn = page.getByRole("button", { name: /^(Follow|Following)$/ }).first();
  const initialFollowText = (await followBtn.textContent())?.trim();
  await followBtn.click();
  await expect(followBtn).not.toHaveText(initialFollowText ?? "");

  await page.goto("/learn");
  await page
    .getByRole("link", { name: /Open course/i })
    .first()
    .click();
  await page.getByRole("link", { name: /What money really does/i }).click();
  await expect(page.getByRole("heading", { name: "Lesson discussion" })).toBeVisible();
  const topicTitle = `Question ${Date.now()}`;
  await page.getByLabel("Discussion topic title").fill(topicTitle);
  await page.getByLabel("Discussion message").fill("Does compounding apply monthly or yearly?");
  await page.getByRole("button", { name: "Post question" }).click();
  await expect(page.getByText(topicTitle)).toBeVisible();
  await page.getByRole("button", { name: `Report thread ${topicTitle}` }).click();
  await expect(page.getByText(/moderation team will review this/i)).toBeVisible();

  // 7. Profile & Achievements
  await page.goto("/profile");
  await expect(page.getByText("Achievements & Certificates")).toBeVisible();

  // 8. Sign out and sign in as Admin -> verify Admin Panel Inbox, Status, Analytics, Moderation
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/");

  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("admin@idkstock.demo");
  await page.getByLabel("Password").fill("AdminIdkStock123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");

  await page.getByRole("link", { name: "Admin panel" }).click();
  await page.waitForURL("**/admin");
  await expect(page.getByRole("heading", { name: "Operations & Curriculum" })).toBeVisible();
  await expect(page.getByText("Notify me", { exact: true })).toBeVisible();
  await expect(page.getByText("Portfolio Request Inbox")).toBeVisible();

  const noteInput = page.getByPlaceholder("Internal team notes...").first();
  await noteInput.fill("Reviewed beginner allocation request");
  await page.getByRole("button", { name: "Save note" }).first().click();

  await page.getByRole("button", { name: "IN PROGRESS", exact: true }).first().click();
  await page.getByRole("button", { name: "Moderation" }).click();
  await expect(page.getByText(topicTitle).first()).toBeVisible();
});
