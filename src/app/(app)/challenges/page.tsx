"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowRight, History, Play, RotateCcw, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { TermTooltip } from "@/components/glossary/term-tooltip";
import { Disclaimer } from "@/components/disclaimer";
import { cn } from "@/lib/utils";

interface ChallengeItem {
  id: string;
  title: string;
  description: string;
  status: string;
  startingCashDisplay: string;
  joined: boolean;
  myPortfolioId: string | null;
  entries: Array<{
    rank: number;
    userId: string;
    name: string;
    returnPercent: number;
    riskAdjustedScore: number;
    maxDrawdownPercent: number;
  }>;
}

interface ScenarioItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  periodLabel: string;
  currency: "INR" | "USD";
  startingCashDisplay: string;
  totalSteps: number;
  activeRun: {
    portfolioId: string;
    stepIndex: number;
    currentLabel: string;
    prices: Record<string, number>;
    cashDisplay: string;
    cashNumeric: number;
    holdings: Array<{ symbol: string; quantity: number }>;
  } | null;
}

export default function ChallengesPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"scenarios" | "weekly">("scenarios");
  const [stepMsg, setStepMsg] = useState<string | null>(null);

  const challengesQuery = useQuery<{ challenges: ChallengeItem[] }>({
    queryKey: ["challenges"],
    queryFn: async () => {
      const r = await fetch("/api/challenges");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const scenariosQuery = useQuery<{ scenarios: ScenarioItem[] }>({
    queryKey: ["scenarios"],
    queryFn: async () => {
      const r = await fetch("/api/scenarios");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function joinChallenge(challengeId: string) {
    await fetch("/api/challenges", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ challengeId }),
    });
    queryClient.invalidateQueries({ queryKey: ["challenges"] });
  }

  async function startScenario(id: string) {
    setStepMsg(null);
    await fetch(`/api/scenarios/${id}/start`, { method: "POST" });
    queryClient.invalidateQueries({ queryKey: ["scenarios"] });
  }

  async function scenarioAction(
    id: string,
    payload: { action: "ADVANCE" | "BUY" | "SELL"; symbol?: string; quantity?: number }
  ) {
    setStepMsg(null);
    const res = await fetch(`/api/scenarios/${id}/step`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setStepMsg(data.error ?? "Could not complete action.");
    }
    queryClient.invalidateQueries({ queryKey: ["scenarios"] });
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Challenges &amp; Historical Scenarios
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Practise through famous past market crashes and booms, or join weekly risk-adjusted
            challenges.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex rounded-lg border border-border-subtle bg-bg-surface p-1 text-xs">
            <button
              type="button"
              onClick={() => setTab("scenarios")}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium transition-colors",
                tab === "scenarios"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary"
              )}
            >
              Historical scenarios (3)
            </button>
            <button
              type="button"
              onClick={() => setTab("weekly")}
              className={cn(
                "rounded-md px-3 py-1.5 font-medium transition-colors",
                tab === "weekly"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary"
              )}
            >
              Weekly challenge
            </button>
          </div>
          <Disclaimer />
        </div>
      </div>

      {stepMsg ? (
        <div className="rounded-lg border border-loss/30 bg-loss-soft px-4 py-2.5 text-xs text-loss">
          {stepMsg}
        </div>
      ) : null}

      {tab === "scenarios" ? (
        scenariosQuery.isLoading ? (
          <Skeleton className="h-64 w-full" />
        ) : scenariosQuery.isError ? (
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs">
            <p className="text-text-secondary">
              Couldn&apos;t load historical scenarios right now.
            </p>
            <Button size="sm" className="mt-3" onClick={() => scenariosQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : (scenariosQuery.data?.scenarios ?? []).length === 0 ? (
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs text-text-muted">
            No historical scenarios are ready yet. Check back soon or try the weekly challenge.
          </div>
        ) : (
          <div className="space-y-6">
            {(scenariosQuery.data?.scenarios ?? []).map((sc) => {
              const run = sc.activeRun;
              const curSym = sc.currency === "USD" ? "$" : "₹";
              const holdingsValue = run
                ? run.holdings.reduce((sum, h) => sum + h.quantity * (run.prices[h.symbol] ?? 0), 0)
                : 0;
              const totalEst = run ? run.cashNumeric + holdingsValue : 0;

              return (
                <div
                  key={sc.id}
                  className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="max-w-2xl">
                      <div className="flex items-center gap-2 text-xs text-accent">
                        <History className="h-4 w-4" strokeWidth={1.5} />
                        <span>{sc.periodLabel}</span>
                        <Badge>{sc.startingCashDisplay} sandbox</Badge>
                      </div>
                      <h2 className="mt-2 text-lg font-semibold text-text-primary">{sc.title}</h2>
                      <p className="mt-1 text-sm text-text-secondary">{sc.description}</p>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant={run ? "secondary" : "primary"}
                        onClick={() => startScenario(sc.id)}
                      >
                        {run ? (
                          <>
                            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                            Restart replay
                          </>
                        ) : (
                          <>
                            <Play className="h-3.5 w-3.5" strokeWidth={1.5} />
                            Start replay
                          </>
                        )}
                      </Button>
                    </div>
                  </div>

                  {run ? (
                    <div className="mt-5 space-y-4 border-t border-border-subtle pt-5">
                      <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex flex-wrap items-center gap-4 text-xs">
                          <Badge tone="accent">
                            Checkpoint {run.stepIndex + 1} / {sc.totalSteps}: {run.currentLabel}
                          </Badge>
                          <span className="tabular-nums text-text-secondary">
                            Cash: <strong className="text-text-primary">{run.cashDisplay}</strong>
                          </span>
                          <span className="tabular-nums text-text-secondary">
                            Total:{" "}
                            <strong className="text-text-primary">
                              {curSym}
                              {totalEst.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                            </strong>
                          </span>
                        </div>

                        <Button
                          size="sm"
                          disabled={run.stepIndex >= sc.totalSteps - 1}
                          onClick={() => scenarioAction(sc.id, { action: "ADVANCE" })}
                        >
                          {run.stepIndex >= sc.totalSteps - 1 ? "Replay finished" : "Next period"}
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Button>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                        {Object.entries(run.prices).map(([sym, price]) => {
                          const heldQty = run.holdings.find((h) => h.symbol === sym)?.quantity ?? 0;
                          const unitStep = sc.currency === "USD" ? 10 : 5;
                          return (
                            <div
                              key={sym}
                              className="rounded-xl border border-border-subtle bg-bg-elevated/50 p-3.5 text-xs"
                            >
                              <div className="flex items-center justify-between">
                                <span className="font-semibold text-text-primary">{sym}</span>
                                <span className="tabular-nums font-medium text-text-primary">
                                  {curSym}
                                  {price}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-text-muted tabular-nums">
                                Holding: {heldQty} units
                              </p>
                              <div className="mt-3 grid grid-cols-2 gap-1.5">
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  onClick={() =>
                                    scenarioAction(sc.id, {
                                      action: "BUY",
                                      symbol: sym,
                                      quantity: unitStep,
                                    })
                                  }
                                >
                                  Buy {unitStep}
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  disabled={heldQty < unitStep}
                                  onClick={() =>
                                    scenarioAction(sc.id, {
                                      action: "SELL",
                                      symbol: sym,
                                      quantity: unitStep,
                                    })
                                  }
                                >
                                  Sell {unitStep}
                                </Button>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        )
      ) : challengesQuery.isLoading ? (
        <Skeleton className="h-56 w-full" />
      ) : (
        <div className="space-y-6">
          {(challengesQuery.data?.challenges ?? []).map((ch) => (
            <div
              key={ch.id}
              className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-accent">
                    <Trophy className="h-4 w-4" strokeWidth={1.5} />
                    <span>Weekly challenge · {ch.startingCashDisplay} sandbox</span>
                  </div>
                  <h2 className="mt-1.5 text-lg font-semibold text-text-primary">{ch.title}</h2>
                  <p className="mt-1 max-w-2xl text-sm text-text-secondary">{ch.description}</p>
                </div>

                {ch.joined ? (
                  <Link href="/portfolio">
                    <Button size="sm" variant="secondary">
                      Open challenge sandbox
                    </Button>
                  </Link>
                ) : (
                  <Button size="sm" onClick={() => joinChallenge(ch.id)}>
                    Join challenge
                  </Button>
                )}
              </div>

              <div className="mt-5 border-t border-border-subtle pt-4">
                <TermTooltip
                  plainLabel="Ranked by return for the risk taken"
                  formalTerm="Risk-adjusted score"
                  explanation="Rewards calm, balanced gains over wild risky bets."
                  className="text-xs font-medium text-text-secondary"
                />
                <div className="mt-3 divide-y divide-border-subtle text-xs">
                  {ch.entries.map((e) => (
                    <div key={e.userId} className="flex items-center justify-between py-2.5">
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-text-muted">#{e.rank}</span>
                        <span className="font-medium text-text-primary">{e.name}</span>
                      </div>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="text-gain">+{e.returnPercent}% return</span>
                        <span className="text-text-muted">Score: {e.riskAdjustedScore}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
