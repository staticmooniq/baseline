"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { NotebookPen } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface JournalItem {
  id: string;
  symbol: string;
  name: string;
  portfolioName: string;
  side: string;
  orderType: string;
  quantity: string;
  fillPriceDisplay: string | null;
  reasonText: string;
  confidenceLevel: number;
  outcomePnlMinor: string | null;
  outcomePnlDisplay: string | null;
  reflectionPrompt: string | null;
  reflectionText: string | null;
  createdAt: string;
}

export default function JournalPage() {
  const queryClient = useQueryClient();
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [savingId, setSavingId] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ entries: JournalItem[] }>({
    queryKey: ["journal"],
    queryFn: async () => {
      const r = await fetch("/api/journal");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function saveReflection(id: string) {
    const text = drafts[id]?.trim();
    if (!text) return;
    setSavingId(id);
    try {
      const r = await fetch(`/api/journal/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reflectionText: text }),
      });
      if (r.ok) {
        queryClient.invalidateQueries({ queryKey: ["journal"] });
      }
    } finally {
      setSavingId(null);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="liquid-glass mx-auto max-w-4xl rounded-2xl p-8 text-center">
        <p className="text-sm text-text-secondary">We couldn&apos;t load your trade journal.</p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary">
            Trade Journal
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Writing down why you placed each trade turns every simulated win or mistake into real
            pattern recognition.
          </p>
        </div>
        <Link href="/trade">
          <Button size="sm" variant="chrome">
            New virtual trade
          </Button>
        </Link>
      </div>

      {data.entries.length === 0 ? (
        <div className="liquid-glass rounded-2xl p-10 text-center">
          <NotebookPen className="mx-auto h-6 w-6 text-text-muted" strokeWidth={1.6} />
          <p className="mt-3 text-sm text-text-secondary">
            No trade notes yet. When placing your next order in Trade, jot down a sentence in
            &ldquo;Why are you making this trade?&rdquo;
          </p>
          <Link href="/trade">
            <Button size="sm" variant="chrome" className="mt-4">
              Go to Trade
            </Button>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {data.entries.map((entry) => {
            const hasOutcome = entry.outcomePnlDisplay !== null;
            const isGain = Number(entry.outcomePnlMinor ?? "0") >= 0;

            return (
              <div key={entry.id} className="liquid-glass rounded-2xl p-6 shadow-surface">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono font-semibold text-text-primary">
                      {entry.symbol}
                    </span>
                    <Badge>{entry.side === "BUY" ? "Buy" : "Sell"}</Badge>
                    <span className="font-mono text-xs text-text-muted">
                      {entry.quantity} units{" "}
                      {entry.fillPriceDisplay ? `at ${entry.fillPriceDisplay}` : ""}
                    </span>
                    <span className="text-xs text-text-muted">
                      · Confidence {entry.confidenceLevel}/5
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    {hasOutcome ? (
                      <Badge tone={isGain ? "gain" : "loss"}>
                        Result: {entry.outcomePnlDisplay}
                      </Badge>
                    ) : null}
                    <span className="font-mono text-text-muted">
                      {new Date(entry.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>

                <p className="mt-3.5 text-sm text-text-secondary">
                  <strong className="font-medium text-text-primary">Why I placed this: </strong>
                  {entry.reasonText}
                </p>

                {entry.reflectionPrompt ? (
                  <div className="mt-4 rounded-xl border border-border-subtle bg-bg-surface/65 p-4">
                    <p className="text-xs font-medium text-accent">{entry.reflectionPrompt}</p>
                    {entry.reflectionText ? (
                      <p className="mt-2 text-xs leading-relaxed text-text-primary">
                        Your reflection: {entry.reflectionText}
                      </p>
                    ) : (
                      <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                        <input
                          type="text"
                          value={drafts[entry.id] ?? ""}
                          onChange={(e) =>
                            setDrafts((prev) => ({ ...prev, [entry.id]: e.target.value }))
                          }
                          placeholder="Jot down one takeaway..."
                          className="h-9 flex-1 rounded-lg border border-border-subtle bg-bg-surface px-3 text-xs text-text-primary focus:border-accent focus:outline-none"
                        />
                        <Button
                          size="sm"
                          disabled={savingId === entry.id}
                          onClick={() => saveReflection(entry.id)}
                        >
                          {savingId === entry.id ? "Saving..." : "Save reflection"}
                        </Button>
                      </div>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
