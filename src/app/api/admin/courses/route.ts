import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const createCourseSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  title: z.string().trim().min(3).max(120),
  subtitle: z.string().trim().min(3).max(240),
  description: z.string().trim().min(5).max(800),
  estimatedMinutes: z.number().int().min(5).max(300).default(30),
  status: z.enum(["DRAFT", "PUBLISHED"]).default("DRAFT"),
});

const patchCourseSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  title: z.string().trim().min(3).max(120).optional(),
  subtitle: z.string().trim().min(3).max(240).optional(),
});

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const courses = await prisma.course.findMany({
      orderBy: { orderIndex: "asc" },
      include: {
        modules: {
          orderBy: { orderIndex: "asc" },
          include: {
            lessons: {
              orderBy: { orderIndex: "asc" },
              select: { id: true, slug: true, title: true, status: true },
            },
          },
        },
        quizzes: { select: { id: true, title: true, passPercentage: true } },
      },
    });

    return jsonOk({ courses });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = createCourseSchema.safeParse(body);
    if (!parsed.success) return jsonError("Check course fields and try again.", 400);

    const count = await prisma.course.count();
    const created = await prisma.course.create({
      data: {
        ...parsed.data,
        orderIndex: count + 1,
        difficulty: "BEGINNER",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: admin.id,
        action: "ADMIN_COURSE_CREATED",
        entityType: "Course",
        entityId: created.id,
        metadataJson: { slug: created.slug },
      },
    });

    return jsonOk({ course: created }, 201);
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
    const parsed = patchCourseSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid course update.", 400);

    const updated = await prisma.course.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
        ...(parsed.data.subtitle !== undefined ? { subtitle: parsed.data.subtitle } : {}),
      },
    });

    return jsonOk({ course: updated });
  } catch (err) {
    return serverError(err);
  }
}
