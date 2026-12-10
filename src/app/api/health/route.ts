import { prisma } from "@/lib/db";
import { jsonOk } from "@/lib/api-response";
import { getMarketDataProvider } from "@/lib/market/provider";

export async function GET() {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const provider = getMarketDataProvider();
    return jsonOk({
      ok: true,
      database: "connected",
      marketProvider: provider.name,
      googleAuthEnabled: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
    });
  } catch (err) {
    console.error("[Health Check Error]", err);
    return jsonOk({ ok: false, database: "unreachable" }, 503);
  }
}
