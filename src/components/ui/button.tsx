"use client";

import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium tracking-[-0.015em] transition-all duration-fast active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45",
  {
    variants: {
      variant: {
        primary:
          "btn-shine bg-accent text-accent-contrast border border-white/20 shadow-surface hover:bg-accent-hover hover:shadow-[0_0_22px_rgba(79,140,255,0.28)]",
        chrome:
          "btn-shine border border-[var(--chrome-border)] [background:var(--chrome-bg)] text-[var(--chrome-ink)] shadow-surface hover:brightness-105",
        secondary:
          "liquid-glass text-text-primary hover:bg-bg-elevated/90",
        ghost: "text-text-secondary hover:text-text-primary hover:bg-bg-subtle/70",
        outline:
          "border border-border-strong bg-transparent text-text-primary hover:bg-bg-elevated/60",
        danger: "bg-loss-soft text-loss border border-loss/25 hover:bg-loss/20",
      },
      size: {
        sm: "h-9 px-3.5 text-xs rounded-full",
        md: "h-10 px-4 text-sm",
        lg: "h-11 px-6 text-sm rounded-full",
        icon: "h-9 w-9 rounded-full",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button ref={ref} className={cn(buttonVariants({ variant, size }), className)} {...props} />
  )
);
Button.displayName = "Button";

/**
 * Tactile text-roll CTA with dual stacked label and rotating circular arrow chip.
 */
export function RollLabel({
  children,
  hoverText,
  className,
}: {
  children: React.ReactNode;
  hoverText?: string;
  className?: string;
}) {
  return (
    <span className={cn("btn-roll", className)}>
      <span className="btn-roll__label">
        <span className="btn-roll__inner">
          <span>{children}</span>
          <span aria-hidden="true">{hoverText ?? children}</span>
        </span>
      </span>
      <span className="btn-roll__chip" aria-hidden="true">
        <ArrowRight className="h-3.5 w-3.5" strokeWidth={2} />
      </span>
    </span>
  );
}
