"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Check,
  MessageCircleQuestion,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { AllocationRing } from "@/components/charts/allocation-ring";
import { SuccessCheck } from "@/components/motion/primitives";
import {
  ASSET_BUCKET_LABELS,
  AssetBucketKey,
  RebalanceRow,
} from "@/lib/analytics/portfolio-health";
import { useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

interface BlueprintItem {
  id: string;
  name: string;
  goal: string;
  goalLabel: string;
  timeHorizonYears: number;
  drawdownComfortLevel: number;
  targetMix: Record<AssetBucketKey, number>;
  likedThemes: string[];
  avoidedThemes: string[];
  startingAmountDisplay: string;
  startingAmountNumeric: number;
  monthlyTopUpDisplay: string;
  monthlyTopUpNumeric: number;
  currency: "INR" | "USD";
  rules: string[];
  summaryText: string;
}

interface RequestItem {
  id: string;
  blueprintName: string | null;
  goal: string;
  timeHorizonYears: number;
  riskComfort: string;
  startingAmountDisplay: string;
  currency: string;
  status: string;
  statusLabel: string;
  pricePlaceholderText: string;
  createdAt: string;
}

const THEME_CHIPS = [
  "Technology",
  "Clean energy",
  "Healthcare",
  "Banking & Finance",
  "Broad index bundles",
  "Gold cushion",
];

const RULE_OPTIONS = [
  "No single company above 20% of portfolio",
  "Keep at least 10% in safe cash",
  "Always set a safety exit on single stocks",
  "Review and rebalance once a year",
];

function StudioContent() {
  const searchParams = useSearchParams();
  const queryClient = useQueryClient();
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const setTutorContext = useUiStore((s) => s.setTutorContext);

  const initialTab =
    searchParams.get("tab") === "compare"
      ? "compare"
      : searchParams.get("tab") === "request" || searchParams.get("tab") === "requests"
        ? "request"
        : "builder";
  const [tab, setTab] = useState<"builder" | "compare" | "request">(initialTab);

  // Builder multi-step state
  const [step, setStep] = useState(0);
  const [bpName, setBpName] = useState("My calm growth blueprint");
  const [goal, setGoal] = useState<
    "grow_wealth" | "steady_income" | "save_for_goal" | "learn_and_experiment"
  >("grow_wealth");
  const [horizon, setHorizon] = useState(8);
  const [drawdownComfort, setDrawdownComfort] = useState(3);
  const [drawdownNote, setDrawdownNote] = useState("");
  const [mix, setMix] = useState<Record<AssetBucketKey, number>>({
    STOCK: 30,
    ETF: 35,
    BOND: 15,
    COMMODITY: 10,
    CRYPTO_BASICS: 0,
    CASH: 10,
  });
  const [likedThemes, setLikedThemes] = useState<string[]>(["Broad index bundles"]);
  const [avoidedThemes, setAvoidedThemes] = useState<string[]>([]);
  const [customAvoidText, setCustomAvoidText] = useState("");
  const [currency, setCurrency] = useState<"INR" | "USD">("INR");
  const [startingAmt, setStartingAmt] = useState(100000);
  const [monthlyTopUp, setMonthlyTopUp] = useState(5000);
  const [rules, setRules] = useState<string[]>([
    "No single company above 20% of portfolio",
    "Keep at least 10% in safe cash",
  ]);
  const [savingBp, setSavingBp] = useState(false);
  const [bpError, setBpError] = useState<string | null>(null);

  // Compare state
  const [compareBpId, setCompareBpId] = useState("");
  const [comparePortfolioId, setComparePortfolioId] = useState("");

  // "Build it for me" state
  const [reqGoal, setReqGoal] = useState("Grow virtual wealth steadily over time");
  const [reqHorizon, setReqHorizon] = useState(8);
  const [reqRisk, setReqRisk] = useState("Balanced — moderate bumps okay");
  const [reqStartAmt, setReqStartAmt] = useState(100000);
  const [reqCurrency, setReqCurrency] = useState<"INR" | "USD">("INR");
  const [reqPreferences, setReqPreferences] = useState("Broad index ETFs and clean energy");
  const [reqExclusions, setReqExclusions] = useState("None");
  const [reqNotes, setReqNotes] = useState("");
  const [reqContact, setReqContact] = useState<"in_app_message" | "in_app_notification">(
    "in_app_notification"
  );
  const [reviewingRequest, setReviewingRequest] = useState(false);
  const [submittingRequest, setSubmittingRequest] = useState(false);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentStubMessage, setPaymentStubMessage] = useState(
    "Payments are under development. We're working on it and this will be live soon."
  );
  const [activeRequestId, setActiveRequestId] = useState<string | null>(null);
  const [notifySaved, setNotifySaved] = useState(false);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const blueprintsQuery = useQuery<{ blueprints: BlueprintItem[] }>({
    queryKey: ["blueprints"],
    queryFn: async () => {
      const r = await fetch("/api/studio/blueprints");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const portfoliosQuery = useQuery<{
    portfolios: Array<{ id: string; name: string; currency: "INR" | "USD" }>;
  }>({
    queryKey: ["portfolios"],
    queryFn: async () => {
      const r = await fetch("/api/portfolios");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const requestsQuery = useQuery<{ requests: RequestItem[] }>({
    queryKey: ["studio-requests"],
    queryFn: async () => {
      const r = await fetch("/api/studio/requests");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  useEffect(() => {
    const bp = blueprintsQuery.data?.blueprints?.[0];
    if (bp && !compareBpId) {
      setCompareBpId(bp.id);
      // Pre-fill request form from user's latest blueprint
      setReqGoal(bp.goalLabel);
      setReqHorizon(bp.timeHorizonYears);
      setReqStartAmt(bp.startingAmountNumeric);
      setReqCurrency(bp.currency);
      setReqPreferences(bp.likedThemes.join(", ") || "Broad index bundles");
      setReqExclusions(bp.avoidedThemes.join(", ") || "None");
    }
  }, [blueprintsQuery.data, compareBpId]);

  useEffect(() => {
    if (!comparePortfolioId && meQuery.data?.user?.defaultPortfolioId) {
      setComparePortfolioId(meQuery.data.user.defaultPortfolioId);
    }
  }, [meQuery.data, comparePortfolioId]);

  const compareQuery = useQuery<{
    blueprintName: string;
    portfolioName: string;
    rows: RebalanceRow[];
    gapSummaries: string[];
    suggestions: string[];
  }>({
    queryKey: ["blueprint-compare", compareBpId, comparePortfolioId],
    enabled: Boolean(compareBpId && comparePortfolioId && tab === "compare"),
    queryFn: async () => {
      const r = await fetch(
        `/api/studio/blueprints/${compareBpId}/compare?portfolioId=${encodeURIComponent(
          comparePortfolioId
        )}`
      );
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const mixTotal = useMemo(() => Object.values(mix).reduce((a, b) => a + b, 0), [mix]);

  function updateMixBucket(key: AssetBucketKey, nextVal: number) {
    setMix((prev) => ({ ...prev, [key]: Math.max(0, Math.min(100, nextVal)) }));
  }

  function normalizeMixTo100() {
    if (mixTotal === 0) {
      setMix({ STOCK: 30, ETF: 40, BOND: 15, COMMODITY: 5, CRYPTO_BASICS: 0, CASH: 10 });
      return;
    }
    const factor = 100 / mixTotal;
    const entries = (Object.keys(mix) as AssetBucketKey[]).map((k) => [
      k,
      Math.round(mix[k] * factor),
    ]);
    const next = Object.fromEntries(entries) as Record<AssetBucketKey, number>;
    const diff = 100 - Object.values(next).reduce((a, b) => a + b, 0);
    next.CASH = Math.max(0, next.CASH + diff);
    setMix(next);
  }

  async function saveBlueprint() {
    setBpError(null);
    if (Math.abs(mixTotal - 100) > 1) {
      setBpError("Your preferred mix needs to total 100%. Tap 'Balance to 100%' first.");
      return;
    }
    setSavingBp(true);
    try {
      const avoided = [
        ...avoidedThemes,
        ...customAvoidText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      ];
      const res = await fetch("/api/studio/blueprints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: bpName,
          goal,
          timeHorizonYears: horizon,
          drawdownComfortLevel: drawdownComfort,
          drawdownReactionNote: drawdownNote || undefined,
          targetMix: mix,
          likedThemes,
          avoidedThemes: avoided,
          startingAmountDisplay: startingAmt,
          monthlyTopUpDisplay: monthlyTopUp,
          currency,
          rules,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setBpError(data.error ?? "Could not save blueprint.");
      } else {
        setCompareBpId(data.blueprint.id);
        queryClient.invalidateQueries({ queryKey: ["blueprints"] });
        setStep(0);
        setTab("compare");
      }
    } finally {
      setSavingBp(false);
    }
  }

  async function deleteBlueprint(id: string) {
    await fetch(`/api/studio/blueprints/${id}`, { method: "DELETE" });
    queryClient.invalidateQueries({ queryKey: ["blueprints"] });
  }

  async function handlePayAndRequest() {
    setSubmittingRequest(true);
    setNotifySaved(false);
    try {
      const createRes = await fetch("/api/studio/requests", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          blueprintId: compareBpId || null,
          goal: reqGoal,
          timeHorizonYears: reqHorizon,
          riskComfort: reqRisk,
          startingAmountDisplay: reqStartAmt,
          currency: reqCurrency,
          preferencesText: reqPreferences,
          exclusionsText: reqExclusions,
          notesText: reqNotes,
          preferredContactMethod: reqContact,
        }),
      });
      const created = await createRes.json();
      if (!createRes.ok) return;

      const reqId = created.request.id as string;
      setActiveRequestId(reqId);

      const payRes = await fetch(`/api/studio/requests/${reqId}/pay`, { method: "POST" });
      const payData = await payRes.json();
      if (payRes.ok) {
        setPaymentStubMessage(payData.message);
        setPaymentModalOpen(true);
        setReviewingRequest(false);
        queryClient.invalidateQueries({ queryKey: ["studio-requests"] });
      }
    } finally {
      setSubmittingRequest(false);
    }
  }

  async function handleNotifyToggle(checked: boolean) {
    setNotifySaved(checked);
    if (!checked) return;
    await fetch("/api/studio/payment-interest", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestId: activeRequestId, notifyWhenLive: true }),
    });
  }

  const drawdownExamples =
    currency === "INR"
      ? { start: "₹1,00,000", dip: "₹80,000" }
      : { start: "$10,000", dip: "$8,000" };

  const drawdownDescriptions = [
    "I'd feel stressed and pull everything out right away.",
    "I'd worry quite a bit and slow down adding money.",
    "I'd feel uneasy, yet stay calm if my mix makes sense.",
    "I'd stay patient and treat it like a normal bump.",
    "I'd happily buy a bit more while prices are on sale.",
  ];

  const builderStepsCount = 7;

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <span className="text-xs font-medium text-accent">Portfolio Studio</span>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Design your ideal portfolio
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Define what a good portfolio means to you, compare it against your real simulated one,
            or request a custom educational design.
          </p>
        </div>

        <div className="flex flex-col items-start gap-2 sm:items-end">
          <div className="flex rounded-lg border border-border-subtle bg-bg-surface p-1 text-xs">
            {[
              { id: "builder", label: "My ideal portfolio" },
              { id: "compare", label: "How mine really looks" },
              { id: "request", label: "Build it for me" },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id as typeof tab)}
                className={cn(
                  "rounded-md px-3 py-1.5 font-medium transition-colors",
                  tab === t.id
                    ? "bg-bg-elevated text-text-primary shadow-surface"
                    : "text-text-secondary hover:text-text-primary"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>
          <Disclaimer />
        </div>
      </div>

      {/* TAB 1: My Ideal Portfolio Builder + Saved Blueprints */}
      {tab === "builder" ? (
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface">
            <div className="flex items-center justify-between text-xs text-text-muted">
              <span>Step-by-step builder</span>
              <span className="tabular-nums">
                Step {step + 1} of {builderStepsCount}
              </span>
            </div>
            <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
              <div
                className="h-full bg-accent transition-all duration-base"
                style={{ width: `${((step + 1) / builderStepsCount) * 100}%` }}
              />
            </div>

            {bpError ? (
              <div className="mt-4 rounded-lg border border-loss/30 bg-loss-soft px-3.5 py-2 text-xs text-loss">
                {bpError}
              </div>
            ) : null}

            <div className="mt-6 min-h-[260px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={step}
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.2 }}
                >
                  {step === 0 ? (
                    <div className="space-y-3">
                      <h2 className="text-lg font-semibold text-text-primary">
                        What is the main goal for this portfolio?
                      </h2>
                      {[
                        { id: "grow_wealth", label: "Grow wealth steadily over the years" },
                        { id: "steady_income", label: "Earn calm, predictable income" },
                        {
                          id: "save_for_goal",
                          label: "Save toward a specific milestone (college, home, trip)",
                        },
                        {
                          id: "learn_and_experiment",
                          label: "Learn how different pieces behave together",
                        },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setGoal(opt.id as typeof goal)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm",
                            goal === opt.id
                              ? "border-accent bg-accent-soft text-text-primary font-medium"
                              : "border-border-subtle text-text-secondary hover:border-border-strong"
                          )}
                        >
                          <span>{opt.label}</span>
                          {goal === opt.id ? <Check className="h-4 w-4 text-accent" /> : null}
                        </button>
                      ))}
                    </div>
                  ) : null}

                  {step === 1 ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-semibold text-text-primary">
                        How long can this virtual money stay invested?
                      </h2>
                      <p className="text-sm text-text-secondary">
                        Longer timelines give temporary dips plenty of room to recover.
                      </p>
                      <div className="rounded-xl bg-bg-elevated p-5">
                        <div className="tabular-nums text-2xl font-semibold text-accent">
                          {horizon} {horizon === 1 ? "year" : "years"}
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={30}
                          value={horizon}
                          onChange={(e) => setHorizon(Number(e.target.value))}
                          className="mt-4 w-full accent-accent"
                        />
                      </div>
                    </div>
                  ) : null}

                  {step === 2 ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-semibold text-text-primary">
                        How would you feel if your {drawdownExamples.start} became{" "}
                        {drawdownExamples.dip}?
                      </h2>
                      <p className="text-sm text-text-secondary">
                        Slide to the reaction that honestly fits you best during a rough market
                        season.
                      </p>
                      <div className="rounded-xl bg-bg-elevated p-5">
                        <div className="flex justify-between text-xs text-text-muted">
                          <span>Very uneasy</span>
                          <span>Calm &amp; patient</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={5}
                          step={1}
                          value={drawdownComfort}
                          onChange={(e) => setDrawdownComfort(Number(e.target.value))}
                          className="mt-3 w-full accent-accent"
                        />
                        <p className="mt-3 text-sm font-medium text-text-primary">
                          {drawdownDescriptions[drawdownComfort - 1]}
                        </p>
                        <Input
                          value={drawdownNote}
                          onChange={(e) => setDrawdownNote(e.target.value)}
                          placeholder="Optional personal reminder..."
                          className="mt-3 h-9 text-xs"
                        />
                      </div>
                    </div>
                  ) : null}

                  {step === 3 ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h2 className="text-lg font-semibold text-text-primary">
                          Pick your preferred mix
                        </h2>
                        <div className="flex items-center gap-2 text-xs">
                          <span
                            className={cn(
                              "tabular-nums font-medium",
                              mixTotal === 100 ? "text-gain" : "text-warning"
                            )}
                          >
                            Total: {mixTotal}%
                          </span>
                          {mixTotal !== 100 ? (
                            <Button
                              type="button"
                              size="sm"
                              variant="secondary"
                              onClick={normalizeMixTo100}
                            >
                              Balance to 100%
                            </Button>
                          ) : null}
                        </div>
                      </div>

                      <div className="space-y-3">
                        {(Object.keys(ASSET_BUCKET_LABELS) as AssetBucketKey[]).map((key) => (
                          <label key={key} className="block text-xs">
                            <div className="flex justify-between">
                              <span className="text-text-secondary">
                                {ASSET_BUCKET_LABELS[key]}
                              </span>
                              <span className="tabular-nums font-medium text-text-primary">
                                {mix[key]}%
                              </span>
                            </div>
                            <input
                              type="range"
                              min={0}
                              max={100}
                              step={5}
                              value={mix[key]}
                              onChange={(e) => updateMixBucket(key, Number(e.target.value))}
                              className="mt-1 w-full accent-accent"
                            />
                          </label>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {step === 4 ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-semibold text-text-primary">
                        Any themes you like or want to skip?
                      </h2>
                      <div>
                        <p className="text-xs text-text-muted">Themes you like</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {THEME_CHIPS.map((t) => {
                            const active = likedThemes.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() =>
                                  setLikedThemes((prev) =>
                                    active ? prev.filter((x) => x !== t) : [...prev, t]
                                  )
                                }
                                className={cn(
                                  "rounded-full border px-3 py-1 text-xs",
                                  active
                                    ? "border-accent bg-accent-soft text-text-primary font-medium"
                                    : "border-border-subtle text-text-secondary"
                                )}
                              >
                                {t}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-text-muted">Themes to avoid (optional)</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {["Oil & coal", "High-debt companies", "Crypto swings"].map((t) => {
                            const active = avoidedThemes.includes(t);
                            return (
                              <button
                                key={t}
                                type="button"
                                onClick={() =>
                                  setAvoidedThemes((prev) =>
                                    active ? prev.filter((x) => x !== t) : [...prev, t]
                                  )
                                }
                                className={cn(
                                  "rounded-full border px-3 py-1 text-xs",
                                  active
                                    ? "border-loss bg-loss-soft text-text-primary font-medium"
                                    : "border-border-subtle text-text-secondary"
                                )}
                              >
                                {t}
                              </button>
                            );
                          })}
                        </div>
                        <Input
                          value={customAvoidText}
                          onChange={(e) => setCustomAvoidText(e.target.value)}
                          placeholder="Anything else to exclude (comma-separated)..."
                          className="mt-3 h-9 text-xs"
                        />
                      </div>
                    </div>
                  ) : null}

                  {step === 5 ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-semibold text-text-primary">
                        Virtual starting amount and monthly top-up
                      </h2>
                      <div className="grid grid-cols-2 gap-2">
                        {(["INR", "USD"] as const).map((c) => (
                          <button
                            key={c}
                            type="button"
                            onClick={() => setCurrency(c)}
                            className={cn(
                              "rounded-lg border p-3 text-left text-xs",
                              currency === c
                                ? "border-accent bg-accent-soft text-text-primary font-medium"
                                : "border-border-subtle text-text-secondary"
                            )}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                      <div className="grid gap-3 sm:grid-cols-2 text-xs">
                        <label className="block text-text-secondary">
                          Virtual starting amount ({currency})
                          <Input
                            type="number"
                            min={1000}
                            value={startingAmt}
                            onChange={(e) => setStartingAmt(Math.max(100, Number(e.target.value)))}
                            className="mt-1 tabular-nums"
                          />
                        </label>
                        <label className="block text-text-secondary">
                          Virtual monthly top-up ({currency})
                          <Input
                            type="number"
                            min={0}
                            value={monthlyTopUp}
                            onChange={(e) => setMonthlyTopUp(Math.max(0, Number(e.target.value)))}
                            className="mt-1 tabular-nums"
                          />
                        </label>
                      </div>
                    </div>
                  ) : null}

                  {step === 6 ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-semibold text-text-primary">
                        Pick your portfolio guardrails &amp; name it
                      </h2>
                      <div className="space-y-2">
                        {RULE_OPTIONS.map((rule) => {
                          const checked = rules.includes(rule);
                          return (
                            <button
                              key={rule}
                              type="button"
                              onClick={() =>
                                setRules((prev) =>
                                  checked ? prev.filter((r) => r !== rule) : [...prev, rule]
                                )
                              }
                              className={cn(
                                "flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs",
                                checked
                                  ? "border-accent bg-accent-soft text-text-primary font-medium"
                                  : "border-border-subtle text-text-secondary"
                              )}
                            >
                              <span>{rule}</span>
                              {checked ? <Check className="h-3.5 w-3.5 text-accent" /> : null}
                            </button>
                          );
                        })}
                      </div>
                      <label className="block text-xs text-text-secondary">
                        Blueprint name
                        <Input
                          value={bpName}
                          onChange={(e) => setBpName(e.target.value)}
                          className="mt-1"
                        />
                      </label>
                    </div>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>

            <div className="mt-6 flex items-center justify-between border-t border-border-subtle pt-4">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={step === 0}
                onClick={() => setStep((s) => Math.max(0, s - 1))}
              >
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                Back
              </Button>

              {step < builderStepsCount - 1 ? (
                <Button type="button" size="sm" onClick={() => setStep((s) => s + 1)}>
                  Next
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              ) : (
                <Button type="button" size="sm" onClick={saveBlueprint} disabled={savingBp}>
                  {savingBp ? "Saving blueprint..." : "Save ideal blueprint"}
                </Button>
              )}
            </div>
          </div>

          {/* Live Preview & Saved Blueprints */}
          <div className="space-y-6">
            <AllocationRing
              title="Live blueprint mix preview"
              slices={(Object.keys(mix) as AssetBucketKey[])
                .filter((k) => mix[k] > 0)
                .map((k) => ({
                  name: ASSET_BUCKET_LABELS[k],
                  value: mix[k],
                  valueDisplay: `${mix[k]}%`,
                  percent: mix[k],
                }))}
            />

            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
              <h2 className="text-sm font-semibold text-text-primary">Your saved blueprints</h2>
              {(blueprintsQuery.data?.blueprints ?? []).length === 0 ? (
                <p className="mt-2 text-xs text-text-muted">
                  Save your first blueprint on the left to unlock side-by-side portfolio
                  comparisons.
                </p>
              ) : (
                <div className="mt-3 space-y-3">
                  {(blueprintsQuery.data?.blueprints ?? []).map((bp) => (
                    <div
                      key={bp.id}
                      className="rounded-xl border border-border-subtle bg-bg-elevated/40 p-3.5 text-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold text-text-primary">{bp.name}</h3>
                          <p className="mt-1 leading-relaxed text-text-secondary">
                            {bp.summaryText}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Delete ${bp.name}`}
                          onClick={() => deleteBlueprint(bp.id)}
                          className="text-text-muted hover:text-loss"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </button>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={() => {
                            setCompareBpId(bp.id);
                            setTab("compare");
                          }}
                        >
                          Compare with mine
                        </Button>
                        <Link href={`/portfolio?tab=rebalance&blueprintId=${bp.id}`}>
                          <Button size="sm" variant="ghost">
                            Apply to Rebalancer
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {/* TAB 2: How Mine Really Looks */}
      {tab === "compare" ? (
        <div className="space-y-6">
          {(blueprintsQuery.data?.blueprints ?? []).length === 0 ? (
            <div className="rounded-2xl border border-border-subtle bg-bg-surface p-10 text-center">
              <p className="text-sm text-text-secondary">
                Create an ideal portfolio blueprint first so we have something to compare against.
              </p>
              <Button size="sm" className="mt-4" onClick={() => setTab("builder")}>
                Build my ideal portfolio
              </Button>
            </div>
          ) : (
            <>
              <div className="flex flex-wrap items-end justify-between gap-4 rounded-xl border border-border-subtle bg-bg-surface p-4">
                <div className="flex flex-wrap gap-4">
                  <label className="text-xs text-text-muted">
                    Ideal blueprint
                    <select
                      aria-label="Ideal blueprint"
                      value={compareBpId}
                      onChange={(e) => setCompareBpId(e.target.value)}
                      className="mt-1 block h-9 rounded-md border border-border-subtle bg-bg-elevated px-3 text-xs text-text-primary"
                    >
                      {(blueprintsQuery.data?.blueprints ?? []).map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="text-xs text-text-muted">
                    Actual virtual portfolio
                    <select
                      aria-label="Actual virtual portfolio"
                      value={comparePortfolioId}
                      onChange={(e) => setComparePortfolioId(e.target.value)}
                      className="mt-1 block h-9 rounded-md border border-border-subtle bg-bg-elevated px-3 text-xs text-text-primary"
                    >
                      {(portfoliosQuery.data?.portfolios ?? []).map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setTutorContext({
                        blueprintId: compareBpId,
                        portfolioId: comparePortfolioId,
                      });
                      setTutorOpen(true);
                    }}
                  >
                    <MessageCircleQuestion className="h-4 w-4 text-accent" strokeWidth={1.5} />
                    Explain gaps
                  </Button>
                  <Link href={`/portfolio?tab=rebalance&blueprintId=${compareBpId}`}>
                    <Button size="sm">Apply to Rebalancer</Button>
                  </Link>
                </div>
              </div>

              {compareQuery.isLoading ? (
                <Skeleton className="h-64 w-full" />
              ) : compareQuery.data ? (
                <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
                  <div className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5">
                    <h2 className="text-base font-semibold text-text-primary">
                      Blueprint vs actual mix
                    </h2>
                    <div className="space-y-4">
                      {compareQuery.data.rows.map((r) => (
                        <div key={r.bucket} className="space-y-1.5 text-xs">
                          <div className="flex justify-between">
                            <span className="font-medium text-text-primary">{r.label}</span>
                            <span className="tabular-nums text-text-secondary">
                              Target {r.targetPercent}% · You have {r.currentPercent}%
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
                              <div
                                className="h-full bg-accent/50"
                                style={{ width: `${Math.min(100, r.targetPercent)}%` }}
                              />
                            </div>
                            <div className="h-2 w-full overflow-hidden rounded-full bg-bg-subtle">
                              <div
                                className="h-full bg-accent"
                                style={{ width: `${Math.min(100, r.currentPercent)}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-5">
                    <h2 className="text-base font-semibold text-text-primary">
                      Plain-language gap summary
                    </h2>
                    {compareQuery.data.gapSummaries.length === 0 ? (
                      <p className="text-sm text-gain">
                        Your portfolio aligns closely with your blueprint!
                      </p>
                    ) : (
                      <ul className="space-y-2.5 text-sm text-text-secondary">
                        {compareQuery.data.gapSummaries.map((g) => (
                          <li
                            key={g}
                            className="rounded-lg bg-bg-elevated/60 px-3.5 py-2.5 text-xs"
                          >
                            {g}
                          </li>
                        ))}
                      </ul>
                    )}

                    {compareQuery.data.suggestions.length > 0 ? (
                      <div className="border-t border-border-subtle pt-4">
                        <h3 className="text-xs font-semibold text-text-primary">
                          Educational suggestions to close the gap
                        </h3>
                        <ul className="mt-2 space-y-2 text-xs leading-relaxed text-text-secondary">
                          {compareQuery.data.suggestions.map((s) => (
                            <li key={s}>· {s}</li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                </div>
              ) : null}
            </>
          )}
        </div>
      ) : null}

      {/* TAB 3: Build It For Me & My Requests */}
      {tab === "request" ? (
        <div className="grid gap-8 lg:grid-cols-[1.2fr_1fr] lg:items-start">
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface">
            <div className="border-b border-border-subtle pb-5">
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                <Sparkles className="h-3.5 w-3.5" strokeWidth={1.5} />
                Custom educational virtual portfolio design
              </div>
              <h2 className="mt-2 text-xl font-semibold text-text-primary">
                Skip the guesswork. We&apos;ll build it for you.
              </h2>
              <p className="mt-1 text-sm text-text-secondary">
                Tell us what you want. Our team designs a portfolio around you.
              </p>
            </div>

            {!reviewingRequest ? (
              <div className="mt-5 space-y-4 text-xs">
                <label className="block text-text-secondary">
                  Main goal
                  <Input
                    value={reqGoal}
                    onChange={(e) => setReqGoal(e.target.value)}
                    className="mt-1"
                  />
                </label>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-text-secondary">
                    Time horizon (years)
                    <Input
                      type="number"
                      min={1}
                      max={40}
                      value={reqHorizon}
                      onChange={(e) => setReqHorizon(Math.max(1, Number(e.target.value)))}
                      className="mt-1 tabular-nums"
                    />
                  </label>
                  <label className="block text-text-secondary">
                    Comfort with ups and downs
                    <Input
                      value={reqRisk}
                      onChange={(e) => setReqRisk(e.target.value)}
                      className="mt-1"
                    />
                  </label>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="block text-text-secondary">
                    Virtual starting amount
                    <Input
                      type="number"
                      min={1000}
                      value={reqStartAmt}
                      onChange={(e) => setReqStartAmt(Math.max(100, Number(e.target.value)))}
                      className="mt-1 tabular-nums"
                    />
                  </label>
                  <label className="block text-text-secondary">
                    Currency
                    <select
                      aria-label="Request currency"
                      value={reqCurrency}
                      onChange={(e) => setReqCurrency(e.target.value as "INR" | "USD")}
                      className="mt-1 h-10 w-full rounded-md border border-border-subtle bg-bg-surface px-3 text-sm text-text-primary"
                    >
                      <option value="INR">INR (₹)</option>
                      <option value="USD">USD ($)</option>
                    </select>
                  </label>
                </div>

                <label className="block text-text-secondary">
                  Preferences (sectors or styles you like)
                  <Input
                    value={reqPreferences}
                    onChange={(e) => setReqPreferences(e.target.value)}
                    className="mt-1"
                  />
                </label>

                <label className="block text-text-secondary">
                  Exclusions (anything you want left out)
                  <Input
                    value={reqExclusions}
                    onChange={(e) => setReqExclusions(e.target.value)}
                    className="mt-1"
                  />
                </label>

                <label className="block text-text-secondary">
                  Anything else you want us to know
                  <textarea
                    rows={3}
                    value={reqNotes}
                    onChange={(e) => setReqNotes(e.target.value)}
                    placeholder="Optional context about what you are learning..."
                    className="mt-1 w-full rounded-md border border-border-subtle bg-bg-surface p-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                  />
                </label>

                <div>
                  <span className="block text-text-secondary">
                    Preferred way to hear back inside the app
                  </span>
                  <div className="mt-1.5 grid grid-cols-2 gap-2">
                    {[
                      { id: "in_app_notification", label: "In-app notification alert" },
                      { id: "in_app_message", label: "Studio request inbox" },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setReqContact(opt.id as typeof reqContact)}
                        className={cn(
                          "rounded-lg border px-3 py-2 text-left text-xs",
                          reqContact === opt.id
                            ? "border-accent bg-accent-soft text-text-primary font-medium"
                            : "border-border-subtle text-text-secondary"
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Button type="button" onClick={() => setReviewingRequest(true)}>
                  Review request
                </Button>
              </div>
            ) : (
              <div className="mt-5 space-y-4 text-sm">
                <div className="space-y-2 rounded-xl border border-border-subtle bg-bg-elevated/50 p-4 text-xs">
                  <div className="flex justify-between">
                    <span className="text-text-muted">Goal</span>
                    <span className="font-medium text-text-primary">{reqGoal}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Timeline</span>
                    <span className="font-medium text-text-primary">{reqHorizon} years</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Virtual starting amount</span>
                    <span className="tabular-nums font-medium text-text-primary">
                      {reqCurrency} {reqStartAmt.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-text-muted">Comfort</span>
                    <span className="font-medium text-text-primary">{reqRisk}</span>
                  </div>
                  <div className="flex justify-between border-t border-border-subtle pt-2">
                    <span className="text-text-muted">Design fee (virtual simulator service)</span>
                    <span className="font-semibold text-accent">Price shown at launch</span>
                  </div>
                </div>

                <p className="text-xs leading-relaxed text-text-muted">
                  This designs a virtual learning portfolio inside the simulator — never real-money
                  investment advice or guaranteed returns.
                </p>

                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => setReviewingRequest(false)}
                  >
                    Edit details
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    onClick={handlePayAndRequest}
                    disabled={submittingRequest}
                  >
                    {submittingRequest ? "Saving..." : "Pay and request"}
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* My Requests Sidebar */}
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-surface">
            <h2 className="text-base font-semibold text-text-primary">My requests</h2>
            <p className="mt-1 text-xs text-text-secondary">
              Requests are private to your account and our design team.
            </p>

            {(requestsQuery.data?.requests ?? []).length === 0 ? (
              <p className="mt-6 text-center text-xs text-text-muted">
                No portfolio requests saved yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {(requestsQuery.data?.requests ?? []).map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-border-subtle bg-bg-elevated/40 p-3.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-text-primary">{r.goal}</span>
                      <Badge tone={r.status === "WAITING_FOR_PAYMENT" ? "warning" : "neutral"}>
                        {r.statusLabel}
                      </Badge>
                    </div>
                    <p className="mt-1 text-text-muted">
                      {r.timeHorizonYears} yrs · {r.startingAmountDisplay} ·{" "}
                      {r.pricePlaceholderText}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {/* EXACT PAYMENT STUB FROSTED MODAL */}
      <Modal
        open={paymentModalOpen}
        onOpenChange={setPaymentModalOpen}
        title="Portfolio design request saved"
      >
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-xl border border-border-subtle bg-bg-elevated/60 p-4">
            <SuccessCheck className="h-6 w-6 shrink-0 text-accent" />
            <p className="text-sm leading-relaxed text-text-primary">{paymentStubMessage}</p>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-border-subtle px-4 py-3 text-xs">
            <span className="inline-flex items-center gap-2 text-text-secondary">
              <Bell className="h-4 w-4 text-accent" strokeWidth={1.5} />
              Notify me when it&apos;s live
            </span>
            <input
              type="checkbox"
              checked={notifySaved}
              onChange={(e) => handleNotifyToggle(e.target.checked)}
              className="h-4 w-4 accent-accent"
            />
          </label>
          {notifySaved ? (
            <p className="text-xs text-gain">
              Saved! We&apos;ll post an alert inside your account as soon as live payments open.
            </p>
          ) : null}

          <div className="flex items-center justify-between pt-2">
            <Disclaimer />
            <Button size="sm" onClick={() => setPaymentModalOpen(false)}>
              Got it
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function StudioPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full" />}>
      <StudioContent />
    </Suspense>
  );
}
