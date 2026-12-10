export interface CandleInput {
  time: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface LinePoint {
  time: number;
  value: number;
}

export interface MacdPoint {
  time: number;
  macd: number;
  signal: number;
  histogram: number;
}

export const INDICATOR_EXPLAINERS = {
  SMA: {
    plainLabel: "Smooth average price",
    formalTerm: "Simple Moving Average (SMA 20)",
    explanation:
      "Averages the last 20 closing prices so daily noise fades away and you can spot the overall direction more calmly.",
  },
  EMA: {
    plainLabel: "Fast trend line",
    formalTerm: "Exponential Moving Average (EMA 12)",
    explanation:
      "Works like the smooth average, but gives extra weight to the latest days so it reacts faster when prices shift direction.",
  },
  RSI: {
    plainLabel: "Hot or cold meter",
    formalTerm: "Relative Strength Index (RSI 14)",
    explanation:
      "Scores recent buying vs selling pressure from 0 to 100. Above 70 can mean things ran up fast; below 30 can mean heavy recent selling.",
  },
  MACD: {
    plainLabel: "Trend speed shift",
    formalTerm: "MACD (12, 26, 9)",
    explanation:
      "Compares a fast average against a slower average to hint when upward or downward momentum is speeding up or cooling down.",
  },
  VOLUME: {
    plainLabel: "Trading activity",
    formalTerm: "Volume",
    explanation:
      "Counts how many shares changed hands during each bar. Big price moves with high activity usually carry more conviction.",
  },
} as const;

export function calcSMA(candles: CandleInput[], period = 20): LinePoint[] {
  if (candles.length < period) return [];
  const out: LinePoint[] = [];
  let sum = 0;
  for (let i = 0; i < candles.length; i++) {
    sum += candles[i]!.close;
    if (i >= period) {
      sum -= candles[i - period]!.close;
    }
    if (i >= period - 1) {
      out.push({
        time: candles[i]!.time,
        value: Number((sum / period).toFixed(2)),
      });
    }
  }
  return out;
}

export function calcEMA(candles: CandleInput[], period = 12): LinePoint[] {
  if (candles.length < period) return [];
  const k = 2 / (period + 1);
  let ema = candles.slice(0, period).reduce((acc, c) => acc + c.close, 0) / period;
  const out: LinePoint[] = [{ time: candles[period - 1]!.time, value: Number(ema.toFixed(2)) }];

  for (let i = period; i < candles.length; i++) {
    ema = candles[i]!.close * k + ema * (1 - k);
    out.push({ time: candles[i]!.time, value: Number(ema.toFixed(2)) });
  }
  return out;
}

export function calcRSI(candles: CandleInput[], period = 14): LinePoint[] {
  if (candles.length <= period) return [];
  let gains = 0;
  let losses = 0;
  for (let i = 1; i <= period; i++) {
    const diff = candles[i]!.close - candles[i - 1]!.close;
    if (diff >= 0) gains += diff;
    else losses -= diff;
  }

  let avgGain = gains / period;
  let avgLoss = losses / period;
  const out: LinePoint[] = [];

  const firstRs = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
  out.push({ time: candles[period]!.time, value: Number(firstRs.toFixed(2)) });

  for (let i = period + 1; i < candles.length; i++) {
    const diff = candles[i]!.close - candles[i - 1]!.close;
    const gain = diff > 0 ? diff : 0;
    const loss = diff < 0 ? -diff : 0;
    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    const rsi = avgLoss === 0 ? 100 : 100 - 100 / (1 + avgGain / avgLoss);
    out.push({ time: candles[i]!.time, value: Number(rsi.toFixed(2)) });
  }
  return out;
}

export function calcMACD(
  candles: CandleInput[],
  fast = 12,
  slow = 26,
  signalPeriod = 9
): MacdPoint[] {
  const fastSeries = calcEMA(candles, fast);
  const slowSeries = calcEMA(candles, slow);
  if (slowSeries.length === 0) return [];

  const fastMap = new Map(fastSeries.map((p) => [p.time, p.value]));
  const macdLine: LinePoint[] = [];
  for (const s of slowSeries) {
    const f = fastMap.get(s.time);
    if (f !== undefined) {
      macdLine.push({ time: s.time, value: Number((f - s.value).toFixed(3)) });
    }
  }
  if (macdLine.length < signalPeriod) return [];

  const k = 2 / (signalPeriod + 1);
  let signal = macdLine.slice(0, signalPeriod).reduce((acc, p) => acc + p.value, 0) / signalPeriod;
  const out: MacdPoint[] = [
    {
      time: macdLine[signalPeriod - 1]!.time,
      macd: macdLine[signalPeriod - 1]!.value,
      signal: Number(signal.toFixed(3)),
      histogram: Number((macdLine[signalPeriod - 1]!.value - signal).toFixed(3)),
    },
  ];

  for (let i = signalPeriod; i < macdLine.length; i++) {
    const m = macdLine[i]!;
    signal = m.value * k + signal * (1 - k);
    out.push({
      time: m.time,
      macd: m.value,
      signal: Number(signal.toFixed(3)),
      histogram: Number((m.value - signal).toFixed(3)),
    });
  }
  return out;
}
