"use client";

import React, { useState } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import { HelpCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export interface TermTooltipProps {
  plainLabel: string;
  formalTerm: string;
  explanation: string;
  example?: string;
  compact?: boolean;
  className?: string;
}

export function TermTooltip({
  plainLabel,
  formalTerm,
  explanation,
  example,
  compact = false,
  className,
}: TermTooltipProps) {
  const [open, setOpen] = useState(false);

  return (
    <Tooltip.Provider delayDuration={180}>
      <Tooltip.Root open={open} onOpenChange={setOpen}>
        <span className={cn("inline-flex items-center gap-1.5", className)}>
          <span>{plainLabel}</span>
          <Tooltip.Trigger asChild>
            <button
              type="button"
              onClick={() => setOpen((prev) => !prev)}
              aria-label={`What does ${plainLabel} (${formalTerm}) mean?`}
              className="liquid-glass inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-normal text-text-secondary transition-colors hover:text-text-primary"
            >
              <HelpCircle className="h-3 w-3 text-accent" strokeWidth={1.6} />
              {!compact ? <span className="hidden sm:inline">What does this mean?</span> : null}
            </button>
          </Tooltip.Trigger>
        </span>
        <Tooltip.Portal>
          <Tooltip.Content
            sideOffset={6}
            className="glass-modal liquid-glass z-50 max-w-xs rounded-xl p-4 text-xs shadow-floating"
          >
            <div className="font-medium text-text-primary">
              {plainLabel}{" "}
              <span className="font-mono text-[11px] font-normal text-text-muted">
                ({formalTerm})
              </span>
            </div>
            <p className="mt-1.5 leading-relaxed text-text-secondary">{explanation}</p>
            {example ? (
              <p className="mt-2.5 rounded-lg border border-border-subtle bg-bg-subtle/60 px-2.5 py-2 text-[11px] leading-relaxed text-text-secondary">
                Example: {example}
              </p>
            ) : null}
            <Tooltip.Arrow className="fill-border-strong" />
          </Tooltip.Content>
        </Tooltip.Portal>
      </Tooltip.Root>
    </Tooltip.Provider>
  );
}
