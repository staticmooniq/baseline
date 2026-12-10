import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";
import { getPaymentProvider } from "@/lib/payments/provider";
import { SupportedCurrency } from "@/lib/brand";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("We couldn't verify this request. Refresh and try again.", 403);
    }
    const user = await getCurrentUser();
    if (!user) return jsonError("Please sign in first.", 401);

    const { id } = await context.params;
    const requestRecord = await prisma.portfolioRequest.findFirst({
      where: { id, userId: user.id },
    });
    if (!requestRecord) return jsonError("We couldn't find that request.", 404);

    const paymentProvider = getPaymentProvider();
    const paymentResult = await paymentProvider.initiatePortfolioBuildPayment({
      userId: user.id,
      requestId: requestRecord.id,
      currency: requestRecord.currency as SupportedCurrency,
    });

    await prisma.$transaction(async (tx) => {
      if (requestRecord.status === "DRAFT") {
        await tx.portfolioRequest.update({
          where: { id: requestRecord.id },
          data: { status: "WAITING_FOR_PAYMENT" },
        });
      }

      await tx.notification.create({
        data: {
          userId: user.id,
          type: "PORTFOLIO_REQUEST_SAVED",
          title: "Portfolio build request saved",
          body: "Your virtual portfolio design request is saved under My requests while payments are being built.",
          actionUrl: "/studio?tab=requests",
        },
      });

      await tx.auditLog.create({
        data: {
          userId: user.id,
          action: "PORTFOLIO_REQUEST_PAYMENT_STUB",
          entityType: "PortfolioRequest",
          entityId: requestRecord.id,
          metadataJson: { status: "WAITING_FOR_PAYMENT", provider: paymentProvider.name },
        },
      });
    });

    return jsonOk({
      status: paymentResult.status,
      message: paymentResult.message,
      requestStatus: "WAITING_FOR_PAYMENT",
    });
  } catch (err) {
    return serverError(err);
  }
}
