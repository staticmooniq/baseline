"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, BookOpen, ExternalLink } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollProgressBar } from "@/components/motion/primitives";

interface CreditsResponse {
  sources: Array<{
    id: string;
    title: string;
    publisher: string;
    url: string;
    licence: string;
    shareAlikeRequired: boolean;
    approvedLessonsUsingCount: number;
    sampleLessons: Array<{ slug: string; title: string }>;
  }>;
  licenceSummary: Array<{ licence: string; count: number }>;
}

export default function CreditsPage() {
  const { data, isLoading, isError, refetch } = useQuery<CreditsResponse>({
    queryKey: ["public-credits"],
    queryFn: async () => {
      const r = await fetch("/api/credits");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Credits page scroll progress" />
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="text-sm font-semibold tracking-tight text-text-primary">
            {BRAND.name}
          </Link>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/about" className="text-text-secondary hover:text-text-primary">
              About
            </Link>
            <Link href="/corrections" className="text-text-secondary hover:text-text-primary">
              Corrections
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
            Sources and open licences
          </h1>
          <p className="text-sm text-text-secondary sm:text-base">
            Every concept taught in {BRAND.name} is written originally and checked against open
            textbooks, regulator primers, or public-domain government material.
          </p>
        </section>

        {isLoading ? (
          <div className="space-y-3">
            <Skeleton className="h-24 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : isError || !data ? (
          <div className="liquid-glass rounded-2xl p-8 text-center">
            <p className="text-sm text-text-secondary">We couldn&apos;t load sources right now.</p>
            <Button size="sm" className="mt-4" onClick={() => refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap gap-2">
              {data.licenceSummary.map((item) => (
                <Badge key={item.licence}>
                  {item.licence}: {item.count}
                </Badge>
              ))}
            </div>

            {data.sources.length === 0 ? (
              <div className="liquid-glass rounded-2xl p-8 text-center text-sm text-text-secondary">
                Content sources will appear here once lessons are imported.
              </div>
            ) : (
              <div className="liquid-glass divide-y divide-border-subtle rounded-2xl">
                {data.sources.map((src) => (
                  <div key={src.id} className="space-y-2 p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2">
                          <BookOpen className="h-4 w-4 text-accent" strokeWidth={1.6} />
                          <h2 className="text-sm font-medium text-text-primary">{src.title}</h2>
                        </div>
                        <p className="mt-1 text-xs text-text-secondary">
                          Published by {src.publisher} · Licence:{" "}
                          <span className="font-mono text-text-primary">{src.licence}</span>
                        </p>
                      </div>
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                      >
                        Visit source
                        <ExternalLink className="h-3.5 w-3.5" strokeWidth={1.6} />
                      </a>
                    </div>

                    {src.shareAlikeRequired ? (
                      <p className="text-xs text-accent">
                        Share-alike obligation tracked under {src.licence}.
                      </p>
                    ) : null}

                    {src.sampleLessons.length > 0 ? (
                      <p className="text-xs text-text-muted">
                        Used in approved lessons ({src.approvedLessonsUsingCount}):{" "}
                        {src.sampleLessons.map((l) => l.title).join(", ")}
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
