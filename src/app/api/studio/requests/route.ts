import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { formatMoney, toMinor } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";
import { portfolioRequestSchema } from "@/lib/validators/schemas";

const STATUS_LABELS: Record<string, string> = {
  DRAFT: "Draft",
  WAITING_FOR_PAYMENT: "Waiting for payment",
  IN_PROGRESS: "In progress",
  DELIVERED: "Delivered",
};

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in to see your requests.", 401);

    const requests = await prisma.portfolioRequest.findMany({
      where: { userId: user.id },
      include: { blueprint: { select: { name: true } } },
      orderBy: { createdAt: "desc" },
    });

    return jsonOk({
      requests: requests.map((r) => ({
        id: r.id,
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
        statusLabel: STATUS_LABELS[r.status] ?? r.status,
        pricePlaceholderText: r.pricePlaceholderText,
        createdAt: r.createdAt.toISOString(),
      })),
    });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const body = await req.json().catch(() => null);
    const parsed = portfolioRequestSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your request form details.", 400);
    }

    const d = parsed.data;
    const created = await prisma.portfolioRequest.create({
      data: {
        userId: user.id,
        blueprintId: d.blueprintId ?? null,
        goal: d.goal,
        timeHorizonYears: d.timeHorizonYears,
        riskComfort: d.riskComfort,
        startingAmountMinor: toMinor(d.startingAmountDisplay),
        currency: d.currency,
        preferencesText: d.preferencesText,
        exclusionsText: d.exclusionsText,
        notesText: d.notesText,
        preferredContactMethod: d.preferredContactMethod,
        status: "DRAFT",
        pricePlaceholderText: "Price shown at launch",
      },
    });

    return jsonOk(
      {
        request: {
          id: created.id,
          status: created.status,
          statusLabel: STATUS_LABELS[created.status],
          pricePlaceholderText: created.pricePlaceholderText,
        },
      },
      201
    );
  } catch (err) {
    return serverError(err);
  }
}
