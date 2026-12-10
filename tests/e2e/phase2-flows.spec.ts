import { expect, test } from "@playwright/test";

test("Phase 2 flow: blueprint creation, gap comparison, Build-it-for-me payment stub, and portfolio tools", async ({
  page,
}) => {
  // 1. Sign in as seeded learner
  await page.goto("/auth/login");
  await page.getByLabel("Email address").fill("learner@baseline.demo");
  await page.getByLabel("Password").fill("LearnSafe123!");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL("**/dashboard");

  const skipTour = page.getByRole("button", { name: "Skip tour" });
  if (
    await skipTour
      .waitFor({ state: "visible", timeout: 4000 })
      .then(() => true)
      .catch(() => false)
  ) {
    await skipTour.click();
  }

  // 2. Portfolio Studio: walk through My ideal portfolio builder and save blueprint
  await page.getByRole("link", { name: "Studio", exact: true }).first().click();
  await page.waitForURL("**/studio");
  await expect(
    page.getByText("Educational simulation only. Not investment advice.").first()
  ).toBeVisible();

  for (let i = 0; i < 6; i++) {
    await page.getByRole("button", { name: "Next", exact: true }).click();
  }
  await page.getByRole("button", { name: "Save ideal blueprint" }).click();

  // Transitions cleanly to "How mine really looks" comparison
  await expect(page.getByText("Blueprint vs actual mix")).toBeVisible();
  await expect(page.getByText("Plain-language gap summary")).toBeVisible();

  // 3. Switch to "Build it for me" request flow and verify Payment Stub modal
  await page.getByRole("button", { name: "Build it for me" }).click();
  await expect(
    page.getByRole("heading", { name: "Skip the guesswork. We'll build it for you." })
  ).toBeVisible();
  await expect(
    page.getByText("Tell us what you want. Our team designs a portfolio around you.")
  ).toBeVisible();

  await page.getByRole("button", { name: "Review request" }).click();
  await expect(page.getByText("Price shown at launch", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Pay and request" }).click();

  // Verify exact payment stub copy and Notify me toggle
  await expect(
    page.getByText(
      "Payments are under development. We're working on it and this will be live soon."
    )
  ).toBeVisible();
  await page.getByLabel("Notify me when it's live").check();
  await expect(page.getByText(/post an alert inside your account/i)).toBeVisible();
  await page.getByRole("button", { name: "Got it" }).click();

  await expect(page.getByText("Waiting for payment").first()).toBeVisible();

  // 4. Portfolio Health Checks & Tools + Trade Indicators / Journal
  await page.getByRole("link", { name: "Portfolio", exact: true }).first().click();
  await page.waitForURL("**/portfolio");
  await expect(page.getByText("Portfolio health checks")).toBeVisible();
  await expect(page.getByText("Planning & balance tools")).toBeVisible();

  // Check SIP simulator tab
  await page.getByRole("button", { name: /Monthly investing/i }).click();
  await expect(page.getByText(/Estimated yearly growth/i)).toBeVisible();

  // Check Trade indicators + Safety exit + Journal entry
  await page.getByRole("link", { name: "Trade", exact: true }).first().click();
  await page.waitForURL("**/trade");
  await page.getByRole("button", { name: "Smooth average price" }).click();
  await page.getByRole("button", { name: /Safety exit/i }).click();
  await expect(page.getByLabel(/Safety exit price/i)).toBeVisible();
});
