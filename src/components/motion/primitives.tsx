"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";

/**
 * SSR-safe reduced-motion check that prevents server/client hydration text mismatches (#418).
 */
export function useSafeReducedMotion(): boolean {
  const raw = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted ? Boolean(raw) : false;
}

export function FadeSlide({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  return (
    <motion.div
      initial={reduced ? { opacity: 1 } : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={{ duration: 0.36, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export function CountUpNumber({
  value,
  formatter,
  className,
}: {
  value: number;
  formatter: (n: number) => string;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    if (reduced) {
      setDisplay(value);
      prevRef.current = value;
      return;
    }

    const start = prevRef.current;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) {
      setDisplay(value);
      return;
    }

    const duration = 420;
    const startTime = performance.now();
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Cubic ease-out
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(start + diff * eased);
      if (t < 1) {
        raf = requestAnimationFrame(step);
      } else {
        prevRef.current = value;
      }
    };

    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduced]);

  return <span className={className}>{formatter(display)}</span>;
}

export function SuccessCheck({ className }: { className?: string }) {
  const reduced = useSafeReducedMotion();
  return (
    <svg
      viewBox="0 0 36 36"
      className={className ?? "h-9 w-9 text-gain"}
      fill="none"
      aria-hidden="true"
    >
      <circle cx="18" cy="18" r="16" stroke="currentColor" strokeOpacity="0.25" strokeWidth="2" />
      <motion.path
        d="M11 18.5L15.8 23L25 13.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/**
 * Signature landing hero line chart that subtly draws in across the background.
 */
export function SignatureHeroChart() {
  const reduced = useSafeReducedMotion();
  const path =
    "M 0 260 C 90 250, 140 210, 210 220 C 280 230, 320 175, 400 185 C 470 194, 530 140, 620 148 C 700 154, 760 112, 850 118 C 930 124, 1020 68, 1200 48";

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 bottom-0 top-12 overflow-hidden opacity-45"
    >
      <svg viewBox="0 0 1200 320" preserveAspectRatio="none" className="h-full w-full">
        <defs>
          <linearGradient id="heroLineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <motion.path
          d={`${path} L 1200 320 L 0 320 Z`}
          fill="url(#heroLineGrad)"
          initial={reduced ? { opacity: 1 } : { opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 1.2, delay: 0.35 }}
        />
        <motion.path
          d={path}
          fill="none"
          stroke="var(--accent-primary)"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
          initial={reduced ? { pathLength: 1 } : { pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
    </div>
  );
}

/**
 * Hairline scroll-progress bar fixed subtly at the top of the viewport.
 * Runs exclusively via GPU scaleX transform and honors prefers-reduced-motion.
 */
export function ScrollProgressBar({
  className,
  ariaLabel = "Reading and page scroll progress",
}: {
  className?: string;
  ariaLabel?: string;
}) {
  const reduced = useSafeReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 240,
    damping: 30,
    restDelta: 0.001,
  });

  if (reduced) return null;

  return (
    <motion.div
      role="progressbar"
      aria-label={ariaLabel}
      aria-valuemin={0}
      aria-valuemax={100}
      className={
        className ??
        "pointer-events-none fixed inset-x-0 top-0 z-50 h-[2px] origin-left bg-accent/90"
      }
      style={{ scaleX }}
    />
  );
}

/**
 * Gentle GPU-only vertical parallax depth layer driven by scroll position.
 */
export function ScrollParallaxLayer({
  children,
  offset = 44,
  className,
}: {
  children: React.ReactNode;
  offset?: number;
  className?: string;
}) {
  const reduced = useSafeReducedMotion();
  const ref = useRef<HTMLDivElement | null>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start start", "end start"],
  });
  const y = useTransform(scrollYProgress, [0, 1], [0, reduced ? 0 : offset]);
  const opacity = useTransform(scrollYProgress, [0, 0.8, 1], [1, 0.72, 0.28]);

  return (
    <motion.div ref={ref} style={reduced ? undefined : { y, opacity }} className={className}>
      {children}
    </motion.div>
  );
}

/**
 * Displays live percentage read + thin GPU progress strip synced to document scroll.
 */
export function LessonScrollMeter() {
  const reduced = useSafeReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 260, damping: 32, restDelta: 0.001 });
  const [percent, setPercent] = useState(0);

  useMotionValueEvent(scrollYProgress, "change", (latest) => {
    const next = Math.min(100, Math.max(0, Math.round(latest * 100)));
    setPercent((prev) => (prev === next ? prev : next));
  });

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-[11px] text-text-muted">
        <span>In this lesson</span>
        <span className="tabular-nums font-medium text-text-secondary">
          {reduced ? "Reading view" : `${percent}% read`}
        </span>
      </div>
      <div className="h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
        {reduced ? (
          <div className="h-full w-full bg-accent/50" />
        ) : (
          <motion.div className="h-full origin-left bg-accent" style={{ scaleX }} />
        )}
      </div>
    </div>
  );
}
