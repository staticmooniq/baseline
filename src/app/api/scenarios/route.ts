import { prisma } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { jsonOk, serverError } from "@/lib/api-response";
import { formatMoney } from "@/lib/money";
import { SupportedCurrency } from "@/lib/brand";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const scenarios = await prisma.scenario.findMany({ orderBy: { createdAt: "asc" } });

    const userPortfolios = user
      ? await prisma.portfolio.findMany({
          where: { userId: user.id, scenarioId: { not: null } },
          include: { holdings: { include: { instrument: true } } },
        })
      : [];

    return jsonOk({
      scenarios: scenarios.map((s) => {
        const frozen = s.frozenDataJson as {
          steps: Array<{ label: string; prices: Record<string, number> }>;
        };
        const run = userPortfolios.find((p) => p.scenarioId === s.id);
        const stepIdx = run ? Math.min(run.scenarioStepIndex, frozen.steps.length - 1) : 0;
        const currentStep = frozen.steps[stepIdx] ?? frozen.steps[0];

        return {
          id: s.id,
          slug: s.slug,
          title: s.title,
          subtitle: s.subtitle,
          description: s.description,
          periodLabel: s.periodLabel,
          currency: s.currency,
          startingCashDisplay: formatMoney(s.startingCashMinor, s.currency as SupportedCurrency),
          totalSteps: frozen.steps.length,
          activeRun: run
            ? {
                portfolioId: run.id,
                stepIndex: stepIdx,
                currentLabel: currentStep?.label ?? "",
                prices: currentStep?.prices ?? {},
                cashDisplay: formatMoney(run.cashBalanceMinor, run.currency as SupportedCurrency),
                cashNumeric: Number(run.cashBalanceMinor) / 100,
                holdings: run.holdings.map((h) => ({
                  symbol: h.instrument.symbol,
                  quantity: Number(h.quantity),
                })),
              }
            : null,
        };
      }),
    });
  } catch (err) {
    return serverError(err);
  }
}
