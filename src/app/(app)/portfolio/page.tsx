"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip as RechartsTooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  CandlestickChart,
  Layers,
  MessageCircleQuestion,
  Plus,
  Sparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { AllocationRing, AllocationSlice } from "@/components/charts/allocation-ring";
import { CountUpNumber } from "@/components/motion/primitives";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import { useUiStore } from "@/stores/ui-store";
import {
  ASSET_BUCKET_LABELS,
  AssetBucketKey,
  computeGoalPlan,
  computeSipProjection,
  RebalanceRow,
} from "@/lib/analytics/portfolio-health";
import { cn } from "@/lib/utils";

interface PortfolioSummary {
  id: string;
  name: string;
  styleLabel: string;
  currency: "INR" | "USD";
  isDefault: boolean;
}

interface PortfolioFull {
  portfolio: {
    id: string;
    name: string;
    styleLabel: string;
    currency: "INR" | "USD";
    totalValueNumeric: number;
    totalValueDisplay: string;
    cashDisplay: string;
    investedDisplay: string;
    cashPercent: number;
    dayChangeMinor: string;
    dayChangeDisplay: string;
    dayChangePercent: number;
    totalPnlMinor: string;
    totalPnlDisplay: string;
    totalPnlPercent: number;
    holdings: Array<{
      id: string;
      symbol: string;
      name: string;
      assetType: string;
      sector: string;
      quantity: string;
      avgCostDisplay: string;
      currentPriceDisplay: string;
      marketValueDisplay: string;
      pnlDisplay: string;
      pnlPercent: number;
    }>;
    allocationByAssetType: AllocationSlice[];
    allocationBySector: AllocationSlice[];
    health: {
      volatilityPercent: number;
      volatilityLabel: string;
      maxDrawdownPercent: number;
      sharpeRatio: number;
      diversificationScore: number;
      diversificationLabel: string;
      warnings: string[];
      insights: Array<{ title: string; detail: string; tone: "neutral" | "warning" | "positive" }>;
    };
    benchmarkComparison: {
      label: string;
      points: Array<{ label: string; portfolio: number; benchmark: number }>;
    };
    recentTrades: Array<{
      id: string;
      symbol: string;
      side: string;
      quantity: string;
      priceDisplay: string;
      totalDisplay: string;
      executedAt: string;
    }>;
  };
}

function PortfolioContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const setTutorContext = useUiStore((s) => s.setTutorContext);

  const [selectedPortfolioId, setSelectedPortfolioId] = useState<string>("");
  const [benchmark, setBenchmark] = useState<"^NSEI" | "^BSESN">("^NSEI");
  const [createOpen, setCreateOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newStyle, setNewStyle] = useState("Long-term");
  const [newCurrency, setNewCurrency] = useState<"INR" | "USD">("INR");

  // Tools tabs
  const initialTool = searchParams.get("tab") === "rebalance" ? "rebalance" : "rebalance";
  const [activeTool, setActiveTool] = useState<"rebalance" | "sip" | "goal" | "whatif">(
    initialTool
  );

  // Rebalancer state
  const initialBlueprintId = searchParams.get("blueprintId") ?? "";
  const [selectedBlueprintId, setSelectedBlueprintId] = useState(initialBlueprintId);
  const [customTarget, setCustomTarget] = useState<Record<AssetBucketKey, number>>({
    STOCK: 30,
    ETF: 40,
    BOND: 15,
    COMMODITY: 5,
    CRYPTO_BASICS: 0,
    CASH: 10,
  });
  const [rebalanceRows, setRebalanceRows] = useState<RebalanceRow[] | null>(null);

  // SIP & Goal tools state
  const [sipMonthly, setSipMonthly] = useState(5000);
  const [sipRate, setSipRate] = useState(11);
  const [sipYears, setSipYears] = useState(10);

  const [goalTarget, setGoalTarget] = useState(1500000);
  const [goalYears, setGoalYears] = useState(8);
  const [goalRate, setGoalRate] = useState(10);
  const [goalStart, setGoalStart] = useState(100000);

  const [whatIfDrop, setWhatIfDrop] = useState(20);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const portfoliosListQuery = useQuery<{ portfolios: PortfolioSummary[] }>({
    queryKey: ["portfolios"],
    queryFn: async () => {
      const r = await fetch("/api/portfolios");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const blueprintsQuery = useQuery<{
    blueprints: Array<{ id: string; name: string; targetMix: Record<AssetBucketKey, number> }>;
  }>({
    queryKey: ["blueprints"],
    queryFn: async () => {
      const r = await fetch("/api/studio/blueprints");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  useEffect(() => {
    if (!selectedPortfolioId && meQuery.data?.user?.defaultPortfolioId) {
      setSelectedPortfolioId(meQuery.data.user.defaultPortfolioId);
    }
  }, [meQuery.data, selectedPortfolioId]);

  const portId =
    selectedPortfolioId || (meQuery.data?.user?.defaultPortfolioId as string | undefined);

  const portQuery = useQuery<PortfolioFull>({
    queryKey: ["portfolio", portId, benchmark],
    enabled: Boolean(portId),
    queryFn: async () => {
      const r = await fetch(`/api/portfolios/${portId}?benchmark=${encodeURIComponent(benchmark)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  useEffect(() => {
    if (selectedBlueprintId && blueprintsQuery.data?.blueprints) {
      const bp = blueprintsQuery.data.blueprints.find((b) => b.id === selectedBlueprintId);
      if (bp) {
        setCustomTarget({
          STOCK: bp.targetMix.STOCK ?? 0,
          ETF: bp.targetMix.ETF ?? 0,
          BOND: bp.targetMix.BOND ?? 0,
          COMMODITY: bp.targetMix.COMMODITY ?? 0,
          CRYPTO_BASICS: bp.targetMix.CRYPTO_BASICS ?? 0,
          CASH: bp.targetMix.CASH ?? 0,
        });
      }
    }
  }, [selectedBlueprintId, blueprintsQuery.data]);

  async function runRebalancePreview() {
    if (!portId) return;
    const res = await fetch(`/api/portfolios/${portId}/rebalance-preview`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(
        selectedBlueprintId ? { blueprintId: selectedBlueprintId } : { targetMix: customTarget }
      ),
    });
    if (res.ok) {
      const data = await res.json();
      setRebalanceRows(data.plan.rows);
    }
  }

  async function createPortfolio(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    const res = await fetch("/api/portfolios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: newName,
        styleLabel: newStyle,
        currency: newCurrency,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      setCreateOpen(false);
      setNewName("");
      setSelectedPortfolioId(data.portfolio.id);
      queryClient.invalidateQueries({ queryKey: ["portfolios"] });
    }
  }

  const sipProjection = useMemo(
    () => computeSipProjection(sipMonthly, sipRate, sipYears),
    [sipMonthly, sipRate, sipYears]
  );

  const goalResult = useMemo(
    () => computeGoalPlan(goalTarget, goalYears, goalRate, goalStart),
    [goalTarget, goalYears, goalRate, goalStart]
  );

  if (meQuery.isLoading || portQuery.isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-28 w-full" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-64 w-full" />
        </div>
      </div>
    );
  }

  if (portQuery.isError || !portQuery.data) {
    return (
      <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">
          We couldn&apos;t load your portfolio right now.
        </p>
        <Button size="sm" className="mt-4" onClick={() => portQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const p = portQuery.data.portfolio;
  const isDayPositive = Number(p.dayChangeMinor) >= 0;
  const isTotalPositive = Number(p.totalPnlMinor) >= 0;
  const formatVal = (v: number) =>
    new Intl.NumberFormat(p.currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency: p.currency,
      maximumFractionDigits: 2,
    }).format(v);

  const investedNum = Math.max(0, p.totalValueNumeric * (1 - p.cashPercent / 100));
  const whatIfImpact = Math.round(investedNum * (whatIfDrop / 100));
  const whatIfNewTotal = Math.max(0, p.totalValueNumeric - whatIfImpact);

  return (
    <div className="space-y-8">
      {/* Top Portfolio Switcher + Create */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(portfoliosListQuery.data?.portfolios ?? []).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setSelectedPortfolioId(item.id);
                setRebalanceRows(null);
              }}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                item.id === p.id
                  ? "border-accent bg-accent-soft text-text-primary"
                  : "border-border-subtle bg-bg-surface text-text-secondary hover:border-border-strong"
              )}
            >
              {item.name} · <span className="text-text-muted">{item.styleLabel}</span>
            </button>
          ))}
          <Button variant="secondary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            New portfolio
          </Button>
        </div>

        <Button
          variant="secondary"
          size="sm"
          onClick={() => {
            setTutorContext({ portfolioId: p.id });
            setTutorOpen(true);
          }}
        >
          <MessageCircleQuestion className="h-4 w-4 text-accent" strokeWidth={1.5} />
          Ask Study Guide to review
        </Button>
      </div>

      {/* Main Valuation Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <span className="text-xs text-text-muted">{p.styleLabel} portfolio</span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            {p.name}
          </h1>
          <div className="mt-3 flex flex-wrap items-baseline gap-4">
            <span className="tabular-nums text-3xl font-semibold text-text-primary">
              <CountUpNumber value={p.totalValueNumeric} formatter={formatVal} />
            </span>

            <span
              className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                isDayPositive ? "text-gain" : "text-loss"
              }`}
            >
              {isDayPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {p.dayChangeDisplay} ({p.dayChangePercent > 0 ? "+" : ""}
              {p.dayChangePercent}%) today
            </span>

            <span
              className={`inline-flex items-center gap-1 text-xs font-medium tabular-nums ${
                isTotalPositive ? "text-gain" : "text-loss"
              }`}
            >
              {isTotalPositive ? (
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
              {p.totalPnlDisplay} ({p.totalPnlPercent > 0 ? "+" : ""}
              {p.totalPnlPercent}%) overall
            </span>
          </div>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <Link href="/trade">
            <Button size="sm">
              <CandlestickChart className="h-4 w-4" strokeWidth={1.5} />
              Make a virtual trade
            </Button>
          </Link>
          <Disclaimer />
        </div>
      </div>

      {/* Plain-Language Health Checks */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-text-primary">Portfolio health checks</h2>
          <Disclaimer />
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border-subtle bg-bg-surface p-4">
            <TermTooltip
              plainLabel="Ups and downs"
              formalTerm="Volatility"
              explanation="How bumpy your portfolio ride tends to be based on what you own."
              compact
              className="text-xs text-text-secondary"
            />
            <p className="mt-2 tabular-nums text-lg font-semibold text-text-primary">
              {p.health.volatilityPercent}%
            </p>
            <p className="text-xs text-text-muted">{p.health.volatilityLabel}</p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-surface p-4">
            <TermTooltip
              plainLabel="Biggest drop from peak"
              formalTerm="Max drawdown"
              explanation="Estimated or observed worst dip from a high point before recovering."
              compact
              className="text-xs text-text-secondary"
            />
            <p className="mt-2 tabular-nums text-lg font-semibold text-text-primary">
              -{p.health.maxDrawdownPercent}%
            </p>
            <p className="text-xs text-text-muted">Estimated worst swing</p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-surface p-4">
            <TermTooltip
              plainLabel="Return for risk taken"
              formalTerm="Sharpe ratio"
              explanation="Measures whether your return fairly rewards the bumps you took compared with safe cash."
              compact
              className="text-xs text-text-secondary"
            />
            <p className="mt-2 tabular-nums text-lg font-semibold text-text-primary">
              {p.health.sharpeRatio}
            </p>
            <p className="text-xs text-text-muted">Higher = smoother efficiency</p>
          </div>

          <div className="rounded-xl border border-border-subtle bg-bg-surface p-4">
            <TermTooltip
              plainLabel="How spread out you are"
              formalTerm="Diversification score"
              explanation="Higher scores mean your money isn't trapped in one single stock or industry."
              compact
              className="text-xs text-text-secondary"
            />
            <p className="mt-2 tabular-nums text-lg font-semibold text-text-primary">
              {p.health.diversificationScore} / 100
            </p>
            <p className="text-xs text-text-muted">{p.health.diversificationLabel}</p>
          </div>
        </div>

        {/* Insights & Concentration Warnings */}
        {p.health.insights.length > 0 ? (
          <div className="grid gap-3 md:grid-cols-2">
            {p.health.insights.map((ins) => (
              <div
                key={ins.title}
                className={cn(
                  "flex items-start gap-3 rounded-xl border p-4 text-xs",
                  ins.tone === "warning"
                    ? "border-warning/30 bg-warning-soft"
                    : ins.tone === "positive"
                      ? "border-gain/30 bg-gain-soft"
                      : "border-border-subtle bg-bg-surface"
                )}
              >
                {ins.tone === "warning" ? (
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0 text-warning"
                    strokeWidth={1.5}
                  />
                ) : (
                  <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                )}
                <div>
                  <p className="font-semibold text-text-primary">{ins.title}</p>
                  <p className="mt-1 leading-relaxed text-text-secondary">{ins.detail}</p>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </section>

      {/* Allocation Rings & Benchmark Comparison */}
      <div className="grid gap-6 lg:grid-cols-2">
        <AllocationRing title="Spread across asset types" slices={p.allocationByAssetType} />

        <div className="rounded-xl border border-border-subtle bg-bg-surface p-5 shadow-surface">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TermTooltip
              plainLabel={`Compared with ${p.benchmarkComparison.label}`}
              formalTerm="Benchmark comparison (Base 100)"
              explanation="Shows how your portfolio compares against a standard market scoreboard starting at 100."
              className="text-sm font-medium text-text-primary"
            />
            <div className="flex rounded-lg bg-bg-elevated p-0.5 text-xs">
              {(
                [
                  { id: "^NSEI", label: "Nifty 50" },
                  { id: "^BSESN", label: "BSE Sensex" },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setBenchmark(b.id)}
                  className={cn(
                    "rounded-md px-2.5 py-1 transition-colors",
                    benchmark === b.id
                      ? "bg-bg-surface text-text-primary shadow-surface"
                      : "text-text-secondary"
                  )}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 h-[190px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={p.benchmarkComparison.points}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#707784" }} />
                <YAxis
                  domain={["auto", "auto"]}
                  tick={{ fontSize: 11, fill: "#707784" }}
                  width={36}
                />
                <RechartsTooltip
                  contentStyle={{
                    backgroundColor: "var(--bg-surface)",
                    borderColor: "var(--border-strong)",
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="portfolio"
                  name="Your portfolio"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="benchmark"
                  name={p.benchmarkComparison.label}
                  stroke="#707784"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Portfolio Tools Suite */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-surface">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            <h2 className="text-base font-semibold text-text-primary">
              Planning &amp; balance tools
            </h2>
            <p className="text-xs text-text-secondary">
              Test monthly investing, check what trades balance your mix, or simulate market bumps.
            </p>
          </div>

          <div className="flex flex-wrap gap-1 rounded-lg bg-bg-elevated p-1 text-xs">
            {[
              { id: "rebalance", label: "Rebalancing helper" },
              { id: "sip", label: "Monthly investing (SIP)" },
              { id: "goal", label: "Goal planner" },
              { id: "whatif", label: "What-if test" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTool(t.id as typeof activeTool)}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium transition-colors",
                  activeTool === t.id
                    ? "bg-bg-surface text-text-primary shadow-surface"
                    : "text-text-secondary"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="pt-5">
          {activeTool === "rebalance" ? (
            <div className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div>
                    <label
                      htmlFor="rebalance-blueprint"
                      className="block text-[11px] text-text-muted"
                    >
                      Load target from Portfolio Studio blueprint
                    </label>
                    <select
                      id="rebalance-blueprint"
                      aria-label="Load target from Portfolio Studio blueprint"
                      value={selectedBlueprintId}
                      onChange={(e) => setSelectedBlueprintId(e.target.value)}
                      className="mt-1 h-9 rounded-md border border-border-subtle bg-bg-elevated px-3 text-xs text-text-primary"
                    >
                      <option value="">Custom target mix below</option>
                      {(blueprintsQuery.data?.blueprints ?? []).map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <Button size="sm" onClick={runRebalancePreview}>
                  Show trades needed
                </Button>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
                {(Object.keys(ASSET_BUCKET_LABELS) as AssetBucketKey[]).map((key) => (
                  <label
                    key={key}
                    className="block rounded-lg border border-border-subtle p-2.5 text-xs"
                  >
                    <span className="block truncate text-[11px] text-text-muted">
                      {ASSET_BUCKET_LABELS[key]}
                    </span>
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={customTarget[key]}
                      onChange={(e) => {
                        setSelectedBlueprintId("");
                        setCustomTarget((prev) => ({
                          ...prev,
                          [key]: Number(e.target.value),
                        }));
                      }}
                      className="mt-1 w-full bg-transparent tabular-nums font-medium text-text-primary focus:outline-none"
                    />
                  </label>
                ))}
              </div>

              {rebalanceRows ? (
                <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle">
                  {rebalanceRows.map((row) => (
                    <div
                      key={row.bucket}
                      className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 text-xs"
                    >
                      <div>
                        <span className="font-medium text-text-primary">{row.label}</span>
                        <span className="ml-2 text-text-muted tabular-nums">
                          Now {row.currentPercent}% → Target {row.targetPercent}%
                        </span>
                      </div>
                      <Badge
                        tone={
                          row.actionText.startsWith("Add")
                            ? "accent"
                            : row.actionText.startsWith("Trim")
                              ? "warning"
                              : "gain"
                        }
                      >
                        {row.actionText}
                      </Badge>
                    </div>
                  ))}
                </div>
              ) : null}
            </div>
          ) : null}

          {activeTool === "sip" ? (
            <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
              <div className="space-y-4 text-xs">
                <label className="block text-text-secondary">
                  Monthly virtual investment:{" "}
                  <strong className="tabular-nums text-text-primary">
                    {formatVal(sipMonthly)}
                  </strong>
                  <input
                    type="range"
                    min={500}
                    max={50000}
                    step={500}
                    value={sipMonthly}
                    onChange={(e) => setSipMonthly(Number(e.target.value))}
                    className="mt-1.5 w-full accent-accent"
                  />
                </label>
                <label className="block text-text-secondary">
                  Estimated yearly growth:{" "}
                  <strong className="tabular-nums text-text-primary">{sipRate}%</strong>
                  <input
                    type="range"
                    min={4}
                    max={16}
                    step={1}
                    value={sipRate}
                    onChange={(e) => setSipRate(Number(e.target.value))}
                    className="mt-1.5 w-full accent-accent"
                  />
                </label>
                <label className="block text-text-secondary">
                  Time horizon:{" "}
                  <strong className="tabular-nums text-text-primary">{sipYears} years</strong>
                  <input
                    type="range"
                    min={2}
                    max={30}
                    step={1}
                    value={sipYears}
                    onChange={(e) => setSipYears(Number(e.target.value))}
                    className="mt-1.5 w-full accent-accent"
                  />
                </label>
                <div className="grid grid-cols-3 gap-2 rounded-xl bg-bg-elevated p-3 tabular-nums">
                  <div>
                    <span className="block text-[10px] text-text-muted">Put in</span>
                    <strong>{formatVal(sipProjection.totalInvested)}</strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-text-muted">Growth</span>
                    <strong className="text-gain">
                      +{formatVal(sipProjection.estimatedGrowth)}
                    </strong>
                  </div>
                  <div>
                    <span className="block text-[10px] text-text-muted">Total</span>
                    <strong className="text-accent">
                      {formatVal(sipProjection.estimatedTotal)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="h-[220px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={sipProjection.points}>
                    <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                    <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#707784" }} />
                    <YAxis tick={{ fontSize: 11, fill: "#707784" }} width={56} />
                    <RechartsTooltip
                      contentStyle={{
                        backgroundColor: "var(--bg-surface)",
                        borderColor: "var(--border-strong)",
                        fontSize: "12px",
                        borderRadius: "8px",
                      }}
                    />
                    <Area
                      type="monotone"
                      dataKey="total"
                      name="Estimated value"
                      stroke="#3b82f6"
                      fill="rgba(59,130,246,0.22)"
                    />
                    <Area
                      type="monotone"
                      dataKey="invested"
                      name="Total put in"
                      stroke="#707784"
                      fill="rgba(112,119,132,0.16)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>
          ) : null}

          {activeTool === "goal" ? (
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-3 text-xs">
                <label className="block text-text-secondary">
                  Goal amount ({p.currency})
                  <Input
                    type="number"
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value) || 0)}
                    className="mt-1 tabular-nums"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-text-secondary">
                    Years to goal
                    <Input
                      type="number"
                      min={1}
                      max={40}
                      value={goalYears}
                      onChange={(e) => setGoalYears(Math.max(1, Number(e.target.value)))}
                      className="mt-1 tabular-nums"
                    />
                  </label>
                  <label className="block text-text-secondary">
                    Expected growth %/yr
                    <Input
                      type="number"
                      min={1}
                      max={20}
                      value={goalRate}
                      onChange={(e) => setGoalRate(Math.max(1, Number(e.target.value)))}
                      className="mt-1 tabular-nums"
                    />
                  </label>
                </div>
                <label className="block text-text-secondary">
                  Starting amount ({p.currency})
                  <Input
                    type="number"
                    min={0}
                    value={goalStart}
                    onChange={(e) => setGoalStart(Math.max(0, Number(e.target.value)))}
                    className="mt-1 tabular-nums"
                  />
                </label>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-border-subtle bg-bg-elevated/60 p-5">
                <span className="text-xs text-text-muted">Monthly amount needed</span>
                <p className="mt-1 tabular-nums text-3xl font-semibold text-accent">
                  {formatVal(goalResult.monthlyNeeded)}
                  <span className="text-sm font-normal text-text-muted"> / month</span>
                </p>
                <p className="mt-2 text-xs leading-relaxed text-text-secondary">
                  Your starting amount could grow to about{" "}
                  {formatVal(goalResult.projectedStartingGrowth)} over {goalYears} years at{" "}
                  {goalRate}% a year. Adding {formatVal(goalResult.monthlyNeeded)} monthly bridges
                  the rest.
                </p>
              </div>
            </div>
          ) : null}

          {activeTool === "whatif" ? (
            <div className="space-y-4">
              <label className="block max-w-md text-xs text-text-secondary">
                What if markets drop by{" "}
                <strong className="tabular-nums text-loss">{whatIfDrop}%</strong> tomorrow?
                <input
                  type="range"
                  min={5}
                  max={50}
                  step={5}
                  value={whatIfDrop}
                  onChange={(e) => setWhatIfDrop(Number(e.target.value))}
                  className="mt-2 w-full accent-accent"
                />
              </label>
              <div className="grid gap-4 sm:grid-cols-3 text-xs">
                <div className="rounded-xl bg-bg-elevated/60 p-4">
                  <span className="text-text-muted">Current value</span>
                  <p className="mt-1 tabular-nums text-base font-semibold text-text-primary">
                    {p.totalValueDisplay}
                  </p>
                </div>
                <div className="rounded-xl bg-bg-elevated/60 p-4">
                  <span className="text-text-muted">Estimated dip on invested money</span>
                  <p className="mt-1 tabular-nums text-base font-semibold text-loss">
                    -{formatVal(whatIfImpact)}
                  </p>
                </div>
                <div className="rounded-xl bg-bg-elevated/60 p-4">
                  <span className="text-text-muted">Virtual cash stays untouched</span>
                  <p className="mt-1 tabular-nums text-base font-semibold text-text-primary">
                    New total ~{formatVal(whatIfNewTotal)}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Tasteful Portfolio Studio CTA */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-accent/25 bg-accent-soft/40 p-6">
        <div className="max-w-xl">
          <div className="flex items-center gap-2 text-xs font-medium text-accent">
            <Layers className="h-4 w-4" strokeWidth={1.5} />
            Portfolio Studio
          </div>
          <h2 className="mt-1.5 text-lg font-semibold text-text-primary">
            Skip the guesswork. We&apos;ll build it for you.
          </h2>
          <p className="mt-1 text-sm text-text-secondary">
            Tell us what you want. Our team designs a portfolio around you.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/studio">
            <Button variant="secondary" size="sm">
              Build my ideal blueprint
            </Button>
          </Link>
          <Link href="/studio?tab=request">
            <Button size="sm">
              Request custom design
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </Link>
        </div>
      </section>

      {/* Holdings Table */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-surface">
        <h2 className="text-base font-semibold text-text-primary">What you hold</h2>

        {p.holdings.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm text-text-secondary">
              Your portfolio is all virtual cash right now.
            </p>
            <p className="mt-1 text-xs text-text-muted">
              Pick a company or broad bundle in Trade to see your allocation and health checks
              adapt.
            </p>
            <Link href="/trade">
              <Button size="sm" className="mt-4">
                Browse companies &amp; funds
              </Button>
            </Link>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2.5 pr-4 font-medium">Asset</th>
                  <th className="py-2.5 pr-4 font-medium">Qty</th>
                  <th className="py-2.5 pr-4 font-medium">Avg buy cost</th>
                  <th className="py-2.5 pr-4 font-medium">Live price</th>
                  <th className="py-2.5 pr-4 font-medium">Current value</th>
                  <th className="py-2.5 text-right font-medium">Profit / Loss</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {p.holdings.map((h) => {
                  const pos = h.pnlPercent >= 0;
                  return (
                    <tr key={h.id}>
                      <td className="py-3 pr-4">
                        <Link
                          href={`/trade?symbol=${encodeURIComponent(h.symbol)}`}
                          className="font-medium text-text-primary hover:text-accent"
                        >
                          {h.symbol}
                        </Link>
                        <div className="text-[11px] text-text-muted">{h.name}</div>
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-text-primary">{h.quantity}</td>
                      <td className="py-3 pr-4 tabular-nums text-text-secondary">
                        {h.avgCostDisplay}
                      </td>
                      <td className="py-3 pr-4 tabular-nums text-text-primary">
                        {h.currentPriceDisplay}
                      </td>
                      <td className="py-3 pr-4 tabular-nums font-medium text-text-primary">
                        {h.marketValueDisplay}
                      </td>
                      <td className="py-3 text-right tabular-nums">
                        <span
                          className={`inline-flex items-center gap-0.5 font-medium ${
                            pos ? "text-gain" : "text-loss"
                          }`}
                        >
                          {pos ? (
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                          )}
                          {h.pnlDisplay} ({pos ? "+" : ""}
                          {h.pnlPercent}%)
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Recent Trades + Journal Link */}
      <section className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-surface">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-text-primary">Recent completed trades</h2>
          <div className="flex gap-3 text-xs">
            <Link href="/journal" className="text-accent hover:underline">
              Open Trade Journal
            </Link>
            <Link href="/trade" className="text-text-secondary hover:text-text-primary">
              Full order history
            </Link>
          </div>
        </div>

        {p.recentTrades.length === 0 ? (
          <p className="mt-3 text-xs text-text-muted">
            No completed trades yet. Your filled buy and sell orders will appear here.
          </p>
        ) : (
          <div className="mt-3 divide-y divide-border-subtle text-xs">
            {p.recentTrades.slice(0, 8).map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-4 py-2.5">
                <div>
                  <span className="font-medium text-text-primary">
                    {t.side === "BUY" ? "Bought" : "Sold"} {t.quantity} {t.symbol}
                  </span>
                  <span className="ml-2 text-text-muted">at {t.priceDisplay}</span>
                </div>
                <div className="tabular-nums text-right">
                  <span className="font-medium text-text-primary">{t.totalDisplay}</span>
                  <span className="ml-2 text-text-muted">
                    {new Date(t.executedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Create Portfolio Modal */}
      <Modal
        open={createOpen}
        onOpenChange={setCreateOpen}
        title="Create a new practice portfolio"
        description="Test a separate strategy like Aggressive growth or Calm dividend."
      >
        <form onSubmit={createPortfolio} className="space-y-4">
          <div>
            <label className="block text-xs text-text-secondary">Portfolio name</label>
            <Input
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Long-term index lab"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Style label</label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {["Long-term", "Balanced", "Aggressive", "Dividend"].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setNewStyle(st)}
                  className={cn(
                    "rounded-full border px-3 py-1 text-xs",
                    newStyle === st
                      ? "border-accent bg-accent-soft text-text-primary font-medium"
                      : "border-border-subtle text-text-secondary"
                  )}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="block text-xs text-text-secondary">Currency</label>
            <div className="mt-1.5 grid grid-cols-2 gap-2">
              {(["INR", "USD"] as const).map((cur) => (
                <button
                  key={cur}
                  type="button"
                  onClick={() => setNewCurrency(cur)}
                  className={cn(
                    "rounded-lg border p-2.5 text-left text-xs",
                    newCurrency === cur
                      ? "border-accent bg-accent-soft text-text-primary font-medium"
                      : "border-border-subtle text-text-secondary"
                  )}
                >
                  {cur === "INR" ? "₹10,00,000 (INR)" : "$100,000 (USD)"}
                </button>
              ))}
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Create portfolio
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export default function PortfolioPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <PortfolioContent />
    </Suspense>
  );
}
