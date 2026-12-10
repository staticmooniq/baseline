import { NextRequest } from "next/server";
import { prisma } from "@/lib/db";
import { jsonOk, serverError } from "@/lib/api-response";

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";
    const terms = await prisma.glossaryTerm.findMany({
      where: q
        ? {
            OR: [
              { term: { contains: q, mode: "insensitive" } },
              { plainLabel: { contains: q, mode: "insensitive" } },
              { shortExplanation: { contains: q, mode: "insensitive" } },
            ],
          }
        : undefined,
      orderBy: { term: "asc" },
    });
    return jsonOk({ terms });
  } catch (err) {
    return serverError(err);
  }
}
