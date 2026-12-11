import { Exchange, Timeframe } from "@prisma/client";
import { SupportedCurrency } from "@/lib/brand";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { toMinor } from "@/lib/money";

export interface MarketQuote {
  symbol: string;
  priceMinor: bigint;
  previousCloseMinor: bigint;
  dayHighMinor: bigint;
  dayLowMinor: bigint;
  volume: bigint;
  changeMinor: bigint;
  changePercent: number;
  updatedAt: Date;
  isDelayed: boolean;
}

export interface OhlcCandle {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketStatus {
  exchange: Exchange;
  isOpen: boolean;
  label: string;
  nextSessionNote: string;
}

export interface MarketDataProvider {
  readonly name: string;
  getQuote(
    symbol: string,
    basePriceMinor: bigint,
    previousCloseMinor: bigint,
    now?: Date
  ): Promise<MarketQuote>;
  getCandles(
    symbol: string,
    basePriceMinor: bigint,
    timeframe: Timeframe,
    currency: SupportedCurrency,
    now?: Date
  ): Promise<{ candles: OhlcCandle[]; isDelayed: boolean }>;
  getMarketStatus(exchange: Exchange, now?: Date): MarketStatus;
}

function seededUnit(seed: string, step: number): number {
  let h = 2166136261 ^ step;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

function getTimezoneParts(date: Date, timeZone: string) {
  const formatter = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const p of parts) map[p.type] = p.value;
  const weekday = map.weekday ?? "Mon";
  const hour = Number(map.hour ?? "0");
  const minute = Number(map.minute ?? "0");
  return { weekday, minutesOfDay: hour * 60 + minute };
}

export class MockMarketDataProvider implements MarketDataProvider {
  readonly name: string = "mock";

  getMarketStatus(exchange: Exchange, now = new Date()): MarketStatus {
    if (exchange === "SIM") {
      return {
        exchange,
        isOpen: true,
        label: "Open 24/7 (Practice asset)",
        nextSessionNote: "Available anytime for practice.",
      };
    }

    if (exchange === "NSE" || exchange === "BSE") {
      const { weekday, minutesOfDay } = getTimezoneParts(now, "Asia/Kolkata");
      const isWeekend = weekday === "Sat" || weekday === "Sun";
      const isOpen = !isWeekend && minutesOfDay >= 9 * 60 + 15 && minutesOfDay <= 15 * 60 + 30;
      return {
        exchange,
        isOpen,
        label: isOpen ? `${exchange} Open (9:15 AM – 3:30 PM IST)` : `${exchange} Closed`,
        nextSessionNote: isOpen
          ? "Live simulated Indian market hours."
          : `Regular ${exchange} trading runs Mon–Fri, 9:15 AM to 3:30 PM IST.`,
      };
    }

    const { weekday, minutesOfDay } = getTimezoneParts(now, "America/New_York");
    const isWeekend = weekday === "Sat" || weekday === "Sun";
    const isOpen = !isWeekend && minutesOfDay >= 9 * 60 + 30 && minutesOfDay <= 16 * 60;
    return {
      exchange,
      isOpen,
      label: isOpen ? "US Market Open (9:30 AM – 4:00 PM ET)" : "US Market Closed",
      nextSessionNote: isOpen
        ? "Live simulated market hours."
        : "Regular US trading runs Mon–Fri, 9:30 AM to 4:00 PM ET.",
    };
  }

  async getQuote(
    symbol: string,
    basePriceMinor: bigint,
    previousCloseMinor: bigint,
    now = new Date()
  ): Promise<MarketQuote> {
    const bucket = Math.floor(now.getTime() / 4000);
    const wave =
      Math.sin(bucket * 0.4 + symbol.charCodeAt(0)) * 0.0035 +
      (seededUnit(symbol, bucket) - 0.5) * 0.004;

    const baseNum = Number(basePriceMinor);
    const currentMinor = BigInt(Math.max(100, Math.round(baseNum * (1 + wave))));
    const prevNum = Number(previousCloseMinor > BigInt(0) ? previousCloseMinor : basePriceMinor);
    const dayHighMinor = BigInt(Math.max(Number(currentMinor), Math.round(baseNum * 1.014)));
    const dayLowMinor = BigInt(Math.min(Number(currentMinor), Math.round(baseNum * 0.986)));
    const changeMinor = currentMinor - BigInt(prevNum);
    const changePercent =
      prevNum > 0 ? Number((((Number(currentMinor) - prevNum) / prevNum) * 100).toFixed(2)) : 0;

    return {
      symbol,
      priceMinor: currentMinor,
      previousCloseMinor: BigInt(prevNum),
      dayHighMinor,
      dayLowMinor,
      volume: BigInt(Math.round(350_000 + seededUnit(symbol, bucket % 97) * 1_900_000)),
      changeMinor,
      changePercent,
      updatedAt: now,
      isDelayed: false,
    };
  }

  async getCandles(
    symbol: string,
    basePriceMinor: bigint,
    timeframe: Timeframe,
    _currency: SupportedCurrency,
    now = new Date()
  ): Promise<{ candles: OhlcCandle[]; isDelayed: boolean }> {
    const config: Record<Timeframe, { count: number; stepSeconds: number; vol: number }> = {
      D1: { count: 78, stepSeconds: 5 * 60, vol: 0.0035 },
      W1: { count: 70, stepSeconds: 60 * 60, vol: 0.007 },
      M1: { count: 60, stepSeconds: 12 * 60 * 60, vol: 0.011 },
      M3: { count: 90, stepSeconds: 24 * 60 * 60, vol: 0.015 },
      Y1: { count: 104, stepSeconds: 3 * 24 * 60 * 60, vol: 0.022 },
      Y5: { count: 130, stepSeconds: 14 * 24 * 60 * 60, vol: 0.035 },
    };

    const { count, stepSeconds, vol } = config[timeframe];
    const endSec = Math.floor(now.getTime() / 1000 / stepSeconds) * stepSeconds;
    const targetClose = Number(basePriceMinor) / 100;

    const rawCloses: number[] = new Array(count).fill(targetClose);
    for (let i = count - 2; i >= 0; i--) {
      const u = seededUnit(`${symbol}:${timeframe}`, i + 11) - 0.485;
      const prev = rawCloses[i + 1] ?? targetClose;
      rawCloses[i] = Math.max(1, prev * (1 - u * vol));
    }

    const candles: OhlcCandle[] = [];
    for (let i = 0; i < count; i++) {
      const time = endSec - (count - 1 - i) * stepSeconds;
      const close = Number((rawCloses[i] ?? targetClose).toFixed(2));
      const openBase = i === 0 ? close * 0.996 : (rawCloses[i - 1] ?? close);
      const open = Number(openBase.toFixed(2));
      const wickUp = 1 + seededUnit(`${symbol}:h:${timeframe}`, i) * vol * 0.65;
      const wickDown = 1 - seededUnit(`${symbol}:l:${timeframe}`, i) * vol * 0.65;
      const high = Number((Math.max(open, close) * wickUp).toFixed(2));
      const low = Number(Math.max(0.5, Math.min(open, close) * wickDown).toFixed(2));
      const volume = Math.round(45_000 + seededUnit(`${symbol}:v:${timeframe}`, i) * 320_000);
      candles.push({ time, open, high, low, close, volume });
    }

    return { candles, isDelayed: false };
  }
}

const CACHE_TTL_MS = 15 * 60 * 1000;

/**
 * Shared DB-cached optional free-tier provider (Twelve Data or Alpha Vantage).
 * Refreshes lazily for curated tickers only within strict rate limits, degrading gracefully
 * to DB cache or deterministic mock data with isDelayed=true whenever limits hit or keys fail.
 */
export class CachedRealMarketDataProvider extends MockMarketDataProvider {
  override readonly name: string;
  private readonly mode: "twelvedata" | "alphavantage";

  constructor(mode: "twelvedata" | "alphavantage") {
    super();
    this.mode = mode;
    this.name = mode;
  }

  private getApiKey(): string | undefined {
    return this.mode === "twelvedata"
      ? process.env.TWELVE_DATA_API_KEY
      : process.env.ALPHA_VANTAGE_API_KEY;
  }

  override async getQuote(
    symbol: string,
    basePriceMinor: bigint,
    previousCloseMinor: bigint,
    now = new Date()
  ): Promise<MarketQuote> {
    const apiKey = this.getApiKey();
    if (!apiKey) {
      const fallback = await super.getQuote(symbol, basePriceMinor, previousCloseMinor, now);
      return { ...fallback, isDelayed: true };
    }

    try {
      const inst = await prisma.instrument.findUnique({ where: { symbol } });
      if (!inst || !inst.isCuratedReal) {
        const fallback = await super.getQuote(symbol, basePriceMinor, previousCloseMinor, now);
        return { ...fallback, isDelayed: true };
      }

      const ageMs = now.getTime() - inst.quoteUpdatedAt.getTime();
      if (ageMs < CACHE_TTL_MS && !inst.isDelayed) {
        const changeMinor = inst.latestPriceMinor - inst.previousCloseMinor;
        const prev = Number(inst.previousCloseMinor) || 1;
        return {
          symbol,
          priceMinor: inst.latestPriceMinor,
          previousCloseMinor: inst.previousCloseMinor,
          dayHighMinor: inst.dayHighMinor,
          dayLowMinor: inst.dayLowMinor,
          volume: inst.volume,
          changeMinor,
          changePercent: Number(((Number(changeMinor) / prev) * 100).toFixed(2)),
          updatedAt: inst.quoteUpdatedAt,
          isDelayed: false,
        };
      }

      // Check shared free-tier rate budget
      const minuteCap = this.mode === "twelvedata" ? 7 : 4;
      const dayCap = this.mode === "twelvedata" ? 650 : 22;
      const minOk = checkRateLimit(`real_mkt_min:${this.mode}`, minuteCap, 60 * 1000).allowed;
      const dayOk = checkRateLimit(`real_mkt_day:${this.mode}`, dayCap, 24 * 3600 * 1000).allowed;

      if (!minOk || !dayOk) {
        const fallback = await super.getQuote(
          symbol,
          inst.latestPriceMinor,
          inst.previousCloseMinor,
          now
        );
        return { ...fallback, isDelayed: true };
      }

      let livePrice: number | null = null;
      let prevClose: number | null = null;

      if (this.mode === "twelvedata") {
        const tdSymbol = symbol.endsWith(".NS") ? `${symbol.replace(".NS", "")}:NSE` : symbol;
        const res = await fetch(
          `https://api.twelvedata.com/quote?symbol=${encodeURIComponent(tdSymbol)}&apikey=${encodeURIComponent(apiKey)}`,
          { signal: AbortSignal.timeout(4000) }
        );
        const data = (await res.json()) as {
          close?: string;
          previous_close?: string;
          status?: string;
        };
        if (data.status !== "error" && data.close) {
          livePrice = Number(data.close);
          prevClose = data.previous_close ? Number(data.previous_close) : livePrice;
        }
      } else {
        const avSymbol = symbol.endsWith(".NS") ? `${symbol.replace(".NS", ".BSE")}` : symbol;
        const res = await fetch(
          `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${encodeURIComponent(avSymbol)}&apikey=${encodeURIComponent(apiKey)}`,
          { signal: AbortSignal.timeout(4000) }
        );
        const data = (await res.json()) as {
          "Global Quote"?: { "05. price"?: string; "08. previous close"?: string };
        };
        const gq = data["Global Quote"];
        if (gq && gq["05. price"]) {
          livePrice = Number(gq["05. price"]);
          prevClose = gq["08. previous close"] ? Number(gq["08. previous close"]) : livePrice;
        }
      }

      if (livePrice && Number.isFinite(livePrice) && livePrice > 0) {
        const pMinor = toMinor(livePrice);
        const pcMinor = toMinor(prevClose ?? livePrice);
        await prisma.instrument.update({
          where: { id: inst.id },
          data: {
            latestPriceMinor: pMinor,
            previousCloseMinor: pcMinor,
            quoteUpdatedAt: now,
            isDelayed: false,
          },
        });
        const changeMinor = pMinor - pcMinor;
        return {
          symbol,
          priceMinor: pMinor,
          previousCloseMinor: pcMinor,
          dayHighMinor: pMinor,
          dayLowMinor: pMinor,
          volume: inst.volume,
          changeMinor,
          changePercent: Number(((Number(changeMinor) / (Number(pcMinor) || 1)) * 100).toFixed(2)),
          updatedAt: now,
          isDelayed: false,
        };
      }
    } catch {
      // Fall through cleanly to delayed fallback
    }

    const fallback = await super.getQuote(symbol, basePriceMinor, previousCloseMinor, now);
    return { ...fallback, isDelayed: true };
  }

  override async getCandles(
    symbol: string,
    basePriceMinor: bigint,
    timeframe: Timeframe,
    currency: SupportedCurrency,
    now = new Date()
  ) {
    const res = await super.getCandles(symbol, basePriceMinor, timeframe, currency, now);
    const hasKey = Boolean(this.getApiKey());
    return { candles: res.candles, isDelayed: !hasKey || res.isDelayed };
  }
}

let cachedProvider: MarketDataProvider | null = null;

export function getMarketDataProvider(): MarketDataProvider {
  if (cachedProvider) return cachedProvider;
  const flag = (process.env.MARKET_DATA_PROVIDER ?? "mock").toLowerCase();
  if (flag === "twelvedata" || flag === "alphavantage") {
    cachedProvider = new CachedRealMarketDataProvider(flag);
    return cachedProvider;
  }
  cachedProvider = new MockMarketDataProvider();
  return cachedProvider;
}
