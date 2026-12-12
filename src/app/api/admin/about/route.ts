import { NextRequest } from "next/server";
import { FeedbackResolutionStatus, type Prisma } from "@prisma/client";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { ensureAboutContent } from "@/lib/about";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const teamMemberSchema = z.object({
  id: z.string().trim().min(1).max(60),
  name: z.string().trim().min(1).max(80),
  role: z.string().trim().max(140).default(""),
  bio: z.string().trim().max(800).default(""),
  avatarUrl: z.string().trim().max(220_000).default(""),
});

const aboutUpdateSchema = z.object({
  headline: z.string().trim().min(3),
  subheading: z.string().trim().min(5),
  developerName: z.string().trim().min(2),
  affiliation: z.string().trim().min(3),
  originStory: z.string().trim().min(10),
  isStoryApproved: z.boolean(),
  builtNote: z.string().trim().min(5),
  socialLinksJson: z
    .object({
      website: z.string().optional(),
      github: z.string().optional(),
      linkedin: z.string().optional(),
      teamMembers: z.array(teamMemberSchema).max(12).optional(),
    })
    .passthrough()
    .optional(),
});

const resolveFeedbackSchema = z.object({
  kind: z.enum(["LESSON_MISTAKE", "SITE_CONTACT"]),
  id: z.string().min(1),
  status: z.enum(["OPEN", "RESOLVED", "DISMISSED"]),
  note: z.string().max(800).optional(),
});

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const [about, siteFeedbacks, mistakeReports] = await Promise.all([
      ensureAboutContent(),
      prisma.siteFeedback.findMany({ orderBy: { createdAt: "desc" }, take: 50 }),
      prisma.lessonFeedback.findMany({
        where: { type: "REPORT_MISTAKE" },
        orderBy: { createdAt: "desc" },
        include: { lesson: { select: { slug: true, title: true } } },
        take: 50,
      }),
    ]);

    return jsonOk({ about, siteFeedbacks, mistakeReports });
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
    if (body && typeof body === "object" && "kind" in body) {
      const parsedFb = resolveFeedbackSchema.safeParse(body);
      if (!parsedFb.success) return jsonError("Invalid feedback resolution update.", 400);

      if (parsedFb.data.kind === "SITE_CONTACT") {
        await prisma.siteFeedback.update({
          where: { id: parsedFb.data.id },
          data: {
            status: parsedFb.data.status as FeedbackResolutionStatus,
            adminNotes: parsedFb.data.note ?? "",
          },
        });
      } else {
        await prisma.lessonFeedback.update({
          where: { id: parsedFb.data.id },
          data: {
            resolutionStatus: parsedFb.data.status as FeedbackResolutionStatus,
            publicCorrectionNote: parsedFb.data.note ?? null,
            resolvedById: admin.id,
            resolvedAt: new Date(),
          },
        });
      }
      return jsonOk({ ok: true });
    }

    const parsed = aboutUpdateSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check About fields.", 400);
    }

    const updated = await prisma.aboutContent.update({
      where: { id: "default" },
      data: {
        headline: parsed.data.headline,
        subheading: parsed.data.subheading,
        developerName: parsed.data.developerName,
        affiliation: parsed.data.affiliation,
        originStory: parsed.data.originStory,
        isStoryApproved: parsed.data.isStoryApproved,
        builtNote: parsed.data.builtNote,
        ...(parsed.data.socialLinksJson
          ? { socialLinksJson: parsed.data.socialLinksJson as Prisma.InputJsonValue }
          : {}),
        updatedById: admin.id,
      },
    });

    return jsonOk({ about: updated });
  } catch (err) {
    return serverError(err);
  }
}
