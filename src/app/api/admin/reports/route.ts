import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const resolveSchema = z.object({
  reportId: z.string().min(1),
  status: z.enum(["REVIEWED", "DISMISSED", "REMOVED"]),
  resolvedNote: z.string().max(400).optional(),
});

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const reports = await prisma.report.findMany({
      orderBy: { createdAt: "desc" },
      include: {
        reporter: { select: { name: true, email: true } },
      },
      take: 100,
    });

    const enriched = await Promise.all(
      reports.map(async (r) => {
        let targetText = "";
        if (r.targetType === "THREAD") {
          const th = await prisma.thread.findUnique({ where: { id: r.targetId } });
          targetText = th ? `${th.title}: ${th.body}` : "(Deleted thread)";
        } else {
          const cm = await prisma.comment.findUnique({ where: { id: r.targetId } });
          targetText = cm ? cm.body : "(Deleted comment)";
        }
        return {
          id: r.id,
          targetType: r.targetType,
          targetId: r.targetId,
          targetText,
          reason: r.reason,
          status: r.status,
          reporterName: r.reporter.name,
          resolvedNote: r.resolvedNote,
          createdAt: r.createdAt.toISOString(),
        };
      })
    );

    return jsonOk({ reports: enriched });
  } catch (err) {
    return serverError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = resolveSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid report update.", 400);

    const report = await prisma.report.findUnique({ where: { id: parsed.data.reportId } });
    if (!report) return jsonError("Report not found.", 404);

    await prisma.$transaction(async (tx) => {
      await tx.report.update({
        where: { id: report.id },
        data: {
          status: parsed.data.status,
          resolvedById: admin.id,
          resolvedNote: parsed.data.resolvedNote ?? null,
          resolvedAt: new Date(),
        },
      });

      if (parsed.data.status === "REMOVED") {
        if (report.targetType === "THREAD") {
          await tx.thread.updateMany({
            where: { id: report.targetId },
            data: { isHidden: true },
          });
        } else {
          await tx.comment.updateMany({
            where: { id: report.targetId },
            data: { isHidden: true },
          });
        }
      }

      await tx.auditLog.create({
        data: {
          userId: admin.id,
          action: "ADMIN_REPORT_RESOLVED",
          entityType: "Report",
          entityId: report.id,
          metadataJson: { status: parsed.data.status },
        },
      });
    });

    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
