import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonError, serverError } from "@/lib/api-response";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return jsonError("Please sign in to export your data.", 401);
    }

    const fullData = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        createdAt: true,
        profile: true,
        lessonProgress: true,
        quizAttempts: true,
        portfolios: {
          include: {
            holdings: true,
            orders: true,
            trades: true,
          },
        },
      },
    });

    const jsonString = JSON.stringify(
      fullData,
      (_k, v) => (typeof v === "bigint" ? v.toString() : v),
      2
    );

    return new NextResponse(jsonString, {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="idkstock-my-data.json"`,
      },
    });
  } catch (err) {
    return serverError(err);
  }
}
