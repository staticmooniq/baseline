import { afterEach, describe, expect, it } from "vitest";
import { BRAND } from "@/lib/brand";
import { UNLOCK_REQUIREMENTS } from "@/lib/auth/unlocks";
import { CachedRealMarketDataProvider } from "@/lib/market/provider";
import {
  getTutorProvider,
  GuardedLlmTutorProvider,
  RuleBasedTutorProvider,
} from "@/lib/tutor/provider";

const ORIGINAL_ENV = { ...process.env };

afterEach(() => {
  process.env = { ...ORIGINAL_ENV };
});

describe("Phase 3 zero-cost engines & unlock gates", () => {
  it("falls back silently to RuleBasedTutorProvider when LLM is disabled, missing key, or kill-switched", async () => {
    delete process.env.TUTOR_LLM_ENABLED;
    delete process.env.TUTOR_LLM_API_KEY;
    delete process.env.TUTOR_LLM_KILL_SWITCH;

    expect(getTutorProvider()).toBeInstanceOf(RuleBasedTutorProvider);

    process.env.TUTOR_LLM_ENABLED = "true";
    process.env.TUTOR_LLM_API_KEY = "dummy-test-key";
    process.env.TUTOR_LLM_KILL_SWITCH = "true";

    expect(getTutorProvider()).toBeInstanceOf(RuleBasedTutorProvider);

    const guarded = new GuardedLlmTutorProvider();
    const res = await guarded.reply("user-test", "Should I buy RELIANCE.NS today?");
    expect(res.engineUsed).toBe("RULE_BASED");
    expect(res.disclaimer).toBe(BRAND.disclaimer);
    expect(res.answer.toLowerCase()).toContain("can't tell you what to buy or sell");
  });

  it("degrades real market data adapter cleanly to delayed mock quotes when API keys are absent", async () => {
    delete process.env.TWELVE_DATA_API_KEY;
    delete process.env.ALPHA_VANTAGE_API_KEY;

    const provider = new CachedRealMarketDataProvider("twelvedata");
    const fixed = new Date("2026-06-15T10:30:00.000Z");
    const quote = await provider.getQuote("TCS.NS", BigInt(412500), BigInt(410000), fixed);

    expect(quote.symbol).toBe("TCS.NS");
    expect(quote.isDelayed).toBe(true);
    expect(quote.priceMinor).toBeGreaterThan(BigInt(0));

    const candles = await provider.getCandles("TCS.NS", BigInt(412500), "M1", "INR", fixed);
    expect(candles.candles.length).toBe(60);
    expect(candles.isDelayed).toBe(true);
  });

  it("defines plain-language course quiz requirements for every gated feature", () => {
    expect(UNLOCK_REQUIREMENTS.SHORTING.courseSlug).toBe("strategy-and-risk");
    expect(UNLOCK_REQUIREMENTS.LEVERAGE.courseSlug).toBe("portfolio-management");
    expect(UNLOCK_REQUIREMENTS.OPTIONS_STYLE.courseSlug).toBe("analysis");
    expect(UNLOCK_REQUIREMENTS.SHORTING.requirementText).toContain("70%+");
  });
});
