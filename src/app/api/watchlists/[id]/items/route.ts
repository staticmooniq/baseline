import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const itemSchema = z.object({
  symbol: z.string().trim().min(1).max(20),
});

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const wl = await prisma.watchlist.findFirst({ where: { id, userId: user.id } });
    if (!wl) return jsonError("We couldn't find that watchlist.", 404);

    const body = await req.json().catch(() => null);
    const parsed = itemSchema.safeParse(body);
    if (!parsed.success) return jsonError("Pick a valid symbol to add.", 400);

    const inst = await prisma.instrument.findUnique({
      where: { symbol: parsed.data.symbol.toUpperCase() },
    });
    if (!inst) return jsonError("We couldn't find that ticker.", 404);

    await prisma.watchlistItem.upsert({
      where: { watchlistId_instrumentId: { watchlistId: wl.id, instrumentId: inst.id } },
      update: {},
      create: { watchlistId: wl.id, instrumentId: inst.id },
    });

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const symbol = req.nextUrl.searchParams.get("symbol")?.toUpperCase();
    if (!symbol) return jsonError("Specify a symbol to remove.", 400);

    const wl = await prisma.watchlist.findFirst({ where: { id, userId: user.id } });
    if (!wl) return jsonError("We couldn't find that watchlist.", 404);

    const inst = await prisma.instrument.findUnique({ where: { symbol } });
    if (!inst) return jsonOk({ ok: true });

    await prisma.watchlistItem.deleteMany({
      where: { watchlistId: wl.id, instrumentId: inst.id },
    });

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
