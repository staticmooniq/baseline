"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Compass,
  Lock,
  RotateCcw,
  Search,
  Unlock,
} from "lucide-react";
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

interface TrackItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  description: string;
  difficulty: string;
  region: string;
  isOptional: boolean;
  moduleCount: number;
  approvedLessonCount: number;
  outlineCount: number;
  hiddenCount: number;
  unlockedHiddenCount: number;
  completedCount: number;
  progressPercent: number;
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

interface SearchResult {
  lessons: Array<{
    id: string;
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
    lessonType: string;
    trackTitle: string | null;
    trackSlug: string | null;
  }>;
  glossary: Array<{
    id: string;
    slug: string;
    term: string;
    plainLabel: string;
    shortExplanation: string;
    category: string;
  }>;
}

interface RecommendationsResponse {
  dailyOneMinuteLesson: {
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
  } | null;
  recommendedNext: Array<{
    slug: string;
    title: string;
    summary: string;
    estimatedMinutes: number;
    reason: string;
    trackOrCourse: string;
  }>;
  revisitThese: Array<{
    conceptTag: string;
    missCount: number;
    recommendedLesson: { slug: string; title: string } | null;
  }>;
  dueReviews: Array<{
    scheduleId: string;
    conceptTag: string;
    questionId: string;
    prompt: string;
    options: string[];
    correctAnswerIndex: number;
    explanation: string;
  }>;
  tuningNote: string | null;
}

export default function LearnPage() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<"courses" | "glossary">("courses");
  const [librarySearch, setLibrarySearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [glossarySearch, setGlossarySearch] = useState("");
  const [selectedReviewOption, setSelectedReviewOption] = useState<number | null>(null);
  const [reviewOutcome, setReviewOutcome] = useState<{
    isCorrect: boolean;
    message: string;
    explanation: string;
  } | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(librarySearch.trim()), 250);
    return () => clearTimeout(timer);
  }, [librarySearch]);

  const tracksQuery = useQuery<{
    tracks: TrackItem[];
    newlyUnlocked: Array<{ slug: string; title: string } | string>;
  }>({
    queryKey: ["tracks"],
    queryFn: async () => {
      const r = await fetch("/api/tracks");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const coursesQuery = useQuery<{ courses: CourseItem[] }>({
    queryKey: ["courses"],
    queryFn: async () => {
      const r = await fetch("/api/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const recsQuery = useQuery<RecommendationsResponse>({
    queryKey: ["learn-recommendations"],
    retry: false,
    queryFn: async () => {
      const r = await fetch("/api/learn/recommendations");
      if (!r.ok) throw new Error("Skipped");
      return r.json();
    },
  });

  const searchQuery = useQuery<SearchResult>({
    queryKey: ["library-search", debouncedSearch],
    enabled: debouncedSearch.length >= 2,
    queryFn: async () => {
      const r = await fetch(`/api/search?q=${encodeURIComponent(debouncedSearch)}`);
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

  const spacedAnswerMutation = useMutation({
    mutationFn: async (input: { scheduleId: string; selectedIndex: number }) => {
      const r = await fetch("/api/learn/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!r.ok) throw new Error("Failed");
      return r.json() as Promise<{
        isCorrect: boolean;
        message: string;
        explanation: string;
      }>;
    },
    onSuccess: (res) => {
      setReviewOutcome(res);
      queryClient.invalidateQueries({ queryKey: ["learn-recommendations"] });
    },
  });

  const dueReview = recsQuery.data?.dueReviews?.[0] ?? null;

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
        <div className="space-y-10">
          {/* Full-text search across lessons and glossary */}
          <div className="space-y-3">
            <div className="relative max-w-xl">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
                strokeWidth={1.5}
              />
              <Input
                value={librarySearch}
                onChange={(e) => setLibrarySearch(e.target.value)}
                placeholder="Search any topic or word (e.g. emergency fund, UPI, inflation)..."
                className="pl-9"
                aria-label="Search lessons and glossary"
              />
            </div>

            {debouncedSearch.length >= 2 ? (
              <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                {searchQuery.isLoading ? (
                  <div className="space-y-2">
                    <Skeleton className="h-12 w-full" />
                    <Skeleton className="h-12 w-full" />
                  </div>
                ) : (searchQuery.data?.lessons.length ?? 0) === 0 &&
                  (searchQuery.data?.glossary.length ?? 0) === 0 ? (
                  <p className="text-sm text-text-secondary">
                    No published matches for &ldquo;{debouncedSearch}&rdquo;. Try another everyday
                    word like budget, bank, or risk.
                  </p>
                ) : (
                  <div className="space-y-4">
                    {(searchQuery.data?.lessons.length ?? 0) > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                          Approved lessons
                        </p>
                        <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-elevated/40">
                          {searchQuery.data?.lessons.map((l) => (
                            <Link
                              key={l.id}
                              href={`/learn/lessons/${l.slug}`}
                              className="flex items-center justify-between gap-4 px-4 py-3 transition-colors hover:bg-bg-elevated"
                            >
                              <div>
                                <p className="text-sm font-medium text-text-primary">{l.title}</p>
                                <p className="mt-0.5 text-xs text-text-secondary">{l.summary}</p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 text-xs text-text-muted">
                                {l.trackTitle ? <span>{l.trackTitle}</span> : null}
                                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                              </div>
                            </Link>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {(searchQuery.data?.glossary.length ?? 0) > 0 ? (
                      <div className="space-y-2">
                        <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                          Glossary definitions
                        </p>
                        <div className="grid gap-2 sm:grid-cols-2">
                          {searchQuery.data?.glossary.map((g) => (
                            <div
                              key={g.id}
                              className="rounded-xl border border-border-subtle bg-bg-elevated/40 p-3"
                            >
                              <p className="text-xs font-medium text-text-primary">
                                {g.plainLabel}{" "}
                                <span className="font-mono text-text-muted">({g.term})</span>
                              </p>
                              <p className="mt-1 text-xs text-text-secondary">
                                {g.shortExplanation}
                              </p>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            ) : null}
          </div>

          {/* Newly unlocked notification bar */}
          {(tracksQuery.data?.newlyUnlocked.length ?? 0) > 0 ? (
            <div className="flex items-center gap-3 rounded-xl border border-accent/30 bg-accent/10 px-4 py-3 text-sm text-text-primary">
              <Unlock className="h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
              <span>
                Unlocked new hidden module(s):{" "}
                {(tracksQuery.data?.newlyUnlocked ?? [])
                  .map((u) => (typeof u === "string" ? u : u.title))
                  .join(", ")}
                .
              </span>
            </div>
          ) : null}

          {/* Adaptive Learning Section */}
          {recsQuery.data &&
          (recsQuery.data.recommendedNext.length > 0 ||
            recsQuery.data.revisitThese.length > 0 ||
            recsQuery.data.dailyOneMinuteLesson ||
            dueReview) ? (
            <section className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-base font-semibold text-text-primary">Suggested for you</h2>
                {recsQuery.data.tuningNote ? (
                  <span className="text-xs text-text-muted">{recsQuery.data.tuningNote}</span>
                ) : null}
              </div>

              <div className="grid gap-4 lg:grid-cols-2">
                {recsQuery.data.dailyOneMinuteLesson ? (
                  <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                    <div className="flex items-center gap-2 text-xs text-accent">
                      <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                      <span>Daily quick read</span>
                    </div>
                    <h3 className="mt-2 text-base font-medium text-text-primary">
                      {recsQuery.data.dailyOneMinuteLesson.title}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-text-secondary">
                      {recsQuery.data.dailyOneMinuteLesson.summary}
                    </p>
                    <Link
                      href={`/learn/lessons/${recsQuery.data.dailyOneMinuteLesson.slug}`}
                      className="mt-4 inline-block"
                    >
                      <Button size="sm" variant="secondary">
                        Read ({recsQuery.data.dailyOneMinuteLesson.estimatedMinutes} min)
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </Button>
                    </Link>
                  </div>
                ) : null}

                {dueReview ? (
                  <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                    <div className="flex items-center gap-2 text-xs text-text-muted">
                      <RotateCcw className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                      <span>Memory refresher ({dueReview.conceptTag})</span>
                    </div>
                    <p className="mt-2 text-sm font-medium text-text-primary">{dueReview.prompt}</p>
                    <div className="mt-3 space-y-1.5">
                      {dueReview.options.map((opt, idx) => (
                        <button
                          key={opt}
                          type="button"
                          onClick={() => {
                            setSelectedReviewOption(idx);
                            setReviewOutcome(null);
                          }}
                          className={`w-full rounded-lg border px-3 py-2 text-left text-xs transition-colors ${
                            selectedReviewOption === idx
                              ? "border-accent bg-accent/10 text-text-primary"
                              : "border-border-subtle bg-bg-elevated/50 text-text-secondary hover:border-border-strong"
                          }`}
                        >
                          {opt}
                        </button>
                      ))}
                    </div>
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <Button
                        size="sm"
                        disabled={selectedReviewOption === null || spacedAnswerMutation.isPending}
                        onClick={() => {
                          if (selectedReviewOption === null) return;
                          spacedAnswerMutation.mutate({
                            scheduleId: dueReview.scheduleId,
                            selectedIndex: selectedReviewOption,
                          });
                        }}
                      >
                        {spacedAnswerMutation.isPending ? "Checking..." : "Check memory"}
                      </Button>
                      {reviewOutcome ? (
                        <span
                          className={`text-xs ${
                            reviewOutcome.isCorrect ? "text-gain" : "text-text-secondary"
                          }`}
                        >
                          {reviewOutcome.message}
                        </span>
                      ) : null}
                    </div>
                    {reviewOutcome ? (
                      <p className="mt-2 text-xs text-text-muted">{reviewOutcome.explanation}</p>
                    ) : null}
                  </div>
                ) : null}
              </div>

              {recsQuery.data.revisitThese.length > 0 ? (
                <div className="rounded-2xl border border-border-subtle bg-bg-surface p-5">
                  <p className="text-xs font-medium uppercase tracking-wider text-text-muted">
                    Revisit these concepts
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {recsQuery.data.revisitThese.map((item) =>
                      item.recommendedLesson ? (
                        <Link
                          key={item.conceptTag}
                          href={`/learn/lessons/${item.recommendedLesson.slug}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs text-text-primary hover:border-border-strong"
                        >
                          <span>{item.recommendedLesson.title}</span>
                          <span className="text-text-muted">({item.conceptTag})</span>
                          <ArrowRight className="h-3 w-3 text-text-muted" strokeWidth={1.5} />
                        </Link>
                      ) : (
                        <span
                          key={item.conceptTag}
                          className="rounded-lg border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs text-text-secondary"
                        >
                          {item.conceptTag}
                        </span>
                      )
                    )}
                  </div>
                </div>
              ) : null}

              {recsQuery.data.recommendedNext.length > 0 ? (
                <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-bg-surface">
                  {recsQuery.data.recommendedNext.slice(0, 3).map((rec) => (
                    <Link
                      key={rec.slug}
                      href={`/learn/lessons/${rec.slug}`}
                      className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-bg-elevated/50"
                    >
                      <div>
                        <p className="text-sm font-medium text-text-primary">{rec.title}</p>
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {rec.trackOrCourse} · {rec.reason}
                        </p>
                      </div>
                      <span className="inline-flex items-center gap-1.5 text-xs text-accent">
                        {rec.estimatedMinutes} min
                        <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </span>
                    </Link>
                  ))}
                </div>
              ) : null}
            </section>
          ) : null}

          {/* Full 12-Track Library */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="text-lg font-semibold text-text-primary">Learning tracks</h2>
                <p className="text-xs text-text-secondary">
                  Small 3 to 5 minute lessons, arranged from everyday money habits to building a
                  portfolio.
                </p>
              </div>
              <Badge>12 tracks</Badge>
            </div>

            {tracksQuery.isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-28 w-full" />
                <Skeleton className="h-28 w-full" />
              </div>
            ) : tracksQuery.isError ? (
              <div className="rounded-xl border border-border-subtle bg-bg-surface p-6 text-center">
                <p className="text-sm text-text-secondary">
                  We couldn&apos;t load the learning tracks right now.
                </p>
                <Button size="sm" className="mt-3" onClick={() => tracksQuery.refetch()}>
                  Try again
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                {(tracksQuery.data?.tracks ?? []).map((track, idx) => (
                  <div
                    key={track.id}
                    className="rounded-2xl border border-border-subtle bg-bg-surface p-5 transition-colors hover:border-border-strong"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="max-w-2xl">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-text-muted">
                          <span className="font-mono">
                            {idx + 1 < 10 ? `0${idx + 1}` : idx + 1}
                          </span>
                          <span>·</span>
                          <span>{track.moduleCount} modules</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1">
                            <Compass className="h-3 w-3" strokeWidth={1.5} />
                            {track.region === "INDIA" ? "India focus" : "Global"}
                          </span>
                          {track.hiddenCount > 0 ? (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Lock className="h-3 w-3" strokeWidth={1.5} />
                                {track.unlockedHiddenCount} of {track.hiddenCount} hidden unlocked
                              </span>
                            </>
                          ) : null}
                          {track.approvedLessonCount === 0 && track.outlineCount > 0 ? (
                            <Badge>In review / Coming soon</Badge>
                          ) : null}
                        </div>
                        <h3 className="mt-1.5 text-base font-semibold text-text-primary">
                          {track.title}
                        </h3>
                        <p className="mt-1 text-sm text-text-secondary">{track.subtitle}</p>
                      </div>

                      <Link href={`/learn/tracks/${track.slug}`}>
                        <Button
                          size="sm"
                          variant={track.approvedLessonCount > 0 ? "primary" : "secondary"}
                        >
                          {track.approvedLessonCount > 0 ? "Explore track" : "Preview outline"}
                          <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                        </Button>
                      </Link>
                    </div>

                    {track.approvedLessonCount > 0 ? (
                      <div className="mt-4">
                        <div className="flex justify-between text-xs text-text-muted tabular-nums">
                          <span>
                            {track.completedCount} of {track.approvedLessonCount} approved lessons
                            done
                          </span>
                          <span>{track.progressPercent}%</span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                          <div
                            className="h-full rounded-full bg-accent transition-all duration-slow"
                            style={{ width: `${track.progressPercent}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Starter Core Courses (interactive onboarding courses) */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold text-text-primary">Core starter courses</h2>
              <p className="text-xs text-text-secondary">
                Fast guided courses tied directly to simulator unlocks and course quizzes.
              </p>
            </div>

            {coursesQuery.isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-36 w-full" />
                <Skeleton className="h-36 w-full" />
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

                        <h3 className="mt-2 text-lg font-semibold text-text-primary">
                          {course.title}
                        </h3>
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
            )}
          </section>
        </div>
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
