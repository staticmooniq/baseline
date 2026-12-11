import { expect, test } from "@playwright/test";

test("complete Phase 1 learner flow: signup, onboarding, lesson, quiz, order fill, portfolio", async ({
  page,
}) => {
  const uniqueEmail = `e2e-${Date.now()}@idkstock.test`;

  // 1. Landing page renders hero and disclaimer
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /Master investing/i })).toBeVisible();
  await expect(
    page.getByText("Educational simulation only. Not investment advice.").first()
  ).toBeVisible();

  // 2. Sign up
  await page.getByRole("link", { name: /Start learning free/i }).click();
  await page.getByLabel("Your name").fill("Riya Sharma");
  await page.getByLabel("Email address").fill(uniqueEmail);
  await page.getByLabel(/Password/i).fill("SafeLearner123!");
  await page.getByRole("button", { name: "Create account" }).click();

  // 3. Onboarding 5-step profile quiz
  await page.waitForURL("**/onboarding");
  await page.getByRole("button", { name: "Continue" }).click(); // Step 1
  await page.getByRole("button", { name: "Continue" }).click(); // Step 2
  await page.getByRole("button", { name: "Continue" }).click(); // Step 3
  await page.getByRole("button", { name: "Continue" }).click(); // Step 4
  await page.getByRole("button", { name: "Finish setup" }).click();

  await page.waitForURL("**/dashboard");
  // Dismiss guided tour that appears on first login once profile loads
  const skipTour = page.getByRole("button", { name: "Skip tour" });
  await skipTour.waitFor({ state: "visible", timeout: 8000 });
  await skipTour.click();

  await expect(page.getByText(/Welcome back, Riya/i)).toBeVisible();

  // 4. Complete a lesson and course quiz
  await page.getByRole("link", { name: "Learn", exact: true }).first().click();
  await page.waitForURL("**/learn");
  await page
    .getByRole("link", { name: /Open course/i })
    .first()
    .click();
  await page.getByRole("link", { name: /What money really does/i }).click();

  await expect(page.getByText("The movie ticket test")).toBeVisible();
  await page.getByRole("button", { name: "Mark complete" }).click();
  await expect(page.getByRole("button", { name: "Completed" })).toBeVisible();

  // Navigate back to course and pass the quiz
  await page
    .getByRole("link", { name: /Foundations/i })
    .first()
    .click();
  await page.getByRole("link", { name: /Take quiz/i }).click();

  // Select the accurate answers on Foundations Final Check
  await page.getByRole("button", { name: /buys noticeably less/i }).click();
  await page.getByRole("button", { name: /past gains stay invested/i }).click();
  await page.getByRole("button", { name: "False", exact: true }).click();
  await page.getByRole("button", { name: /calm savings account/i }).click();
  await page.getByRole("button", { name: "Submit quiz" }).click();
  await expect(page.getByText(/Score: 100%/i)).toBeVisible();

  // 5. Place and fill an order (enable after-hours practice so off-hours fills reliably)
  await page.getByRole("link", { name: "Trade", exact: true }).first().click();
  await page.waitForURL("**/trade");
  await expect(page.getByRole("heading", { name: /Reliance Industries/i })).toBeVisible();
  const afterHoursBtn = page.getByRole("button", { name: /Practice after-hours/i });
  if (await afterHoursBtn.isVisible().catch(() => false)) {
    await afterHoursBtn.click();
    await expect(page.getByText("After-hours practice")).toBeVisible();
  }

  await page.getByLabel("How many shares / units?").fill("2");
  await page.getByRole("button", { name: "Place virtual buy" }).click();
  await expect(page.getByRole("status").getByText(/Bought 2 RELIANCE\.NS/i)).toBeVisible();

  // 6. View updated portfolio
  await page.getByRole("link", { name: "Portfolio", exact: true }).first().click();
  await page.waitForURL("**/portfolio");
  await expect(page.getByRole("cell", { name: /RELIANCE\.NS/i })).toBeVisible();
  await expect(page.getByText("Spread across asset types")).toBeVisible();
});
