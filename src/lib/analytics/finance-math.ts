/**
 * Shared, unit-tested personal-finance formulas used across lessons, calculators, and widgets.
 * Pure functions with zero network or side-effect dependencies.
 */

export function calcInflationPurchasingPower(
  amountToday: number,
  annualInflationPercent: number,
  years: number
): number {
  if (amountToday <= 0 || years < 0) return 0;
  const r = Math.max(-50, annualInflationPercent) / 100;
  return Math.round(amountToday / Math.pow(1 + r, years));
}

export function calcCompoundingFutureValue(
  principal: number,
  monthlyContribution: number,
  annualReturnPercent: number,
  years: number
): { totalPutIn: number; compoundedTotal: number; growthEarned: number } {
  const safePrincipal = Math.max(0, principal);
  const safeMonthly = Math.max(0, monthlyContribution);
  const safeYears = Math.max(0, years);
  const months = safeYears * 12;
  const r = annualReturnPercent / 100 / 12;

  const totalPutIn = Math.round(safePrincipal + safeMonthly * months);
  if (months === 0) {
    return { totalPutIn, compoundedTotal: totalPutIn, growthEarned: 0 };
  }

  const futurePrincipal = safePrincipal * Math.pow(1 + r, months);
  const futureSeries =
    Math.abs(r) > 1e-8 ? safeMonthly * ((Math.pow(1 + r, months) - 1) / r) : safeMonthly * months;
  const compoundedTotal = Math.round(futurePrincipal + futureSeries);

  return {
    totalPutIn,
    compoundedTotal,
    growthEarned: Math.max(0, compoundedTotal - totalPutIn),
  };
}

export function calcLoanEmiBreakdown(
  principal: number,
  annualInterestPercent: number,
  tenureYears: number
): {
  monthlyEmi: number;
  totalPayable: number;
  totalInterest: number;
} {
  const p = Math.max(0, principal);
  const n = Math.max(1, Math.round(tenureYears * 12));
  const r = Math.max(0, annualInterestPercent) / 100 / 12;

  if (p === 0) {
    return { monthlyEmi: 0, totalPayable: 0, totalInterest: 0 };
  }

  if (r === 0) {
    const emi = Math.round(p / n);
    return { monthlyEmi: emi, totalPayable: Math.round(p), totalInterest: 0 };
  }

  const factor = Math.pow(1 + r, n);
  const exactEmi = (p * r * factor) / (factor - 1);
  const monthlyEmi = Math.round(exactEmi);
  const totalPayable = Math.round(exactEmi * n);
  const totalInterest = Math.max(0, totalPayable - Math.round(p));

  return { monthlyEmi, totalPayable, totalInterest };
}

export function calcBudgetBalance(
  income: number,
  essentials: number,
  lifestyle: number,
  futureSavings: number
): {
  allocated: number;
  remaining: number;
  savingsPercent: number;
  healthStatus: "balanced" | "over" | "low-savings";
} {
  const safeIncome = Math.max(1, income);
  const allocated = essentials + lifestyle + futureSavings;
  const remaining = income - allocated;
  const savingsPercent = Math.round((futureSavings / safeIncome) * 100);

  if (remaining < 0) {
    return { allocated, remaining, savingsPercent, healthStatus: "over" };
  }
  if (savingsPercent < 15) {
    return { allocated, remaining, savingsPercent, healthStatus: "low-savings" };
  }
  return { allocated, remaining, savingsPercent, healthStatus: "balanced" };
}
