"use client";

import React, { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "framer-motion";
import Lenis from "lenis";
import { useUiStore } from "@/stores/ui-store";

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 10_000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const accent = useUiStore((s) => s.accent);
  const setAccent = useUiStore((s) => s.setAccent);

  // Sync theme & accent attributes on <html> and restore saved preferences
  useEffect(() => {
    const saved = window.localStorage.getItem("idkstock_theme");
    if (saved === "light" || saved === "dark") {
      setTheme(saved);
    }
    const savedAccent = window.localStorage.getItem("idkstock_accent");
    if (
      savedAccent === "cobalt" ||
      savedAccent === "emerald" ||
      savedAccent === "amber" ||
      savedAccent === "violet" ||
      savedAccent === "rose"
    ) {
      setAccent(savedAccent);
    }
  }, [setTheme, setAccent]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    window.localStorage.setItem("idkstock_theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-accent", accent);
    window.localStorage.setItem("idkstock_accent", accent);
  }, [accent]);

  // Low-end device blur graceful fallback + lightweight PWA offline shell
  useEffect(() => {
    const conn = (navigator as { connection?: { saveData?: boolean } }).connection;
    const lowCores =
      typeof navigator.hardwareConcurrency === "number" && navigator.hardwareConcurrency <= 2;
    if (lowCores || conn?.saveData) {
      document.documentElement.setAttribute("data-low-power", "true");
    }
    if ("serviceWorker" in navigator) {
      if (process.env.NODE_ENV === "production") {
        navigator.serviceWorker.register("/sw.js").catch(() => undefined);
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => regs.forEach((r) => r.unregister()))
          .catch(() => undefined);
      }
    }
  }, []);

  // Buttery, balanced smooth scrolling (respects prefers-reduced-motion)
  useEffect(() => {
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 0.95,
    });
    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </QueryClientProvider>
  );
}
