import Decimal from "decimal.js";
import { BRAND, SupportedCurrency } from "@/lib/brand";

/**
 * Converts a display amount (string or number) to integer minor units (paise/cents)
 * using exact decimal arithmetic (never native float multiplication).
 */
export function toMinor(amount: string | number): bigint {
  const dec = new Decimal(amount);
  if (!dec.isFinite()) {
    throw new Error("Invalid money amount");
  }
  return BigInt(dec.mul(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0));
}

/**
 * Converts integer minor units into a fixed 2-decimal Decimal string (e.g. "1250.50").
 */
export function minorToDecimalString(minor: bigint): string {
  const negative = minor < BigInt(0);
  const abs = negative ? -minor : minor;
  const whole = abs / BigInt(100);
  const frac = abs % BigInt(100);
  return `${negative ? "-" : ""}${whole.toString()}.${frac.toString().padStart(2, "0")}`;
}

/**
 * Formats integer minor units cleanly for display in INR (Indian numbering) or USD.
 */
export function formatMoney(
  minor: bigint | string | number,
  currency: SupportedCurrency,
  options?: { signed?: boolean; compact?: boolean }
): string {
  const valueBigInt =
    typeof minor === "bigint" ? minor : typeof minor === "string" ? BigInt(minor) : toMinor(minor);

  const negative = valueBigInt < BigInt(0);
  const absMinor = negative ? -valueBigInt : valueBigInt;
  const numericDisplay = Number(minorToDecimalString(absMinor));

  const locale = currency === "INR" ? "en-IN" : "en-US";
  const formatted = new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    notation: options?.compact ? "compact" : "standard",
    minimumFractionDigits: options?.compact ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(numericDisplay);

  if (negative) return `-${formatted}`;
  if (options?.signed && valueBigInt > BigInt(0)) return `+${formatted}`;
  return formatted;
}

/**
 * Deterministic cross-currency conversion between INR and USD minor units.
 * Because 1 USD = 84.00 INR in the simulator, 1 USD cent = 84 INR paise.
 */
export function convertMinorCurrency(
  amountMinor: bigint,
  from: SupportedCurrency,
  to: SupportedCurrency
): bigint {
  if (from === to) return amountMinor;
  const rate = BigInt(BRAND.usdToInrRate);
  if (from === "USD" && to === "INR") {
    return amountMinor * rate;
  }
  // INR -> USD: divide by 84 with half-up rounding
  const dec = new Decimal(amountMinor.toString()).div(BRAND.usdToInrRate);
  return BigInt(dec.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0));
}

/**
 * Multiplies a unit price in minor units by a Decimal quantity cleanly with half-up rounding.
 */
export function multiplyPriceByQuantity(
  unitPriceMinor: bigint,
  quantity: string | number | Decimal
): bigint {
  const qty = new Decimal(quantity.toString());
  const total = qty.mul(unitPriceMinor.toString());
  return BigInt(total.toDecimalPlaces(0, Decimal.ROUND_HALF_UP).toFixed(0));
}

/**
 * Computes percentage change between two minor-unit amounts as a 2-decimal number.
 */
export function calcPercentChange(currentMinor: bigint, baseMinor: bigint): number {
  if (baseMinor === BigInt(0)) return 0;
  const pct = new Decimal(currentMinor.toString())
    .minus(baseMinor.toString())
    .div(baseMinor.toString())
    .mul(100);
  return Number(pct.toDecimalPlaces(2, Decimal.ROUND_HALF_UP).toFixed(2));
}

/**
 * Simulated realistic brokerage fee: 0.05% of trade notional, minimum 100 minor units (₹1 or $1).
 */
export function calcBrokerageFeeMinor(notionalMinor: bigint): bigint {
  if (notionalMinor <= BigInt(0)) return BigInt(0);
  const raw = new Decimal(notionalMinor.toString())
    .mul("0.0005")
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const fee = BigInt(raw.toFixed(0));
  return fee < BigInt(100) ? BigInt(100) : fee;
}

/**
 * Simulated realistic slippage for market orders: 0.05% of unit price.
 * Buys pay slightly more; sells receive slightly less.
 */
export function calcSlippagePriceMinor(
  basePriceMinor: bigint,
  side: "BUY" | "SELL" | "SHORT" | "COVER"
): { fillPriceMinor: bigint; perUnitSlippageMinor: bigint } {
  const slipRaw = new Decimal(basePriceMinor.toString())
    .mul("0.0005")
    .toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
  const slip = BigInt(slipRaw.toFixed(0));
  const isUp = side === "BUY" || side === "COVER";
  return {
    fillPriceMinor: isUp ? basePriceMinor + slip : basePriceMinor - slip,
    perUnitSlippageMinor: slip,
  };
}
