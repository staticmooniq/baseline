export const BRAND = {
  name: "idkStock",
  tagline: "Learn how markets work, one step at a time.",
  disclaimer: "Educational simulation only. Not investment advice.",
  usdToInrRate: 84,
  defaultStartingCash: {
    INR: BigInt(100_000_000), // INR 10,00,000 in paise (100 paise = 1 INR)
    USD: BigInt(10_000_000), // USD 100,000 in cents (100 cents = 1 USD)
  },
} as const;

export type SupportedCurrency = "INR" | "USD";
