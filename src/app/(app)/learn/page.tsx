"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, BookOpen, Check, Clock, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

interface CourseItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  difficulty: string;
  estimatedMinutes: number;
  isOutlineOnly: boolean;
  moduleCount: number;
  lessonCount: number;
  completedLessonCount: number;
  progressPercent: number;
  quizPassed: boolean;
  modules: Array<{ id: string; title: string; description: string }>;
}

interface GlossaryItem {
  id: string;
  slug: string;
  term: string;
  plainLabel: string;
  shortExplanation: string;
  exampleText: string;
  category: string;
}

export default function LearnPage() {
  const [tab, setTab] = useState<"courses" | "glossary">("courses");
  const [glossarySearch, setGlossarySearch] = useState("");

  const coursesQuery = useQuery<{ courses: CourseItem[] }>({
    queryKey: ["courses"],
    queryFn: async () => {
      const r = await fetch("/api/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const glossaryQuery = useQuery<{ terms: GlossaryItem[] }>({
    queryKey: ["glossary", glossarySearch],
    enabled: tab === "glossary",
    queryFn: async () => {
      const r = await fetch(`/api/glossary?q=${encodeURIComponent(glossarySearch)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Learn at your own pace
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Every concept starts with an everyday story before introducing formal finance words.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/learn/certificates">
            <Button variant="secondary" size="sm">
              Certificates &amp; badges
            </Button>
          </Link>
          <div className="flex rounded-lg border border-border-subtle bg-bg-surface p-1">
            <button
              type="button"
              onClick={() => setTab("courses")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === "courses"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Courses
            </button>
            <button
              type="button"
              onClick={() => setTab("glossary")}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors ${
                tab === "glossary"
                  ? "bg-bg-elevated text-text-primary shadow-surface"
                  : "text-text-secondary hover:text-text-primary"
              }`}
            >
              Plain-word glossary
            </button>
          </div>
        </div>
      </div>

      {tab === "courses" ? (
        coursesQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-24 w-full" />
          </div>
        ) : coursesQuery.isError ? (
          <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
            <p className="text-sm text-text-secondary">
              We couldn&apos;t load the courses right now.
            </p>
            <Button size="sm" className="mt-4" onClick={() => coursesQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {(coursesQuery.data?.courses ?? []).map((course, idx) => (
              <div
                key={course.id}
                className="rounded-2xl border border-border-subtle bg-bg-surface p-6 transition-colors hover:border-border-strong"
              >
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="max-w-2xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                      <span className="font-mono">0{idx + 1}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {course.estimatedMinutes} min
                      </span>
                      <span>·</span>
                      <span>
                        {course.difficulty === "BEGINNER" ? "Beginner friendly" : "Next level"}
                      </span>
                      {course.quizPassed ? (
                        <Badge tone="gain">
                          <Check className="h-3 w-3" strokeWidth={2} />
                          Quiz passed
                        </Badge>
                      ) : null}
                      {course.isOutlineOnly ? <Badge>Coming soon</Badge> : null}
                    </div>

                    <h2 className="mt-2 text-lg font-semibold text-text-primary">{course.title}</h2>
                    <p className="mt-1 text-sm text-text-secondary">{course.subtitle}</p>
                  </div>

                  {!course.isOutlineOnly ? (
                    <Link href={`/learn/${course.slug}`}>
                      <Button size="sm">
                        {course.completedLessonCount > 0 ? "Continue" : "Open course"}
                        <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                      </Button>
                    </Link>
                  ) : (
                    <Link href={`/learn/${course.slug}`}>
                      <Button variant="secondary" size="sm">
                        View syllabus
                      </Button>
                    </Link>
                  )}
                </div>

                {!course.isOutlineOnly ? (
                  <div className="mt-5">
                    <div className="flex justify-between text-xs text-text-muted tabular-nums">
                      <span>
                        {course.completedLessonCount} of {course.lessonCount} lessons completed
                      </span>
                      <span>{course.progressPercent}%</span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                      <div
                        className="h-full rounded-full bg-accent transition-all duration-slow"
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {course.modules.map((m) => (
                      <span
                        key={m.id}
                        className="rounded-md bg-bg-elevated px-2.5 py-1 text-xs text-text-secondary"
                      >
                        {m.title}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )
      ) : (
        <div className="space-y-6">
          <div className="relative max-w-md">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
              strokeWidth={1.5}
            />
            <Input
              value={glossarySearch}
              onChange={(e) => setGlossarySearch(e.target.value)}
              placeholder="Search any finance word (e.g. limit order, inflation)..."
              className="pl-9"
              aria-label="Search glossary terms"
            />
          </div>

          {glossaryQuery.isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full" />
              <Skeleton className="h-20 w-full" />
            </div>
          ) : (glossaryQuery.data?.terms ?? []).length === 0 ? (
            <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center text-sm text-text-secondary">
              No matching word found yet. Try asking the Study Guide in the top bar!
            </div>
          ) : (
            <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-bg-surface">
              {(glossaryQuery.data?.terms ?? []).map((t) => (
                <div key={t.id} className="p-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <BookOpen className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                      <h3 className="text-sm font-semibold text-text-primary">{t.plainLabel}</h3>
                      <span className="font-mono text-xs text-text-muted">({t.term})</span>
                    </div>
                    <Badge>{t.category}</Badge>
                  </div>
                  <p className="mt-2 text-sm text-text-secondary">{t.shortExplanation}</p>
                  <p className="mt-1.5 text-xs text-text-muted">Example: {t.exampleText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
