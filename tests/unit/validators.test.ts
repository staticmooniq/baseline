import { describe, expect, it } from "vitest";
import {
  loginSchema,
  onboardingQuizSchema,
  placeOrderSchema,
  signupSchema,
  tutorChatSchema,
} from "@/lib/validators/schemas";

describe("API input validators", () => {
  it("validates signup and login inputs with friendly error messages", () => {
    const badSignup = signupSchema.safeParse({ name: "A", email: "bad", password: "123" });
    expect(badSignup.success).toBe(false);

    const goodLogin = loginSchema.safeParse({
      email: "Learner@idkStock.Demo",
      password: "Password123",
    });
    expect(goodLogin.success).toBe(true);
    if (goodLogin.success) {
      expect(goodLogin.data.email).toBe("learner@idkstock.demo");
    }
  });

  it("validates onboarding quiz and trading orders", () => {
    const goodQuiz = onboardingQuizSchema.safeParse({
      experienceLevel: "never_invested",
      goals: ["learn_basics"],
      riskComfort: "balanced",
      weeklyTimeMinutes: 45,
      preferredCurrency: "INR",
    });
    expect(goodQuiz.success).toBe(true);

    const badOrder = placeOrderSchema.safeParse({
      portfolioId: "p1",
      symbol: "RELIANCE.NS",
      side: "BUY",
      orderType: "MARKET",
      quantity: 0,
      idempotencyKey: "12345678",
    });
    expect(badOrder.success).toBe(false);

    const badTutor = tutorChatSchema.safeParse({ message: "   " });
    expect(badTutor.success).toBe(false);
  });
});
