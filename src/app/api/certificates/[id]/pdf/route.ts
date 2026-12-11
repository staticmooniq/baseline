import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, serverError } from "@/lib/api-response";
import { buildCompletionCertificatePdf } from "@/lib/certificates/pdf";

export async function GET(_req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Sign in to download your certificate.", 401);
    }

    const { id } = await context.params;
    const cert = await prisma.certificate.findFirst({
      where: { id, userId: user.id },
      include: {
        course: { select: { title: true, slug: true } },
        track: { select: { title: true, slug: true } },
      },
    });

    if (!cert) {
      return jsonError("We couldn't find that certificate.", 404);
    }

    const parentTitle = cert.course?.title ?? cert.track?.title ?? "Learning Track";
    const parentSlug = cert.course?.slug ?? cert.track?.slug ?? "track";

    const pdfBytes = await buildCompletionCertificatePdf({
      recipientName: cert.recipientName,
      courseTitle: parentTitle,
      certificateCode: cert.certificateCode,
      issuedDate: cert.issuedAt,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="baseline-certificate-${parentSlug}.pdf"`,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
