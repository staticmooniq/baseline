import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().trim().min(2, "Please enter your name (at least 2 letters).").max(80),
  email: z.string().trim().email("Please enter a valid email address.").toLowerCase(),
  password: z.string().min(8, "Use at least 8 characters for your password.").max(128),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter your email address.").toLowerCase(),
  password: z.string().min(1, "Please enter your password."),
});

export const onboardingQuizSchema = z.object({
  experienceLevel: z.enum(["never_invested", "read_a_little", "tried_demo", "some_experience"]),
  goals: z.array(z.string()).min(1, "Pick at least one goal so we can tailor your path."),
  riskComfort: z.enum(["calm_steady", "balanced", "growth_focused"]),
  weeklyTimeMinutes: z.number().int().min(15).max(600),
  preferredCurrency: z.enum(["INR", "USD"]),
  startingAmountDisplay: z.number().positive().optional(),
});

export const settingsUpdateSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  theme: z.enum(["dark", "light"]).optional(),
  afterHoursPractice: z.boolean().optional(),
  isPublicProfile: z.boolean().optional(),
  bio: z.string().max(280).optional(),
});

export const placeOrderSchema = z.object({
  portfolioId: z.string().min(1),
  symbol: z.string().trim().min(1).max(20),
  side: z.enum(["BUY", "SELL", "SHORT", "COVER"]),
  orderType: z.enum(["MARKET", "LIMIT", "STOP_LOSS", "TAKE_PROFIT"]),
  quantity: z.union([z.number(), z.string()]).refine((val) => {
    const num = Number(val);
    return Number.isFinite(num) && num > 0 && num <= 1_000_000;
  }, "Enter a valid quantity greater than zero."),
  leverage: z
    .union([z.literal(1), z.literal(2)])
    .optional()
    .default(1),
  limitPriceDisplay: z.union([z.number(), z.string()]).optional(),
  stopPriceDisplay: z.union([z.number(), z.string()]).optional(),
  takeProfitPriceDisplay: z.union([z.number(), z.string()]).optional(),
  idempotencyKey: z.string().min(8).max(128),
  note: z.string().max(300).optional(),
  confidenceLevel: z.number().int().min(1).max(5).optional(),
});

export const tutorChatSchema = z.object({
  message: z.string().trim().min(1, "Ask a question first.").max(500),
  context: z
    .object({
      lessonSlug: z.string().optional(),
      symbol: z.string().optional(),
      portfolioId: z.string().optional(),
      blueprintId: z.string().optional(),
      mode: z.enum(["qna", "quiz", "review"]).optional(),
    })
    .optional(),
});

export const createPortfolioSchema = z.object({
  name: z.string().trim().min(2, "Give your portfolio a short name.").max(60),
  styleLabel: z.string().trim().min(2).max(40).default("Balanced"),
  currency: z.enum(["INR", "USD"]).default("INR"),
  startingCashDisplay: z.number().min(1000).max(100_000_000).optional(),
});

export const blueprintSchema = z.object({
  name: z.string().trim().min(2, "Name your ideal portfolio blueprint.").max(80),
  goal: z.enum(["grow_wealth", "steady_income", "save_for_goal", "learn_and_experiment"]),
  timeHorizonYears: z.number().int().min(1).max(40),
  drawdownComfortLevel: z.number().int().min(1).max(5),
  drawdownReactionNote: z.string().max(240).optional(),
  targetMix: z.object({
    STOCK: z.number().min(0).max(100),
    ETF: z.number().min(0).max(100),
    BOND: z.number().min(0).max(100),
    COMMODITY: z.number().min(0).max(100),
    CRYPTO_BASICS: z.number().min(0).max(100),
    CASH: z.number().min(0).max(100),
  }),
  likedThemes: z.array(z.string()).max(12),
  avoidedThemes: z.array(z.string()).max(12),
  startingAmountDisplay: z.number().positive(),
  monthlyTopUpDisplay: z.number().min(0),
  currency: z.enum(["INR", "USD"]),
  rules: z.array(z.string()).max(8),
});

export const portfolioRequestSchema = z.object({
  blueprintId: z.string().optional().nullable(),
  goal: z.string().trim().min(2, "Tell us your main goal."),
  timeHorizonYears: z.number().int().min(1).max(50),
  riskComfort: z.string().trim().min(2),
  startingAmountDisplay: z.number().positive(),
  currency: z.enum(["INR", "USD"]),
  preferencesText: z.string().max(600).default(""),
  exclusionsText: z.string().max(600).default(""),
  notesText: z.string().max(1000).default(""),
  preferredContactMethod: z.enum(["in_app_message", "in_app_notification"]),
});
