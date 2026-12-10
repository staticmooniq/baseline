import { NextRequest } from "next/server";
import { Timeframe } from "@prisma/client";
import { prisma } from "@/lib/db";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";
import { SupportedCurrency } from "@/lib/brand";

const TF_MAP: Record<string, Timeframe> = {
  "1D": "D1",
  D1: "D1",
  "1W": "W1",
  W1: "W1",
  "1M": "M1",
  M1: "M1",
  "3M": "M3",
  M3: "M3",
  "1Y": "Y1",
  Y1: "Y1",
  "5Y": "Y5",
  Y5: "Y5",
};

export async function GET(req: NextRequest, context: { params: Promise<{ symbol: string }> }) {
  try {
    const { symbol } = await context.params;
    const decoded = decodeURIComponent(symbol).toUpperCase();
    const tfParam = (req.nextUrl.searchParams.get("tf") ?? "1M").toUpperCase();
    const timeframe = TF_MAP[tfParam] ?? "M1";

    const inst = await prisma.instrument.findUnique({ where: { symbol: decoded } });
    if (!inst) {
      return jsonError("We couldn't find chart data for that symbol.", 404);
    }

    const provider = getMarketDataProvider();
    const { candles, isDelayed } = await provider.getCandles(
      inst.symbol,
      inst.latestPriceMinor,
      timeframe,
      inst.currency as SupportedCurrency
    );

    return jsonOk({
      symbol: inst.symbol,
      timeframe: tfParam,
      currency: inst.currency,
      isDelayed,
      candles,
    });
  } catch (err) {
    return serverError(err);
  }
}
