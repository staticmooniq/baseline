import { describe, expect, it } from "vitest";
import { RuleBasedTutorProvider } from "@/lib/tutor/provider";
import { BRAND } from "@/lib/brand";

describe("RuleBasedTutorProvider guardrails", () => {
  const tutor = new RuleBasedTutorProvider();

  it("refuses buy/sell recommendations and price predictions cleanly", async () => {
    const res1 = await tutor.reply("user-1", "Should I buy RELIANCE.NS today?");
    expect(res1.answer.toLowerCase()).toContain("can't tell you what to buy or sell");
    expect(res1.disclaimer).toBe(BRAND.disclaimer);
    expect(res1.engineUsed).toBe("RULE_BASED");

    const res2 = await tutor.reply("user-1", "Can you predict the target price for TCS.NS?");
    expect(res2.answer.toLowerCase()).toContain("predict");
    expect(res2.disclaimer).toBe(BRAND.disclaimer);
  });
});
