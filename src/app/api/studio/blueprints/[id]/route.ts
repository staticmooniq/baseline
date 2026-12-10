import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { toMinor } from "@/lib/money";
import { blueprintSchema } from "@/lib/validators/schemas";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const existing = await prisma.portfolioBlueprint.findFirst({ where: { id, userId: user.id } });
    if (!existing) return jsonError("We couldn't find that blueprint.", 404);

    const body = await req.json().catch(() => null);
    const parsed = blueprintSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your blueprint choices.", 400);
    }

    const d = parsed.data;
    const sum = Object.values(d.targetMix).reduce((a, b) => a + b, 0);
    if (Math.abs(sum - 100) > 1) {
      return jsonError("Make sure your preferred mix adds up to 100%.", 400);
    }

    const updated = await prisma.portfolioBlueprint.update({
      where: { id: existing.id },
      data: {
        name: d.name,
        goal: d.goal,
        timeHorizonYears: d.timeHorizonYears,
        drawdownComfortLevel: d.drawdownComfortLevel,
        drawdownReactionNote: d.drawdownReactionNote ?? null,
        targetMixJson: d.targetMix,
        likedThemes: d.likedThemes,
        avoidedThemes: d.avoidedThemes,
        startingAmountMinor: toMinor(d.startingAmountDisplay),
        monthlyTopUpMinor: toMinor(d.monthlyTopUpDisplay),
        currency: d.currency,
        rulesJson: d.rules,
      },
    });

    return jsonOk({ id: updated.id });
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
    const existing = await prisma.portfolioBlueprint.findFirst({ where: { id, userId: user.id } });
    if (!existing) return jsonError("We couldn't find that blueprint.", 404);

    await prisma.portfolioBlueprint.delete({ where: { id: existing.id } });
    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
