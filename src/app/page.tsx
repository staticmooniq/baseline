"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Check, Moon, Sun } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";
import { AccentSwitcher } from "@/components/ui/accent-switcher";
import { Disclaimer } from "@/components/disclaimer";
import {
  FadeSlide,
  ScrollParallaxLayer,
  ScrollProgressBar,
  SignatureHeroChart,
} from "@/components/motion/primitives";
import { ScrollCompoundingSection, ScrollLoopTimeline } from "@/components/motion/scroll-visuals";

const PLAIN_TRANSLATIONS = [
  {
    plain: "Buy/sell at my price",
    technical: "Limit order",
    note: "Wait for the exact price you choose.",
  },
  {
    plain: "Safety exit",
    technical: "Stop-loss",
    note: "Cap a loss automatically if price drops.",
  },
  {
    plain: "Biggest drop from your peak",
    technical: "Max drawdown",
    note: "How bumpy the worst dip was.",
  },
  {
    plain: "Spread across different things",
    technical: "Diversification",
    note: "Avoid putting every rupee in one place.",
  },
];

const CURRICULUM_PREVIEW = [
  {
    num: "01",
    title: "Foundations",
    detail: "Inflation, compounding, banks, and risk vs return",
    live: true,
  },
  {
    num: "02",
    title: "Markets 101",
    detail: "Stocks, bonds, ETFs, order books, and market hours",
    live: true,
  },
  {
    num: "03",
    title: "Analysis",
    detail: "Reading company numbers and chart indicators",
    live: true,
  },
  {
    num: "04",
    title: "Strategy & Risk",
    detail: "Trade sizing, safety exits, and staying calm",
    live: true,
  },
  {
    num: "05",
    title: "Portfolio Management",
    detail: "Rebalancing, benchmarks, and steady monthly plans",
    live: true,
  },
  {
    num: "06",
    title: "FinTech Today",
    detail: "UPI, digital rails, AI tools, and market rules",
    live: true,
  },
];

export default function LandingPage() {
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Landing page scroll progress" />
      {/* Frosted navigation */}
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2 text-base font-semibold tracking-tight">
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            <span>{BRAND.name}</span>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            <AccentSwitcher className="hidden sm:inline-flex" />
            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:text-text-primary"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>
            <Link
              href="/auth/login"
              className="rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:text-text-primary"
            >
              Sign in
            </Link>
            <Link href="/auth/signup">
              <Button size="sm">Get started</Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Signature Hero */}
      <section className="relative overflow-hidden border-b border-border-subtle">
        <ScrollParallaxLayer offset={46} className="pointer-events-none absolute inset-0">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl"
          />
          <SignatureHeroChart />
        </ScrollParallaxLayer>

        <div className="relative mx-auto max-w-6xl px-4 pb-24 pt-20 sm:px-6 sm:pb-32 sm:pt-28">
          <FadeSlide>
            <p className="text-xs font-medium uppercase tracking-widest text-accent">
              100% Virtual Practice · Plain English
            </p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold tracking-tight text-text-primary sm:text-6xl sm:leading-[1.08]">
              Master{" "}
              <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                investing
              </span>{" "}
              before you risk a single rupee.
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-text-secondary sm:text-lg">
              Short lessons with real-life Indian examples, a realistic virtual trading simulator
              for NSE stocks and ETFs, and clear feedback built for beginners in India.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link href="/auth/signup">
                <Button size="lg">
                  Start learning free
                  <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </Link>
              <Link
                href="/auth/login"
                className="text-sm text-text-secondary transition-colors hover:text-text-primary"
              >
                I already have an account
              </Link>
            </div>
            <div className="mt-6">
              <Disclaimer />
            </div>
          </FadeSlide>
        </div>
      </section>

      {/* Core Loop — Editorial Split Layout (not a generic card grid) */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-12 lg:grid-cols-[1fr_1.15fr] lg:items-start">
          <FadeSlide>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              From zero clue to{" "}
              <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                real confidence
              </span>{" "}
              in three calm steps.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-text-secondary sm:text-base">
              Most finance apps throw tickers and acronyms at you on day one. Here, every idea is
              explained with everyday stories first — then you try it directly inside the simulator.
            </p>
          </FadeSlide>

          <ScrollLoopTimeline />
        </div>
      </section>

      {/* Scroll-driven educational curve: compounding vs idle cash */}
      <ScrollCompoundingSection />

      {/* Plain Language Translation Table */}
      <section className="border-y border-border-subtle bg-bg-surface/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <FadeSlide>
            <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Human words first.{" "}
              <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                Jargon
              </span>{" "}
              only when you ask.
            </h2>
            <p className="mt-2 max-w-xl text-sm text-text-secondary">
              Every screen puts plain English upfront and tucks the formal term into a quick
              &ldquo;What does this mean?&rdquo; explainer.
            </p>
          </FadeSlide>

          <div className="mt-10 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-surface">
            {PLAIN_TRANSLATIONS.map((row, idx) => (
              <FadeSlide
                key={row.technical}
                delay={idx * 0.04}
                className="grid gap-2 px-5 py-4 sm:grid-cols-[1.2fr_0.9fr_1.5fr] sm:items-center sm:gap-4"
              >
                <span className="text-sm font-medium text-text-primary">{row.plain}</span>
                <span className="text-xs font-mono text-text-muted">({row.technical})</span>
                <span className="text-sm text-text-secondary">{row.note}</span>
              </FadeSlide>
            ))}
          </div>
        </div>
      </section>

      {/* Curriculum Roadmap */}
      <section className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <FadeSlide>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">
                Six tracks from{" "}
                <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                  day one
                </span>{" "}
                to portfolio fluency.
              </h2>
              <p className="mt-2 text-sm text-text-secondary">
                All six structured courses — from money basics to digital finance — are ready
                whenever you are.
              </p>
            </div>
            <Link href="/auth/signup">
              <Button variant="secondary" size="sm">
                Pick your starting path
              </Button>
            </Link>
          </div>
        </FadeSlide>

        <div className="mt-10 divide-y divide-border-subtle border-y border-border-subtle">
          {CURRICULUM_PREVIEW.map((c, idx) => (
            <FadeSlide
              key={c.num}
              delay={idx * 0.03}
              className="flex flex-wrap items-center justify-between gap-4 py-4"
            >
              <div className="flex items-baseline gap-4">
                <span className="tabular-nums font-mono text-xs text-text-muted">{c.num}</span>
                <div>
                  <h3 className="text-sm font-medium text-text-primary">{c.title}</h3>
                  <p className="text-xs text-text-secondary">{c.detail}</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-accent-soft px-2.5 py-0.5 text-xs font-medium text-accent">
                <Check className="h-3 w-3" strokeWidth={1.75} />
                Available now
              </span>
            </FadeSlide>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border-subtle py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-text-muted sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <span>{BRAND.name} · Made by Vismay</span>
            <Link href="/about" className="hover:text-text-primary">
              About
            </Link>
            <Link href="/credits" className="hover:text-text-primary">
              Credits
            </Link>
            <Link href="/corrections" className="hover:text-text-primary">
              Corrections
            </Link>
          </div>
          <Disclaimer />
        </div>
      </footer>
    </div>
  );
}
