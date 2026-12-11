"use client";

import React, { useMemo, useState } from "react";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import {
  calcBudgetBalance,
  calcCompoundingFutureValue,
  calcInflationPurchasingPower,
  calcLoanEmiBreakdown,
} from "@/lib/analytics/finance-math";

export function LessonInteractiveWidget({ type }: { type: string | null }) {
  if (!type) return null;
  if (type === "inflation-simulator" || type === "inflation-erosion") return <InflationWidget />;
  if (type === "compounding-calculator" || type === "compounding") return <CompoundingWidget />;
  if (type === "risk-return-spectrum" || type === "risk-slider") return <RiskSpectrumWidget />;
  if (type === "order-book-visualizer") return <OrderBookWidget />;
  if (type === "loan-emi") return <LoanEmiWidget />;
  if (type === "mini-game-budget") return <BuildABudgetGame />;
  if (type === "mini-game-chart") return <ChartPatternGuesserGame />;
  if (type === "mini-game-crash-survivor") return <CrashSurvivorGame />;
  if (type === "mini-game-risk-spreader") return <RiskSpreaderGame />;
  return null;
}

function InflationWidget() {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(10);

  const realValue = useMemo(
    () => calcInflationPurchasingPower(amount, rate, years),
    [amount, rate, years]
  );

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TermTooltip
          plainLabel="Interactive check: what cash buys later"
          formalTerm="Inflation erosion"
          explanation="Shows what today's saved cash would actually buy in future years if prices keep rising steadily."
          className="text-sm font-medium text-text-primary"
        />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block text-xs text-text-secondary">
          Cash today:{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{amount.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={1000}
            max={100000}
            step={1000}
            value={amount}
            onChange={(e) => setAmount(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Yearly price rise: <strong className="tabular-nums text-text-primary">{rate}%</strong>
          <input
            type="range"
            min={2}
            max={10}
            step={1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Years waiting: <strong className="tabular-nums text-text-primary">{years} yrs</strong>
          <input
            type="range"
            min={1}
            max={25}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
      </div>

      <div className="mt-4 rounded-lg border border-border-subtle bg-bg-surface px-4 py-3 text-sm">
        If left idle in cash, ₹{amount.toLocaleString("en-IN")} in {years} years would only buy as
        much as{" "}
        <strong className="tabular-nums text-loss">₹{realValue.toLocaleString("en-IN")}</strong>{" "}
        buys today.
      </div>
    </div>
  );
}

function CompoundingWidget() {
  const [principal, setPrincipal] = useState(10000);
  const [monthly, setMonthly] = useState(2000);
  const [rate, setRate] = useState(10);
  const [years, setYears] = useState(15);

  const { totalPutIn, compoundedTotal } = useMemo(
    () => calcCompoundingFutureValue(principal, monthly, rate, years),
    [principal, monthly, rate, years]
  );

  const growthOnly = compoundedTotal - totalPutIn;

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <TermTooltip
        plainLabel="Interactive snowball calculator"
        formalTerm="Compounding"
        explanation="Experiment with adding a steady amount each month and watching growth earn growth of its own."
        className="text-sm font-medium text-text-primary"
      />

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <label className="block text-xs text-text-secondary">
          Starting amount:{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{principal.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={0}
            max={100000}
            step={2000}
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Added every month:{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{monthly.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={500}
            max={20000}
            step={500}
            value={monthly}
            onChange={(e) => setMonthly(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Estimated yearly growth:{" "}
          <strong className="tabular-nums text-text-primary">{rate}%</strong>
          <input
            type="range"
            min={4}
            max={15}
            step={1}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Time horizon: <strong className="tabular-nums text-text-primary">{years} years</strong>
          <input
            type="range"
            min={2}
            max={30}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
      </div>

      <div className="mt-4 grid gap-3 rounded-lg border border-border-subtle bg-bg-surface p-4 text-sm sm:grid-cols-3">
        <div>
          <span className="block text-xs text-text-muted">You put in</span>
          <strong className="tabular-nums text-text-primary">
            ₹{totalPutIn.toLocaleString("en-IN")}
          </strong>
        </div>
        <div>
          <span className="block text-xs text-text-muted">Growth earned</span>
          <strong className="tabular-nums text-gain">+₹{growthOnly.toLocaleString("en-IN")}</strong>
        </div>
        <div>
          <span className="block text-xs text-text-muted">Estimated total</span>
          <strong className="tabular-nums text-accent">
            ₹{compoundedTotal.toLocaleString("en-IN")}
          </strong>
        </div>
      </div>
    </div>
  );
}

function RiskSpectrumWidget() {
  const [selected, setSelected] = useState(1);
  const options = [
    {
      label: "Savings account / Cash",
      bumpy: "Very calm",
      typicalReturn: "~3% – 4% a year",
      note: "Safe for next month's bills, but barely keeps pace with rising everyday prices.",
    },
    {
      label: "Steady loan bundles (Bonds)",
      bumpy: "Gentle ripples",
      typicalReturn: "~5% – 7% a year",
      note: "Predictable interest payments that cushion a portfolio during stock dips.",
    },
    {
      label: "Broad stock bundles (ETFs)",
      bumpy: "Moderate bumps",
      typicalReturn: "~9% – 12% long-term average",
      note: "Can drop 15–25% in rough years, yet historically rewards patient 5–10 year holders.",
    },
    {
      label: "Single fast-growing stocks / Crypto",
      bumpy: "Sharp roller-coaster",
      typicalReturn: "Wide range (big gains or sharp drops)",
      note: "Exciting to learn with, which is why spreading your bets and keeping positions reasonable matters.",
    },
  ];

  const current = options[selected] ?? options[0]!;

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <p className="text-sm font-medium text-text-primary">Compare calm vs bumpy investments</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {options.map((opt, idx) => (
          <button
            key={opt.label}
            type="button"
            onClick={() => setSelected(idx)}
            className={`rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
              selected === idx
                ? "border-accent bg-accent-soft text-text-primary font-medium"
                : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong"
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>
      <div className="mt-4 rounded-lg border border-border-subtle bg-bg-surface p-4 text-sm">
        <div className="flex flex-wrap gap-6 text-xs text-text-muted">
          <span>
            Ride: <strong className="text-text-primary">{current.bumpy}</strong>
          </span>
          <span>
            Typical pattern: <strong className="text-text-primary">{current.typicalReturn}</strong>
          </span>
        </div>
        <p className="mt-2 text-text-secondary">{current.note}</p>
      </div>
    </div>
  );
}

function OrderBookWidget() {
  const [orderChoice, setOrderChoice] = useState<"now" | "limit">("now");
  const bids = [
    { price: "₹4,122.00", qty: 18 },
    { price: "₹4,120.50", qty: 40 },
    { price: "₹4,118.00", qty: 75 },
  ];
  const asks = [
    { price: "₹4,125.00", qty: 14 },
    { price: "₹4,126.50", qty: 32 },
    { price: "₹4,129.00", qty: 60 },
  ];

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TermTooltip
          plainLabel="Interactive live line of buyers & sellers"
          formalTerm="Order book"
          explanation="Buyers line up with the highest price they'll pay; sellers line up with the lowest price they'll accept."
          className="text-sm font-medium text-text-primary"
        />
        <div className="flex gap-1 rounded-lg bg-bg-surface p-1 text-xs">
          <button
            type="button"
            onClick={() => setOrderChoice("now")}
            className={`rounded-md px-2.5 py-1 ${
              orderChoice === "now" ? "bg-accent text-accent-contrast" : "text-text-secondary"
            }`}
          >
            Buy now
          </button>
          <button
            type="button"
            onClick={() => setOrderChoice("limit")}
            className={`rounded-md px-2.5 py-1 ${
              orderChoice === "limit" ? "bg-accent text-accent-contrast" : "text-text-secondary"
            }`}
          >
            Buy at ₹4,120
          </button>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-border-subtle bg-bg-surface p-3">
          <p className="text-xs font-medium text-gain">Buyers waiting (Bids)</p>
          <div className="mt-2 space-y-1.5 text-xs tabular-nums">
            {bids.map((b) => (
              <div key={b.price} className="flex justify-between text-text-secondary">
                <span>{b.price}</span>
                <span>{b.qty} shares</span>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-lg border border-border-subtle bg-bg-surface p-3">
          <p className="text-xs font-medium text-loss">Sellers waiting (Asks)</p>
          <div className="mt-2 space-y-1.5 text-xs tabular-nums">
            {asks.map((a) => (
              <div key={a.price} className="flex justify-between text-text-secondary">
                <span>{a.price}</span>
                <span>{a.qty} shares</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <p className="mt-3 text-xs text-text-secondary">
        {orderChoice === "now"
          ? "With 'Buy now' (market order), you match immediately with the lowest seller at ₹4,125.00."
          : "With 'Buy at ₹4,120' (limit order), your order joins the buyers' queue and waits patiently until a seller agrees to ₹4,120."}
      </p>
    </div>
  );
}

function LoanEmiWidget() {
  const [principal, setPrincipal] = useState(500000);
  const [rate, setRate] = useState(10);
  const [years, setYears] = useState(5);

  const res = useMemo(() => calcLoanEmiBreakdown(principal, rate, years), [principal, rate, years]);

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <TermTooltip
        plainLabel="Interactive Loan EMI explorer"
        formalTerm="Loan amortization"
        explanation="Shows how loan tenure and interest rate change your monthly installment and total interest bill."
        className="text-sm font-medium text-text-primary"
      />
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <label className="block text-xs text-text-secondary">
          Loan amount:{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{principal.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={50000}
            max={2000000}
            step={25000}
            value={principal}
            onChange={(e) => setPrincipal(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Interest rate: <strong className="tabular-nums text-text-primary">{rate}%</strong>
          <input
            type="range"
            min={6}
            max={24}
            step={0.5}
            value={rate}
            onChange={(e) => setRate(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block text-xs text-text-secondary">
          Tenure: <strong className="tabular-nums text-text-primary">{years} yrs</strong>
          <input
            type="range"
            min={1}
            max={15}
            step={1}
            value={years}
            onChange={(e) => setYears(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
      </div>
      <div className="mt-4 grid gap-3 rounded-lg border border-border-subtle bg-bg-surface p-4 text-sm sm:grid-cols-3">
        <div>
          <span className="block text-xs text-text-muted">Monthly EMI</span>
          <strong className="tabular-nums text-text-primary">
            ₹{res.monthlyEmi.toLocaleString("en-IN")}
          </strong>
        </div>
        <div>
          <span className="block text-xs text-text-muted">Extra interest paid</span>
          <strong className="tabular-nums text-loss">
            ₹{res.totalInterest.toLocaleString("en-IN")}
          </strong>
        </div>
        <div>
          <span className="block text-xs text-text-muted">Total paid back</span>
          <strong className="tabular-nums text-accent">
            ₹{res.totalPayable.toLocaleString("en-IN")}
          </strong>
        </div>
      </div>
    </div>
  );
}

function BuildABudgetGame() {
  const income = 50000;
  const [essentials, setEssentials] = useState(26000);
  const [lifestyle, setLifestyle] = useState(14000);
  const [future, setFuture] = useState(10000);

  const bal = useMemo(
    () => calcBudgetBalance(income, essentials, lifestyle, future),
    [essentials, lifestyle, future]
  );

  return (
    <div className="space-y-4 rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
      <div className="flex items-center justify-between text-xs">
        <span className="font-medium text-text-primary">
          Mini-game: Build a balanced ₹50,000 household budget
        </span>
        <span
          className={`font-medium tabular-nums ${bal.healthStatus === "balanced" ? "text-gain" : "text-warning"}`}
        >
          Savings rate: {bal.savingsPercent}%
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3 text-xs text-text-secondary">
        <label className="block">
          Essentials (needs):{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{essentials.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={15000}
            max={40000}
            step={1000}
            value={essentials}
            onChange={(e) => setEssentials(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block">
          Lifestyle &amp; sinking fund:{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{lifestyle.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={3000}
            max={25000}
            step={1000}
            value={lifestyle}
            onChange={(e) => setLifestyle(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
        <label className="block">
          Future you (buffer + SIP):{" "}
          <strong className="tabular-nums text-text-primary">
            ₹{future.toLocaleString("en-IN")}
          </strong>
          <input
            type="range"
            min={0}
            max={25000}
            step={1000}
            value={future}
            onChange={(e) => setFuture(Number(e.target.value))}
            className="mt-2 w-full accent-accent"
          />
        </label>
      </div>
      <div className="rounded-lg border border-border-subtle bg-bg-surface px-4 py-3 text-xs">
        {bal.healthStatus === "over" ? (
          <span className="text-loss">
            Overspent by ₹{Math.abs(bal.remaining).toLocaleString("en-IN")} — trim lifestyle choices
            slightly so nothing slips onto debt.
          </span>
        ) : bal.healthStatus === "low-savings" ? (
          <span className="text-warning">
            Under 15% savings rate right now (₹{bal.remaining.toLocaleString("en-IN")} unallocated).
            Push Future You above 15%!
          </span>
        ) : (
          <span className="text-gain">
            Clean balance! Essentials covered, guilt-free lifestyle included, and{" "}
            {bal.savingsPercent}% protecting future you (unallocated: ₹
            {bal.remaining.toLocaleString("en-IN")}).
          </span>
        )}
      </div>
    </div>
  );
}

function ChartPatternGuesserGame() {
  const [round, setRound] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);

  const rounds = [
    {
      label: "Pattern 1 of 3 — Zoomed out 1-year slope",
      path: "M 10 85 L 55 78 L 85 82 L 130 62 L 165 66 L 210 40 L 250 45 L 290 22",
      options: [
        "Steady climb despite small breathing dips",
        "Flat sideways chop",
        "Steep collapse",
      ],
      correct: 0,
      note: "Tiny pullbacks happen along healthy multi-month climbs — zooming out filters short noise.",
    },
    {
      label: "Pattern 2 of 3 — Sideways range",
      path: "M 10 55 L 55 40 L 100 62 L 150 42 L 200 60 L 245 43 L 290 56",
      options: ["Breakout rocket", "Range-bound sideways wait", "Bankruptcy drop"],
      correct: 1,
      note: "Bouncing neatly between a floor and ceiling signals calm consolidation rather than a trend.",
    },
    {
      label: "Pattern 3 of 3 — Sharp drop + calm recovery base",
      path: "M 10 25 L 70 30 L 115 88 L 170 84 L 220 70 L 265 50 L 290 36",
      options: [
        "Panic crash followed by gradual recovery",
        "Completely flat deposit",
        "Guaranteed daily double",
      ],
      correct: 0,
      note: "Wait for volatility to stabilize instead of selling everything right at point 115!",
    },
  ];
  const cur = rounds[round]!;

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-elevated/60 p-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-medium text-text-primary">Mini-game: Guess the chart story</span>
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            setRound((r) => (r + 1) % rounds.length);
          }}
          className="text-accent hover:underline"
        >
          Next pattern
        </button>
      </div>
      <p className="text-text-muted">{cur.label}</p>
      <svg
        viewBox="0 0 300 100"
        className="h-24 w-full rounded-lg border border-border-subtle bg-bg-surface p-2"
      >
        <path
          d={cur.path}
          fill="none"
          stroke="var(--accent-primary)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
      <div className="grid gap-2 sm:grid-cols-3">
        {cur.options.map((opt, idx) => (
          <button
            key={opt}
            type="button"
            onClick={() => setPicked(idx)}
            className={`rounded-lg border px-3 py-2 text-left transition ${
              picked === idx
                ? idx === cur.correct
                  ? "border-gain/50 bg-gain-soft text-text-primary"
                  : "border-loss/50 bg-loss-soft text-text-primary"
                : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong"
            }`}
          >
            {opt}
          </button>
        ))}
      </div>
      {picked !== null ? <p className="text-text-secondary">{cur.note}</p> : null}
    </div>
  );
}

function CrashSurvivorGame() {
  const [step, setStep] = useState(0);
  const [value, setValue] = useState(100000);
  const [decisionNote, setDecisionNote] = useState(
    "You start with ₹1,00,000 invested alongside a safe outside emergency jar. A sudden -25% storm hits!"
  );

  function choose(mode: "panic" | "calm") {
    if (step >= 2) return;
    if (mode === "panic") {
      setValue(75000);
      setDecisionNote(
        "Sold into cash at -25%. When markets bounced back cleanly over the next year, cash stayed frozen at ₹75,000."
      );
      setStep(2);
    } else if (step === 0) {
      setValue(78000);
      setDecisionNote(
        "Month 2: Portfolio reads ₹78,000 on screen, yet your rent & bills rely on your separate bank emergency buffer. Hold steady or rebalance slightly?"
      );
      setStep(1);
    } else {
      setValue(112400);
      setDecisionNote(
        "Rebalanced smoothly while calmer heads kept compounding — recovered past peak cleanly to ₹1,12,400!"
      );
      setStep(2);
    }
  }

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-elevated/60 p-5 text-xs">
      <div className="flex items-center justify-between">
        <span className="font-medium text-text-primary">Mini-game: Survive a market storm</span>
        <span className="tabular-nums font-semibold text-text-primary">
          Value: ₹{value.toLocaleString("en-IN")}
        </span>
      </div>
      <p className="leading-relaxed text-text-secondary">{decisionNote}</p>
      <div className="flex flex-wrap gap-2">
        {step < 2 ? (
          <>
            <button
              type="button"
              onClick={() => choose("calm")}
              className="rounded-lg bg-accent px-3 py-1.5 font-medium text-accent-contrast"
            >
              {step === 0 ? "Hold calmly (emergency jar safe)" : "Rebalance gently back to plan"}
            </button>
            <button
              type="button"
              onClick={() => choose("panic")}
              className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-1.5 text-text-secondary"
            >
              Sell everything to cash right now
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => {
              setStep(0);
              setValue(100000);
              setDecisionNote(
                "You start with ₹1,00,000 invested alongside a safe outside emergency jar. A sudden -25% storm hits!"
              );
            }}
            className="rounded-lg border border-border-subtle bg-bg-surface px-3 py-1.5 text-accent"
          >
            Replay storm simulation
          </button>
        )}
      </div>
    </div>
  );
}

function RiskSpreaderGame() {
  const [singleStockPct, setSingleStockPct] = useState(80);
  const diversifiedPct = 100 - singleStockPct;
  // Illustrative shock: the single airline stock falls -40%, while diversified basket (index+bonds+gold) dips -5%
  const netImpact = -Math.round((singleStockPct * 0.4 + diversifiedPct * 0.05) * 10) / 10;

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-elevated/60 p-5 text-xs">
      <span className="block font-medium text-text-primary">
        Mini-game: Spread the risk (Oil price shock stress test)
      </span>
      <label className="block text-text-secondary">
        Single airline stock share:{" "}
        <strong className="tabular-nums text-text-primary">{singleStockPct}%</strong> · Diversified
        basket (index + bonds + gold):{" "}
        <strong className="tabular-nums text-text-primary">{diversifiedPct}%</strong>
        <input
          type="range"
          min={0}
          max={100}
          step={10}
          value={singleStockPct}
          onChange={(e) => setSingleStockPct(Number(e.target.value))}
          className="mt-2 w-full accent-accent"
        />
      </label>
      <div className="rounded-lg border border-border-subtle bg-bg-surface px-4 py-3">
        If fuel spikes knock that single stock down -40% while diversified holdings dip just -5%,
        total portfolio impact is{" "}
        <strong className={`tabular-nums ${netImpact > -12 ? "text-gain" : "text-loss"}`}>
          {netImpact}%
        </strong>
        .
      </div>
    </div>
  );
}
