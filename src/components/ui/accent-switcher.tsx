"use client";

import React from "react";
import { AccentPreset, useUiStore } from "@/stores/ui-store";
import { cn } from "@/lib/utils";

const PRESETS: Array<{ id: AccentPreset; label: string; swatch: string }> = [
  { id: "cobalt", label: "Cobalt blue", swatch: "#3b82f6" },
  { id: "emerald", label: "Emerald green", swatch: "#10b981" },
  { id: "amber", label: "Warm amber", swatch: "#f59e0b" },
  { id: "violet", label: "Soft violet", swatch: "#8b5cf6" },
  { id: "rose", label: "Coral rose", swatch: "#f43f5e" },
];

/**
 * Temporary accent color palette switcher for previewing theme accents across the app.
 */
export function AccentSwitcher({ className }: { className?: string }) {
  const accent = useUiStore((s) => s.accent);
  const setAccent = useUiStore((s) => s.setAccent);

  return (
    <div
      role="group"
      aria-label="Accent color theme"
      className={cn(
        "inline-flex items-center gap-1 rounded-md border border-border-subtle bg-bg-surface px-1.5 py-1",
        className
      )}
    >
      {PRESETS.map((p) => {
        const active = accent === p.id;
        return (
          <button
            key={p.id}
            type="button"
            onClick={() => setAccent(p.id)}
            aria-label={`Use ${p.label} accent`}
            aria-pressed={active}
            title={p.label}
            className={cn(
              "h-4 w-4 rounded-full transition-transform duration-150",
              active
                ? "scale-110 ring-2 ring-text-primary ring-offset-1 ring-offset-bg-surface"
                : "opacity-75 hover:opacity-100"
            )}
            style={{ backgroundColor: p.swatch }}
          />
        );
      })}
    </div>
  );
}
