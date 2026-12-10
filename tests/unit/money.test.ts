import { describe, expect, it } from "vitest";
import {
  calcBrokerageFeeMinor,
  calcPercentChange,
  calcSlippagePriceMinor,
  convertMinorCurrency,
  formatMoney,
  minorToDecimalString,
  multiplyPriceByQuantity,
  toMinor,
} from "@/lib/money";

describe("minor-unit money math", () => {
  it("converts display amounts to exact minor units without float error", () => {
    expect(toMinor("19.99")).toBe(BigInt(1999));
    expect(toMinor(1000.5)).toBe(BigInt(100050));
    expect(minorToDecimalString(BigInt(100050))).toBe("1000.50");
  });

  it("multiplies fractional quantities cleanly", () => {
    const unit = toMinor("250.50");
    expect(multiplyPriceByQuantity(unit, "2.5")).toBe(BigInt(62625));
  });

  it("converts deterministically between USD and INR", () => {
    const usd100 = toMinor("100.00"); // 10,000 cents
    const inr = convertMinorCurrency(usd100, "USD", "INR");
    expect(inr).toBe(BigInt(840_000)); // ₹8,400.00
    expect(convertMinorCurrency(inr, "INR", "USD")).toBe(usd100);
  });

  it("calculates minimum brokerage fee and directional slippage", () => {
    expect(calcBrokerageFeeMinor(BigInt(10_000))).toBe(BigInt(100)); // min ₹1 / $1
    expect(calcBrokerageFeeMinor(BigInt(1_000_000))).toBe(BigInt(500)); // 0.05%

    const buySlip = calcSlippagePriceMinor(BigInt(100_000), "BUY");
    expect(buySlip.fillPriceMinor).toBe(BigInt(100_050));

    const sellSlip = calcSlippagePriceMinor(BigInt(100_000), "SELL");
    expect(sellSlip.fillPriceMinor).toBe(BigInt(99_950));
  });

  it("formats signed INR and USD outputs cleanly", () => {
    expect(formatMoney(BigInt(100_000_000), "INR")).toContain("10,00,000");
    expect(formatMoney(BigInt(25050), "USD", { signed: true })).toBe("+$250.50");
    expect(calcPercentChange(BigInt(11000), BigInt(10000))).toBe(10);
  });
});
