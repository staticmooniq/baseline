import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const createModuleOrLessonSchema = z.object({
  kind: z.enum(["module", "lesson"]),
  courseId: z.string().optional(),
  moduleId: z.string().optional(),
  slug: z.string().trim().min(2).max(80).optional(),
  title: z.string().trim().min(3).max(140),
  summaryOrDescription: z.string().trim().min(4).max(500),
  bodyText: z.string().max(4000).optional(),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
});

const patchLessonSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["DRAFT", "PUBLISHED"]).optional(),
  title: z.string().trim().min(3).max(140).optional(),
});

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const body = await req.json().catch(() => null);
    const parsed = createModuleOrLessonSchema.safeParse(body);
    if (!parsed.success) return jsonError("Check the lesson or module details.", 400);

    const d = parsed.data;
    if (d.kind === "module") {
      if (!d.courseId) return jsonError("Choose a course first.", 400);
      const count = await prisma.module.count({ where: { courseId: d.courseId } });
      const mod = await prisma.module.create({
        data: {
          courseId: d.courseId,
          title: d.title,
          description: d.summaryOrDescription,
          orderIndex: count + 1,
        },
      });
      return jsonOk({ module: mod }, 201);
    }

    if (!d.moduleId || !d.slug) return jsonError("Choose a module and URL slug.", 400);
    const count = await prisma.lesson.count({ where: { moduleId: d.moduleId } });
    const lesson = await prisma.lesson.create({
      data: {
        moduleId: d.moduleId,
        slug: d.slug,
        title: d.title,
        summary: d.summaryOrDescription,
        contentJson: {
          sections: [
            {
              heading: d.title,
              body: d.bodyText?.trim() || d.summaryOrDescription,
            },
          ],
        },
        keyTakeaways: [d.summaryOrDescription],
        orderIndex: count + 1,
        status: d.status ?? "PUBLISHED",
      },
    });
    return jsonOk({ lesson }, 201);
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
    const parsed = patchLessonSchema.safeParse(body);
    if (!parsed.success) return jsonError("Invalid lesson update.", 400);

    const updated = await prisma.lesson.update({
      where: { id: parsed.data.id },
      data: {
        ...(parsed.data.status !== undefined ? { status: parsed.data.status } : {}),
        ...(parsed.data.title !== undefined ? { title: parsed.data.title } : {}),
      },
    });
    return jsonOk({ lesson: updated });
  } catch (err) {
    return serverError(err);
  }
}
