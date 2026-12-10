import { describe, expect, it } from "vitest";
import { MockMarketDataProvider } from "@/lib/market/provider";

describe("MockMarketDataProvider", () => {
  const provider = new MockMarketDataProvider();

  it("generates deterministic repeatable OHLC candles", async () => {
    const fixedNow = new Date("2026-06-15T10:30:00.000Z");
    const first = await provider.getCandles("RELIANCE.NS", BigInt(294050), "M1", "INR", fixedNow);
    const second = await provider.getCandles("RELIANCE.NS", BigInt(294050), "M1", "INR", fixedNow);
    expect(first.candles.length).toBe(60);
    expect(first.candles).toEqual(second.candles);
    expect(first.isDelayed).toBe(false);
  });

  it("respects NSE and US weekday trading hours accurately", () => {
    // Monday 11:00 AM IST = 05:30 UTC (NSE open, US closed)
    const nseOpenTime = new Date("2026-12-07T05:30:00.000Z");
    expect(provider.getMarketStatus("NSE", nseOpenTime).isOpen).toBe(true);
    expect(provider.getMarketStatus("NASDAQ", nseOpenTime).isOpen).toBe(false);

    // Monday 11:00 AM EST = 16:00 UTC (US open, NSE closed)
    const usOpenTime = new Date("2026-12-07T16:00:00.000Z");
    expect(provider.getMarketStatus("NASDAQ", usOpenTime).isOpen).toBe(true);
    expect(provider.getMarketStatus("NSE", usOpenTime).isOpen).toBe(false);

    // Saturday (both closed, SIM always open)
    const weekend = new Date("2026-12-12T12:00:00.000Z");
    expect(provider.getMarketStatus("NSE", weekend).isOpen).toBe(false);
    expect(provider.getMarketStatus("NASDAQ", weekend).isOpen).toBe(false);
    expect(provider.getMarketStatus("SIM", weekend).isOpen).toBe(true);
  });
});
