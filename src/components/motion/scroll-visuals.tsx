"use client";

import React, { useRef, useState } from "react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "framer-motion";
import { BookOpen, CandlestickChart, PieChart } from "lucide-react";
import { useSafeReducedMotion } from "@/components/motion/primitives";

const LOOP_STEPS = [
  {
    step: "01",
    title: "1. Learn one clear concept",
    body: "Interactive calculators and plain-language tooltips explain inflation, compounding, and market orders without talking down to you.",
    icon: BookOpen,
  },
  {
    step: "02",
    title: "2. Apply it with ₹10,00,000 virtual cash",
    body: "Practise on Indian NSE companies, Nifty ETFs, gold, and government-bond funds with realistic brokerage, IST market hours, and live-feeling price movement.",
    icon: CandlestickChart,
  },
  {
    step: "03",
    title: "3. See how your portfolio changes",
    body: "Watch your cash vs invested mix adapt in real time and ask the built-in Study Guide whenever a finance word feels fuzzy.",
    icon: PieChart,
  },
];

/**
 * Scroll-linked vertical spine that illuminates sequentially as users read the 3-step core loop.
 */
export function ScrollLoopTimeline() {
  const reduced = useSafeReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start 80%", "end 55%"],
  });
  const scaleY = useSpring(scrollYProgress, { stiffness: 140, damping: 24, restDelta: 0.001 });
  const [activeIndex, setActiveIndex] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    const idx = v > 0.65 ? 2 : v > 0.28 ? 1 : 0;
    setActiveIndex((prev) => (prev === idx ? prev : idx));
  });

  return (
    <div ref={containerRef} className="relative pl-10 sm:pl-12">
      {/* Background rail centered at 12px (matching 24px circle at left-0) */}
      <div
        aria-hidden="true"
        className="absolute bottom-10 left-[11px] top-10 w-[2px] bg-border-subtle"
      />
      {/* Active Accent progress spine */}
      {reduced ? (
        <div
          aria-hidden="true"
          className="absolute bottom-10 left-[11px] top-10 w-[2px] bg-accent"
        />
      ) : (
        <motion.div
          aria-hidden="true"
          style={{ scaleY }}
          className="absolute bottom-10 left-[11px] top-10 w-[2px] origin-top bg-accent"
        />
      )}

      <div className="divide-y divide-border-subtle border-y border-border-subtle">
        {LOOP_STEPS.map((item, idx) => {
          const Icon = item.icon;
          const lit = reduced || idx <= activeIndex;
          return (
            <motion.div
              key={item.step}
              initial={reduced ? { opacity: 1 } : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-40px" }}
              transition={{ duration: 0.35, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              className="relative flex gap-4 py-6"
            >
              {/* Milestone node centered dead-on the 12px spine */}
              <motion.span
                aria-hidden="true"
                animate={reduced ? undefined : { scale: lit ? 1.08 : 1 }}
                transition={{ type: "spring", stiffness: 300, damping: 22 }}
                className={`absolute -left-10 top-7 flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-mono transition-colors duration-300 sm:-left-12 ${
                  lit
                    ? "border-accent bg-accent text-accent-contrast shadow-sm"
                    : "border-border-strong bg-bg-surface text-text-muted"
                }`}
              >
                {idx + 1}
              </motion.span>

              <Icon
                className={`mt-0.5 h-5 w-5 shrink-0 transition-colors duration-300 ${
                  lit ? "text-accent" : "text-text-muted"
                }`}
                strokeWidth={1.5}
              />
              <div>
                <h3 className="text-base font-medium text-text-primary">{item.title}</h3>
                <p className="mt-1 text-sm leading-relaxed text-text-secondary">{item.body}</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

interface CurveSample {
  year: number;
  x: number;
  yComp: number;
  yCash: number;
  compValue: number;
  cashRealValue: number;
}

const CHART_W = 540;
const CHART_H = 260;
const PAD_X = 28;
const PAD_Y = 22;
const MAX_COMP = 67275; // 10,000 * 1.1^20

const SAMPLES: CurveSample[] = Array.from({ length: 21 }, (_, year) => {
  const compValue = Math.round(10000 * Math.pow(1.1, year));
  const cashRealValue = Math.round(10000 / Math.pow(1.06, year));
  const x = PAD_X + (year / 20) * (CHART_W - PAD_X * 2);
  const yComp = CHART_H - PAD_Y - (compValue / MAX_COMP) * (CHART_H - PAD_Y * 2);
  const yCash = CHART_H - PAD_Y - (cashRealValue / MAX_COMP) * (CHART_H - PAD_Y * 2);
  return { year, x, yComp, yCash, compValue, cashRealValue };
});

function buildSvgPath(points: Array<{ x: number; y: number }>): string {
  return points
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
}

const COMPOUND_PATH = buildSvgPath(SAMPLES.map((s) => ({ x: s.x, y: s.yComp })));
const CASH_PATH = buildSvgPath(SAMPLES.map((s) => ({ x: s.x, y: s.yCash })));

/**
 * Interactive scroll-scrubbed mathematical curve comparing compounding vs idle cash under inflation.
 */
export function ScrollCompoundingSection() {
  const reduced = useSafeReducedMotion();
  const sectionRef = useRef<HTMLElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 75%", "end 45%"],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 26,
    restDelta: 0.001,
  });

  const pathProgress = useTransform(smooth, [0, 1], [0.08, 1]);
  const dotX = useTransform(
    smooth,
    SAMPLES.map((s) => s.year / 20),
    SAMPLES.map((s) => s.x)
  );
  const dotY = useTransform(
    smooth,
    SAMPLES.map((s) => s.year / 20),
    SAMPLES.map((s) => s.yComp)
  );

  const [yearIndex, setYearIndex] = useState(reduced ? 20 : 1);

  useMotionValueEvent(smooth, "change", (latest) => {
    if (reduced) return;
    const yr = Math.min(20, Math.max(0, Math.round(latest * 20)));
    setYearIndex((prev) => (prev === yr ? prev : yr));
  });

  const current = SAMPLES[reduced ? 20 : yearIndex] ?? SAMPLES[20]!;

  return (
    <section
      ref={sectionRef}
      aria-labelledby="scroll-compounding-heading"
      className="border-t border-border-subtle bg-bg-surface/35"
    >
      <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.92fr_1.08fr] lg:items-center">
          <div className="space-y-5 lg:sticky lg:top-24">
            <p className="text-xs font-medium uppercase tracking-widest text-accent">
              {reduced ? "Illustrative curve" : "Scroll to scrub 20 years"}
            </p>
            <h2
              id="scroll-compounding-heading"
              className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl"
            >
              Time beats{" "}
              <span className="bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-hover)] bg-clip-text text-transparent">
                timing
              </span>{" "}
              every single time.
            </h2>
            <p className="text-sm leading-relaxed text-text-secondary sm:text-base">
              Leaving ₹10,000 sitting idle quietly shrinks what it can buy when everyday prices rise
              6% a year. Putting it to work so past gains earn their own gains changes the whole
              shape of the curve.
            </p>

            {/* Live tabular figures scrubbed by scroll position */}
            <div className="grid grid-cols-3 gap-3 rounded-xl border border-border-subtle bg-bg-surface p-4 shadow-surface">
              <div>
                <span className="block text-[11px] text-text-muted">Time horizon</span>
                <span className="mt-1 block text-lg font-semibold tabular-nums text-text-primary">
                  Year {current.year}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-text-muted">Growing (10%/yr)</span>
                <span className="mt-1 block text-lg font-semibold tabular-nums text-gain">
                  ₹{current.compValue.toLocaleString("en-IN")}
                </span>
              </div>
              <div>
                <span className="block text-[11px] text-text-muted">Idle cash power</span>
                <span className="mt-1 block text-lg font-semibold tabular-nums text-text-secondary">
                  ₹{current.cashRealValue.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-text-muted">
              Illustrative math example starting from ₹10,000 once · Educational simulation only.
            </p>
          </div>

          {/* Scroll-driven chart card */}
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5 shadow-surface sm:p-6">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-text-primary">
                  <span className="h-2 w-2 rounded-full bg-accent" />
                  Growing on top of growth
                </span>
                <span className="inline-flex items-center gap-1.5 text-text-muted">
                  <span className="h-0.5 w-3 bg-text-muted" />
                  Cash vs 6% price rises
                </span>
              </div>
              <span className="tabular-nums font-mono text-[11px] text-text-muted">
                Year {current.year} / 20
              </span>
            </div>

            <div className="relative w-full">
              <svg
                viewBox={`0 0 ${CHART_W} ${CHART_H}`}
                role="img"
                aria-label="Scroll-animated illustration comparing compounded returns versus idle cash eroded by inflation over 20 years"
                className="h-auto w-full"
              >
                {/* Hairline reference grid */}
                {[0.25, 0.5, 0.75, 1].map((t) => {
                  const yPos = CHART_H - PAD_Y - t * (CHART_H - PAD_Y * 2);
                  return (
                    <line
                      key={t}
                      x1={PAD_X}
                      y1={yPos}
                      x2={CHART_W - PAD_X}
                      y2={yPos}
                      stroke="var(--border-subtle)"
                      strokeDasharray="3 4"
                    />
                  );
                })}

                {/* Flat / eroding cash comparison path */}
                <motion.path
                  d={CASH_PATH}
                  fill="none"
                  stroke="var(--text-muted)"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                  style={reduced ? undefined : { pathLength: pathProgress }}
                />

                {/* Compounding Cobalt curve */}
                <motion.path
                  d={COMPOUND_PATH}
                  fill="none"
                  stroke="var(--accent-primary)"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={reduced ? undefined : { pathLength: pathProgress }}
                />

                {/* Animated travel marker */}
                {reduced ? (
                  <circle
                    cx={SAMPLES[20]!.x}
                    cy={SAMPLES[20]!.yComp}
                    r="5"
                    fill="var(--accent-primary)"
                  />
                ) : (
                  <motion.circle
                    cx={dotX}
                    cy={dotY}
                    r="5.5"
                    fill="var(--accent-primary)"
                    stroke="var(--bg-surface)"
                    strokeWidth="2"
                  />
                )}
              </svg>
            </div>

            <div className="mt-2 flex justify-between px-2 text-[11px] tabular-nums text-text-muted">
              <span>Year 0 (₹10,000)</span>
              <span>Year 10</span>
              <span>Year 20</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
