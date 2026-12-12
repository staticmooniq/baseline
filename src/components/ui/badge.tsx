import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "accent" | "gain" | "loss" | "warning";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-bg-elevated/80 text-text-secondary",
  accent: "bg-accent-soft text-accent",
  gain: "bg-gain-soft text-gain",
  loss: "bg-loss-soft text-loss",
  warning: "bg-warning-soft text-warning",
};

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: BadgeTone;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.04em]",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
