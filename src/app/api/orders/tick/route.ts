import { NextRequest } from "next/server";
import { z } from "zod";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { evaluateWaitingOrders } from "@/lib/trading/engine";

const tickSchema = z.object({
  portfolioId: z.string().min(1),
  simulateMarketOpen: z.boolean().optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in first.", 401);
    }

    const body = await req.json().catch(() => null);
    const parsed = tickSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError("Choose a portfolio to check waiting orders.", 400);
    }

    const filledCount = await evaluateWaitingOrders(parsed.data.portfolioId, user.id, {
      forceMarketOpen: Boolean(parsed.data.simulateMarketOpen || user.profile?.afterHoursPractice),
    });

    return jsonOk({
      filledCount,
      message:
        filledCount > 0
          ? `${filledCount} waiting order${filledCount > 1 ? "s" : ""} went through!`
          : "No waiting orders matched the current price yet.",
    });
  } catch (err) {
    return serverError(err);
  }
}
