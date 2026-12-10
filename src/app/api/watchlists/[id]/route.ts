import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const renameSchema = z.object({
  name: z.string().trim().min(2).max(50),
});

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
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
    const parsed = renameSchema.safeParse(body);
    if (!parsed.success) return jsonError("Enter a valid watchlist name.", 400);

    const updated = await prisma.watchlist.update({
      where: { id: wl.id },
      data: { name: parsed.data.name },
    });
    return jsonOk({ watchlist: updated });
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
    const wl = await prisma.watchlist.findFirst({ where: { id, userId: user.id } });
    if (!wl) return jsonError("We couldn't find that watchlist.", 404);
    if (wl.isDefault) {
      return jsonError("Your main watchlist stays put, though you can rename it.", 400);
    }

    await prisma.watchlist.delete({ where: { id: wl.id } });
    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
