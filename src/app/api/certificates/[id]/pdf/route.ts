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
      include: { course: { select: { title: true, slug: true } } },
    });

    if (!cert) {
      return jsonError("We couldn't find that certificate.", 404);
    }

    const pdfBytes = await buildCompletionCertificatePdf({
      recipientName: cert.recipientName,
      courseTitle: cert.course.title,
      certificateCode: cert.certificateCode,
      issuedDate: cert.issuedAt,
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="baseline-certificate-${cert.course.slug}.pdf"`,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
