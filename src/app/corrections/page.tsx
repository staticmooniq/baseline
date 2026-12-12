"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2 } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollProgressBar } from "@/components/motion/primitives";

interface CorrectionsResponse {
  corrections: Array<{
    id: string;
    lessonSlug: string;
    lessonTitle: string;
    reportedIssue: string;
    publicCorrectionNote: string;
    resolvedAt: string;
  }>;
}

export default function CorrectionsPage() {
  const { data, isLoading, isError, refetch } = useQuery<CorrectionsResponse>({
    queryKey: ["public-corrections"],
    queryFn: async () => {
      const r = await fetch("/api/corrections");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Corrections page scroll progress" />
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-sm font-semibold tracking-tight text-text-primary">
            {BRAND.name}
          </Link>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/about" className="text-text-secondary hover:text-text-primary">
              About
            </Link>
            <Link href="/credits" className="text-text-secondary hover:text-text-primary">
              Credits
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-8 px-4 py-14 sm:px-6">
        <Link
          href="/about"
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
          Back to About
        </Link>

        <section className="space-y-3 border-b border-border-subtle pb-8">
          <h1 className="text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
            Public corrections log
          </h1>
          <p className="text-sm text-text-secondary sm:text-base">
            When a learner spots a typo, unclear explanation, or outdated number in any lesson, we
            review it and log the fix openly here.
          </p>
        </section>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError || !data ? (
          <div className="liquid-glass rounded-2xl p-8 text-center">
            <p className="text-sm text-text-secondary">
              We couldn&apos;t load the corrections log right now.
            </p>
            <Button size="sm" className="mt-4" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : data.corrections.length === 0 ? (
          <div className="liquid-glass rounded-2xl p-10 text-center">
            <CheckCircle2 className="mx-auto h-6 w-6 text-gain" strokeWidth={1.6} />
            <p className="mt-3 text-sm font-medium text-text-primary">No corrections logged yet</p>
            <p className="mt-1 text-xs text-text-secondary">
              Use &ldquo;Report a mistake&rdquo; inside any lesson if you spot something we should
              improve.
            </p>
          </div>
        ) : (
          <div className="liquid-glass divide-y divide-border-subtle rounded-2xl">
            {data.corrections.map((c) => (
              <div key={c.id} className="space-y-2 p-6">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/learn/lessons/${c.lessonSlug}`}
                    className="text-sm font-medium text-accent hover:underline"
                  >
                    {c.lessonTitle}
                  </Link>
                  <span className="font-mono text-xs tabular-nums text-text-muted">
                    Updated{" "}
                    {new Date(c.resolvedAt).toLocaleDateString("en-IN", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </span>
                </div>
                <p className="text-xs text-text-muted">Reported: {c.reportedIssue}</p>
                <p className="text-sm text-text-secondary">{c.publicCorrectionNote}</p>
              </div>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
