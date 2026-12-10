import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireAdminUser } from "@/lib/auth/admin";
import { verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const termSchema = z.object({
  slug: z.string().trim().min(2).max(60),
  term: z.string().trim().min(2).max(80),
  plainLabel: z.string().trim().min(2).max(100),
  shortExplanation: z.string().trim().min(5).max(400),
  exampleText: z.string().trim().min(5).max(400),
  category: z.string().trim().min(2).max(40).default("General"),
});

export async function GET() {
  try {
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const terms = await prisma.glossaryTerm.findMany({ orderBy: { term: "asc" } });
    return jsonOk({ terms });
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
    const parsed = termSchema.safeParse(body);
    if (!parsed.success) return jsonError("Fill out all glossary term fields.", 400);

    const term = await prisma.glossaryTerm.upsert({
      where: { slug: parsed.data.slug },
      update: parsed.data,
      create: parsed.data,
    });

    return jsonOk({ term }, 201);
  } catch (err) {
    return serverError(err);
  }
}

export async function DELETE(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) return jsonError("Could not verify request.", 403);
    const admin = await requireAdminUser();
    if (!admin) return jsonError("Admin access required.", 403);

    const id = req.nextUrl.searchParams.get("id");
    if (!id) return jsonError("Specify a glossary item to delete.", 400);

    await prisma.glossaryTerm.delete({ where: { id } });
    return jsonOk({ ok: true });
  } catch (err) {
    return serverError(err);
  }
}
