import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { BRAND, SupportedCurrency } from "@/lib/brand";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const resetSchema = z.object({
  confirmPhrase: z.literal("START OVER"),
  currency: z.enum(["INR", "USD"]).optional(),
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
    const parsed = resetSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError('Type "START OVER" to confirm resetting your virtual portfolio.', 400);
    }

    const currency = (parsed.data.currency ??
      user.profile?.preferredCurrency ??
      "INR") as SupportedCurrency;
    const resetCash = BRAND.defaultStartingCash[currency];

    await prisma.$transaction(async (tx) => {
      const portfolios = await tx.portfolio.findMany({ where: { userId: user.id } });
      for (const p of portfolios) {
        await tx.holding.deleteMany({ where: { portfolioId: p.id } });
        await tx.order.deleteMany({ where: { portfolioId: p.id } });
      }
      const defaultPort = portfolios.find((p) => p.isDefault) ?? portfolios[0];
      if (defaultPort) {
        await tx.portfolio.update({
          where: { id: defaultPort.id },
          data: {
            currency,
            startingCashMinor: resetCash,
            cashBalanceMinor: resetCash,
          },
        });
      }
      await tx.profile.update({
        where: { userId: user.id },
        data: { preferredCurrency: currency },
      });
      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PORTFOLIO_START_OVER",
          entityType: "User",
          entityId: user.id,
          metadataJson: { currency },
        },
      });
    });

    return jsonOk({ ok: true, message: "Your virtual portfolio has been reset to a fresh start." });
  } catch (err) {
    return serverError(err);
  }
}
