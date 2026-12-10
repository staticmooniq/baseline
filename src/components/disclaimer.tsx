import { Info } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";

export function Disclaimer({ className }: { className?: string }) {
  return (
    <p className={cn("inline-flex items-center gap-1.5 text-xs text-text-muted", className)}>
      <Info className="h-3.5 w-3.5 shrink-0" strokeWidth={1.5} aria-hidden="true" />
      <span>{BRAND.disclaimer}</span>
    </p>
  );
}
