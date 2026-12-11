"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check, Circle, Lock, Unlock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface TrackModule {
  id: string;
  slug: string;
  title: string;
  description: string;
  visibility: "PUBLIC" | "HIDDEN";
  isLocked: boolean;
  unlockHint: string | null;
  lessons: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    lessonType: string;
    difficulty: string;
    estimatedMinutes: number;
    xpReward: number;
    completed: boolean;
  }>;
  comingSoonTitles?: Array<{ id: string; title: string }>;
  comingSoonCount: number;
}

interface TrackDetailResponse {
  track: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    difficulty: string;
    region: string;
    modules: TrackModule[];
  };
  newlyUnlocked: Array<{ slug: string; title: string } | string>;
}

const TYPE_LABEL: Record<string, string> = {
  STANDARD: "Lesson",
  STORY: "Story",
  SPOT_THE_SCAM: "Spot the scam",
  MYTH_VS_FACT: "Myth vs fact",
  SCENARIO: "Scenario",
  MINI_GAME: "Interactive game",
  CASE_STUDY: "Case study",
};

export default function TrackDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const { data, isLoading, isError, refetch } = useQuery<TrackDetailResponse>({
    queryKey: ["track", slug],
    queryFn: async () => {
      const r = await fetch(`/api/tracks/${slug}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">We couldn&apos;t load this track right now.</p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { track, newlyUnlocked } = data;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        Back to learning library
      </Link>

      <div className="border-b border-border-subtle pb-6">
        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
          <Badge>{track.region === "INDIA" ? "India focus" : "Global"}</Badge>
          <span>·</span>
          <span>{track.modules.length} modules</span>
        </div>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
          {track.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary">{track.description}</p>
      </div>

      {newlyUnlocked.length > 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-text-primary"
        >
          <Unlock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
          <span>
            New hidden module unlocked here:{" "}
            {newlyUnlocked.map((u) => (typeof u === "string" ? u : u.title)).join(", ")}.
          </span>
        </motion.div>
      ) : null}

      <div className="space-y-6">
        {track.modules.map((mod, idx) => {
          if (mod.visibility === "HIDDEN" && mod.isLocked) {
            return (
              <div
                key={mod.id}
                data-testid={`locked-module-${mod.slug}`}
                className="relative overflow-hidden rounded-2xl border border-border-subtle bg-bg-surface p-6"
              >
                <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
                  <div className="max-w-xl">
                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <Lock className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                      <span>Hidden module · Locked</span>
                    </div>
                    <h2 className="mt-1.5 text-base font-semibold text-text-primary">
                      {mod.title}
                    </h2>
                    <p className="mt-1 text-sm text-text-secondary">
                      How to unlock: {mod.unlockHint}
                    </p>
                  </div>
                  <Badge>Locked</Badge>
                </div>

                <div
                  aria-hidden="true"
                  className="pointer-events-none mt-4 select-none space-y-2 opacity-40 blur-[4px]"
                >
                  <div className="h-9 rounded-lg bg-bg-elevated" />
                  <div className="h-9 rounded-lg bg-bg-elevated" />
                </div>
              </div>
            );
          }

          return (
            <motion.section
              key={mod.id}
              initial={mod.visibility === "HIDDEN" ? { opacity: 0.4, scale: 0.99 } : false}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.35 }}
              className="rounded-2xl border border-border-subtle bg-bg-surface p-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs text-text-muted">Module {idx + 1}</span>
                    {mod.visibility === "HIDDEN" ? (
                      <Badge tone="gain">
                        <Unlock className="h-3 w-3" strokeWidth={1.5} />
                        Hidden module unlocked
                      </Badge>
                    ) : null}
                  </div>
                  <h2 className="mt-1 text-base font-semibold text-text-primary">{mod.title}</h2>
                  <p className="mt-1 text-xs text-text-secondary">{mod.description}</p>
                </div>
              </div>

              {mod.lessons.length > 0 ? (
                <div className="mt-4 divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-elevated/40">
                  {mod.lessons.map((lesson) => (
                    <div
                      key={lesson.id}
                      className="flex flex-wrap items-center justify-between gap-4 px-4 py-3.5"
                    >
                      <div className="flex min-w-0 items-start gap-3">
                        {lesson.completed ? (
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gain/15 text-gain">
                            <Check className="h-3 w-3" strokeWidth={2} />
                          </span>
                        ) : (
                          <Circle
                            className="mt-0.5 h-5 w-5 shrink-0 text-text-muted"
                            strokeWidth={1.5}
                          />
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <p className="text-sm font-medium text-text-primary">{lesson.title}</p>
                            <Badge>{TYPE_LABEL[lesson.lessonType] ?? "Lesson"}</Badge>
                          </div>
                          <p className="mt-0.5 text-xs text-text-secondary">{lesson.summary}</p>
                          <p className="mt-1 text-xs text-text-muted tabular-nums">
                            {lesson.estimatedMinutes} min · +{lesson.xpReward} XP
                          </p>
                        </div>
                      </div>

                      <Link href={`/learn/lessons/${lesson.slug}`}>
                        <Button size="sm" variant={lesson.completed ? "secondary" : "primary"}>
                          {lesson.completed ? "Review" : "Open lesson"}
                          <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                        </Button>
                      </Link>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-4 text-xs text-text-muted">
                  Full lessons in this module are currently waiting for editorial review.
                </p>
              )}

              {mod.comingSoonTitles && mod.comingSoonTitles.length > 0 ? (
                <div className="mt-4 space-y-2 border-t border-border-subtle pt-4">
                  <p className="text-xs font-medium text-text-muted">
                    Outlined lessons — Coming soon ({mod.comingSoonTitles.length})
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {mod.comingSoonTitles.map((item) => (
                      <span
                        key={item.id}
                        className="rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1 text-xs text-text-secondary"
                      >
                        {item.title}
                      </span>
                    ))}
                  </div>
                </div>
              ) : null}
            </motion.section>
          );
        })}
      </div>
    </div>
  );
}
