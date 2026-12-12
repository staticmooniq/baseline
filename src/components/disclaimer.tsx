import { Info } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p
      className={cn(
        "inline-flex items-center gap-1.5 font-mono text-[11px] tracking-[0.02em] text-text-muted",
        className
      )}
    >
      <Info className="h-3.5 w-3.5 shrink-0 text-accent/80" strokeWidth={1.6} aria-hidden="true" />
      <span>{BRAND.disclaimer}</span>
    </p>
  );
}
