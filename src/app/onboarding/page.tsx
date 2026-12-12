"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclaimer } from "@/components/disclaimer";
import { cn } from "@/lib/utils";
import { HeroMarketWave } from "@/components/motion/primitives";

type Experience = "never_invested" | "read_a_little" | "tried_demo" | "some_experience";
type RiskComfort = "calm_steady" | "balanced" | "growth_focused";

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [experienceLevel, setExperienceLevel] = useState<Experience>("never_invested");
  const [goals, setGoals] = useState<string[]>(["learn_basics"]);
  const [riskComfort, setRiskComfort] = useState<RiskComfort>("balanced");
  const [weeklyTimeMinutes, setWeeklyTimeMinutes] = useState(45);
  const [preferredCurrency, setPreferredCurrency] = useState<"INR" | "USD">("INR");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const totalSteps = 5;

  function toggleGoal(goal: string) {
    setGoals((prev) =>
      prev.includes(goal)
        ? prev.length > 1
          ? prev.filter((g) => g !== goal)
          : prev
        : [...prev, goal]
    );
  }

  async function submitOnboarding() {
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/onboarding/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceLevel,
          goals,
          riskComfort,
          weeklyTimeMinutes,
          preferredCurrency,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "We couldn't save your setup right now.");
        setSubmitting(false);
        return;
      }
      router.push("/dashboard");
    } catch {
      setError("Could not reach our server. Try saving again.");
      setSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-bg-canvas px-4 py-10 sm:px-6">
      <div className="pointer-events-none fixed inset-0 opacity-25" aria-hidden="true">
        <HeroMarketWave />
        <div className="absolute inset-0 bg-gradient-to-b from-bg-canvas via-bg-canvas/75 to-bg-canvas" />
      </div>

      <div className="relative z-10 mx-auto w-full max-w-xl pt-4">
        <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-wider text-text-muted">
          <span>[ QUICK SETUP ]</span>
          <span className="tabular-nums">
            Question {step + 1} of {totalSteps}
          </span>
        </div>
        <div className="mt-3 h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
          <motion.div
            className="h-full bg-accent shadow-[0_0_12px_var(--accent-primary)]"
            animate={{ width: `${((step + 1) / totalSteps) * 100}%` }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
          />
        </div>

        <div className="liquid-glass glass-modal mt-8 rounded-2xl p-6 shadow-floating sm:p-9">
          {error ? (
            <div className="mb-4 rounded-xl border border-loss/30 bg-loss-soft px-3.5 py-2.5 text-xs text-loss">
              {error}
            </div>
          ) : null}

          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 12 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -12 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            >
              {step === 0 ? (
                <div>
                  <h1 className="text-xl font-medium tracking-tight text-text-primary sm:text-2xl">
                    How much have you learned about investing so far?
                  </h1>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Be honest — there&apos;s no wrong answer. We&apos;ll start at the right pace for
                    you.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {[
                      { id: "never_invested", label: "Completely new — I'm starting from scratch" },
                      {
                        id: "read_a_little",
                        label: "I've heard words like stocks or SIPs, not sure how they work",
                      },
                      { id: "tried_demo", label: "I know the basics and want safe practice" },
                      {
                        id: "some_experience",
                        label: "I study finance or have tried investing before",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setExperienceLevel(opt.id as Experience)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-all",
                          experienceLevel === opt.id
                            ? "border-accent bg-accent-soft font-medium text-text-primary"
                            : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                        )}
                      >
                        <span>{opt.label}</span>
                        {experienceLevel === opt.id ? (
                          <Check className="h-4 w-4 text-accent" strokeWidth={1.8} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 1 ? (
                <div>
                  <h1 className="text-xl font-medium tracking-tight text-text-primary sm:text-2xl">
                    What do you want out of this?
                  </h1>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Pick one or more goals that matter to you right now.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {[
                      {
                        id: "learn_basics",
                        label: "Understand money and markets in plain English",
                      },
                      {
                        id: "practise_trading",
                        label: "Practise placing orders without risking real cash",
                      },
                      {
                        id: "build_portfolio",
                        label: "Learn how to build a balanced long-term portfolio",
                      },
                      {
                        id: "student_lab",
                        label: "Get hands-on practice alongside commerce/finance classes",
                      },
                    ].map((opt) => {
                      const active = goals.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleGoal(opt.id)}
                          className={cn(
                            "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-all",
                            active
                              ? "border-accent bg-accent-soft font-medium text-text-primary"
                              : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                          )}
                        >
                          <span>{opt.label}</span>
                          {active ? (
                            <Check className="h-4 w-4 text-accent" strokeWidth={1.8} />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : null}

              {step === 2 ? (
                <div>
                  <h1 className="text-xl font-medium tracking-tight text-text-primary sm:text-2xl">
                    How do you feel about ups and downs?
                  </h1>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Imagine your virtual portfolio dips 10% during a bad market week. What feels
                    closest to you?
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {[
                      {
                        id: "calm_steady",
                        label: "Keep things steady — I dislike big swings even if growth is slower",
                      },
                      {
                        id: "balanced",
                        label: "Balanced — I can handle mild bumps for steady growth",
                      },
                      {
                        id: "growth_focused",
                        label: "Patient for growth — temporary drops don't rattle me",
                      },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRiskComfort(opt.id as RiskComfort)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-all",
                          riskComfort === opt.id
                            ? "border-accent bg-accent-soft font-medium text-text-primary"
                            : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                        )}
                      >
                        <span>{opt.label}</span>
                        {riskComfort === opt.id ? (
                          <Check className="h-4 w-4 text-accent" strokeWidth={1.8} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 3 ? (
                <div>
                  <h1 className="text-xl font-medium tracking-tight text-text-primary sm:text-2xl">
                    How much time do you want to spend each week?
                  </h1>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Even 15 minutes a week builds strong habits over a semester.
                  </p>
                  <div className="mt-5 space-y-2.5">
                    {[
                      { mins: 20, label: "15–20 minutes a week (1 short lesson + quick practice)" },
                      { mins: 45, label: "45 minutes a week (Steady learner pace)" },
                      { mins: 120, label: "2+ hours a week (Deep hands-on exploration)" },
                    ].map((opt) => (
                      <button
                        key={opt.mins}
                        type="button"
                        onClick={() => setWeeklyTimeMinutes(opt.mins)}
                        className={cn(
                          "flex w-full items-center justify-between rounded-xl border px-4 py-3.5 text-left text-sm transition-all",
                          weeklyTimeMinutes === opt.mins
                            ? "border-accent bg-accent-soft font-medium text-text-primary"
                            : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                        )}
                      >
                        <span>{opt.label}</span>
                        {weeklyTimeMinutes === opt.mins ? (
                          <Check className="h-4 w-4 text-accent" strokeWidth={1.8} />
                        ) : null}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {step === 4 ? (
                <div>
                  <h1 className="text-xl font-medium tracking-tight text-text-primary sm:text-2xl">
                    Confirm your virtual starting cash
                  </h1>
                  <p className="mt-1.5 text-sm text-text-secondary">
                    Everything in idkStock is designed for India in Indian Rupees (INR) across NSE
                    companies, Nifty ETFs, gilt bonds, and gold.
                  </p>
                  <div className="mt-5 grid gap-3">
                    <button
                      type="button"
                      onClick={() => setPreferredCurrency("INR")}
                      className={cn(
                        "rounded-xl border p-5 text-left transition-all",
                        preferredCurrency === "INR"
                          ? "border-accent bg-accent-soft"
                          : "border-border-subtle bg-bg-surface/65 hover:border-border-strong"
                      )}
                    >
                      <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                        Indian Rupees (INR)
                      </span>
                      <p className="mt-1.5 tabular-nums text-2xl font-medium text-text-primary">
                        ₹10,00,000
                      </p>
                      <span className="mt-1 block text-xs text-text-secondary">
                        Starting virtual practice balance for NSE &amp; ETF markets
                      </span>
                    </button>
                  </div>
                </div>
              ) : null}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={step === 0 || submitting}
              onClick={() => setStep((s) => Math.max(0, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.6} />
              Back
            </Button>

            {step < totalSteps - 1 ? (
              <Button
                type="button"
                variant="chrome"
                size="lg"
                onClick={() => setStep((s) => s + 1)}
              >
                Continue
                <ArrowRight className="h-4 w-4" strokeWidth={1.6} />
              </Button>
            ) : (
              <Button
                type="button"
                variant="chrome"
                size="lg"
                onClick={submitOnboarding}
                disabled={submitting}
              >
                {submitting ? "Creating your space..." : "Finish setup"}
              </Button>
            )}
          </div>
        </div>

        <div className="mt-6 flex justify-center">
          <Disclaimer />
        </div>
      </div>
    </div>
  );
}
