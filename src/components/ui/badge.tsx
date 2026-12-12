import * as React from "react";
import { cn } from "@/lib/utils";

type BadgeTone = "neutral" | "accent" | "gain" | "loss" | "warning";

const TONE_CLASSES: Record<BadgeTone, string> = {
  neutral: "bg-bg-elevated/80 text-text-secondary border-border-subtle",
  accent: "bg-accent-soft text-accent border-accent/25",
  gain: "bg-gain-soft text-gain border-gain/25",
  loss: "bg-loss-soft text-loss border-loss/25",
  warning: "bg-warning-soft text-warning border-warning/25",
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
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-[0.04em]",
        TONE_CLASSES[tone],
        className
      )}
    >
      {children}
    </span>
  );
}
