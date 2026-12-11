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

  it("respects NSE, BSE, and SIM trading hours in IST accurately", () => {
    // Monday 11:00 AM IST = 05:30 UTC (NSE & BSE open)
    const indianOpenTime = new Date("2026-12-07T05:30:00.000Z");
    expect(provider.getMarketStatus("NSE", indianOpenTime).isOpen).toBe(true);
    expect(provider.getMarketStatus("BSE", indianOpenTime).isOpen).toBe(true);

    // Monday 9:00 PM IST = 15:30 UTC (NSE & BSE closed)
    const indianEveningTime = new Date("2026-12-07T15:30:00.000Z");
    expect(provider.getMarketStatus("NSE", indianEveningTime).isOpen).toBe(false);
    expect(provider.getMarketStatus("BSE", indianEveningTime).isOpen).toBe(false);

    // Saturday (Indian exchanges closed, SIM always open 24/7)
    const weekend = new Date("2026-12-12T12:00:00.000Z");
    expect(provider.getMarketStatus("NSE", weekend).isOpen).toBe(false);
    expect(provider.getMarketStatus("BSE", weekend).isOpen).toBe(false);
    expect(provider.getMarketStatus("SIM", weekend).isOpen).toBe(true);
  });
});
