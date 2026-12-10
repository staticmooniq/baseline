import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

const updateReqSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "WAITING_FOR_PAYMENT", "IN_PROGRESS", "DELIVERED"]),
  adminNotes: z.string().max(1500).optional(),
});

export async function GET(req: NextRequest) {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const status = req.nextUrl.searchParams.get("status");
    const requests = await prisma.portfolioRequest.findMany({
      where: status && status !== "ALL" ? { status: status as never } : undefined,
      include: {
        user: { select: { id: true, name: true, email: true } },
        blueprint: { select: { name: true, targetMixJson: true } },
      },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk({
      requests: requests.map((r) => ({
        id: r.id,
        userName: r.user.name,
        userEmail: r.user.email,
        blueprintName: r.blueprint?.name ?? null,
        goal: r.goal,
        timeHorizonYears: r.timeHorizonYears,
        riskComfort: r.riskComfort,
        startingAmountDisplay: formatMoney(r.startingAmountMinor, r.currency as SupportedCurrency),
        currency: r.currency,
        preferencesText: r.preferencesText,
        exclusionsText: r.exclusionsText,
        notesText: r.notesText,
        preferredContactMethod: r.preferredContactMethod,
        status: r.status,
        adminNotes: r.adminNotes ?? "",
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request.", 403);
    }
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = updateReqSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid request update.", 400);

    const existing = await prisma.portfolioRequest.findUnique({ where: { id: parsed.data.id } });
    if (!existing) return jsonError("Request not found.", 404);

    const updated = await prisma.$transaction(async (tx) => {
      const next = await tx.portfolioRequest.update({
        where: { id: existing.id },
        data: {
          status: parsed.data.status,
          ...(parsed.data.adminNotes !== undefined ? { adminNotes: parsed.data.adminNotes } : {}),
        },
      });

      await tx.notification.create({
        data: {
          userId: existing.userId,
          type: "PORTFOLIO_REQUEST_UPDATED",
          title: "Portfolio Studio update",
          body: `Your custom portfolio design request status changed to ${parsed.data.status.replace(/_/g, " ").toLowerCase()}.`,
          actionUrl: "/studio?tab=request",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: "ADMIN_REQUEST_UPDATED",
          entityType: "PortfolioRequest",
          entityId: existing.id,
          metadataJson: { status: parsed.data.status },
        },
      });

      return next;
    });

    return jsonOk({ request: { id: updated.id, status: updated.status } });
  } catch (err) {
    return serverError(err);
  }
}
