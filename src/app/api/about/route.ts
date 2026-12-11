import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { ensureAboutContent } from "@/lib/about";
import { getCurrentUser, verifyRequestOrigin } from "@/lib/auth/session";
import { jsonError, jsonOk, serverError } from "@/lib/api-response";

const feedbackSchema = z.object({
  senderName: z.string().trim().min(2, "Enter your name.").max(80),
  category: z.enum(["General", "Content suggestion", "Report bug", "Say hello"]).default("General"),
  message: z.string().trim().min(6, "Write a short message (at least 6 characters).").max(1500),
});

export async function GET() {
  try {
    const about = await ensureAboutContent();
    return jsonOk({ about });
  } catch (err) {
    return serverError(err);
  }
}

export async function POST(req: NextRequest) {
  try {
    if (!verifyRequestOrigin(req)) {
      return jsonError("Could not verify request.", 403);
    }
    const user = await getCurrentUser();
    const body = await req.json().catch(() => null);
    const parsed = feedbackSchema.safeParse(body);
    if (!parsed.success) {
      return jsonError(parsed.error.issues[0]?.message ?? "Check your message and try again.", 400);
    }

    const saved = await prisma.siteFeedback.create({
      data: {
        userId: user?.id ?? null,
        senderName: parsed.data.senderName,
        category: parsed.data.category,
        message: parsed.data.message,
      },
    });

    return jsonOk(
      {
        ok: true,
        id: saved.id,
        message: "Thank you! Your message has been saved cleanly inside the app.",
      },
      201
    );
  } catch (err) {
    return serverError(err);
  }
}
