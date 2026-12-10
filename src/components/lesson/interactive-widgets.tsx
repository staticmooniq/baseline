"use client";

import React, { useMemo, useState } from "react";
import { TermTooltip } from "@/components/glossary/term-tooltip";

export function LessonInteractiveWidget({ type }: { type: string | null }) {
  if (!type) return null;
  if (type === "inflation-simulator") return <InflationWidget />;
  if (type === "compounding-calculator") return <CompoundingWidget />;
  if (type === "risk-return-spectrum") return <RiskSpectrumWidget />;
  if (type === "order-book-visualizer") return <OrderBookWidget />;
  return null;
}

function InflationWidget() {
  const [amount, setAmount] = useState(10000);
  const [rate, setRate] = useState(6);
  const [years, setYears] = useState(10);

  const realValue = useMemo(() => {
    return Math.round(amount / Math.pow(1 + rate / 100, years));
  }, [amount, rate, years]);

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

  const { totalPutIn, compoundedTotal } = useMemo(() => {
    const r = rate / 100 / 12;
    const months = years * 12;
    const futurePrincipal = principal * Math.pow(1 + r, months);
    const futureSeries = r > 0 ? monthly * ((Math.pow(1 + r, months) - 1) / r) : monthly * months;
    return {
      totalPutIn: principal + monthly * months,
      compoundedTotal: Math.round(futurePrincipal + futureSeries),
    };
  }, [principal, monthly, rate, years]);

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
