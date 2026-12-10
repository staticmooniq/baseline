"use client";

import React, { useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";

const PALETTE = [
  "#3B82F6", // Accent Cobalt
  "#64748B", // Slate
  "#14B8A6", // Calm Teal
  "#8B5CF6", // Muted Indigo
  "#F59E0B", // Warm Ochre
  "#94A3B8", // Light Slate
];

export interface AllocationSlice {
  name: string;
  value: number;
  valueDisplay: string;
  percent: number;
}

export function AllocationRing({ slices, title }: { slices: AllocationSlice[]; title: string }) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const activeSlice = activeIndex !== null ? (slices[activeIndex] ?? null) : null;

  if (slices.length === 0) {
    return null;
  }

  return (
    <div
      className="rounded-xl border border-border-subtle bg-bg-surface p-5 shadow-surface"
      aria-label={title}
    >
      <h3 className="text-sm font-medium text-text-primary">{title}</h3>
      <div className="mt-4 grid items-center gap-6 sm:grid-cols-[190px_1fr]">
        <div className="relative h-[190px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                innerRadius={56}
                outerRadius={82}
                paddingAngle={2}
                stroke="none"
                animationDuration={500}
                onMouseEnter={(_, idx) => setActiveIndex(idx)}
                onMouseLeave={() => setActiveIndex(null)}
              >
                {slices.map((entry, idx) => (
                  <Cell
                    key={entry.name}
                    fill={PALETTE[idx % PALETTE.length]}
                    opacity={activeIndex === null || activeIndex === idx ? 1 : 0.4}
                    className="cursor-pointer transition-opacity duration-fast"
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="tabular-nums text-lg font-semibold text-text-primary">
              {activeSlice ? `${activeSlice.percent}%` : `${slices.length}`}
            </span>
            <span className="max-w-[96px] truncate text-[11px] text-text-secondary">
              {activeSlice ? activeSlice.name : "Categories"}
            </span>
          </div>
        </div>

        <ul className="space-y-2.5">
          {slices.map((slice, idx) => (
            <li
              key={slice.name}
              onMouseEnter={() => setActiveIndex(idx)}
              onMouseLeave={() => setActiveIndex(null)}
              className="flex cursor-default items-center justify-between gap-3 rounded-md px-2 py-1 text-sm transition-colors hover:bg-bg-elevated"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                />
                <span className="truncate text-text-secondary">{slice.name}</span>
              </div>
              <div className="flex items-center gap-3 shrink-0 tabular-nums">
                <span className="text-text-primary font-medium">{slice.percent}%</span>
                <span className="text-xs text-text-muted">{slice.valueDisplay}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
