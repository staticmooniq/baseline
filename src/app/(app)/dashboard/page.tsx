"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import {
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CandlestickChart,
  Clock,
  PieChart,
  RotateCcw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { CountUpNumber } from "@/components/motion/primitives";

interface MeData {
  user: {
    name: string;
    defaultPortfolioId: string | null;
    profile: {
      skillLevel: "BEGINNER" | "SOME_KNOWLEDGE";
      preferredCurrency: "INR" | "USD";
      xp: number;
      currentStreak: number;
      recommendedCourseIds: string[];
    } | null;
  };
}

interface CoursesData {
  courses: Array<{
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    progressPercent: number;
    completedLessonCount: number;
    lessonCount: number;
    isOutlineOnly: boolean;
  }>;
}

interface PortfolioDetailData {
  portfolio: {
    id: string;
    name: string;
    currency: "INR" | "USD";
    totalValueNumeric: number;
    totalValueDisplay: string;
    cashDisplay: string;
    dayChangeDisplay: string;
    dayChangePercent: number;
    totalPnlMinor: string;
    totalPnlDisplay: string;
    totalPnlPercent: number;
    holdings: Array<{
      symbol: string;
      name: string;
      marketValueDisplay: string;
      pnlPercent: number;
    }>;
  };
}

export default function DashboardPage() {
  const meQuery = useQuery<MeData>({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const coursesQuery = useQuery<CoursesData>({
    queryKey: ["courses"],
    queryFn: async () => {
      const r = await fetch("/api/courses");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const portId = meQuery.data?.user.defaultPortfolioId;
  const portfolioQuery = useQuery<PortfolioDetailData>({
    queryKey: ["portfolio", portId],
    enabled: Boolean(portId),
    queryFn: async () => {
      const r = await fetch(`/api/portfolios/${portId}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const recsQuery = useQuery<{
    dailyOneMinuteLesson: {
      slug: string;
      title: string;
      summary: string;
      estimatedMinutes: number;
    } | null;
    revisitThese: Array<{
      conceptTag: string;
      recommendedLesson: { slug: string; title: string } | null;
    }>;
    dueReviews: Array<{ scheduleId: string }>;
  }>({
    queryKey: ["learn-recommendations"],
    retry: false,
    queryFn: async () => {
      const r = await fetch("/api/learn/recommendations");
      if (!r.ok) throw new Error("Skipped");
      return r.json();
    },
  });

  if (meQuery.isLoading || coursesQuery.isLoading) {
    return (
      <div className="space-y-8">
        <Skeleton className="h-24 w-full max-w-xl" />
        <div className="grid gap-6 lg:grid-cols-2">
          <Skeleton className="h-52 w-full" />
          <Skeleton className="h-52 w-full" />
        </div>
      </div>
    );
  }

  if (meQuery.isError || !meQuery.data) {
    return (
      <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">
          We couldn&apos;t load your home summary right now.
        </p>
        <Button className="mt-4" size="sm" onClick={() => meQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { user } = meQuery.data;
  const skillLabel =
    user.profile?.skillLevel === "SOME_KNOWLEDGE" ? "Some knowledge" : "Beginner path";
  const recommendedSlug = user.profile?.recommendedCourseIds?.[0] ?? "foundations";
  const liveCourses = (coursesQuery.data?.courses ?? []).filter((c) => !c.isOutlineOnly);
  const recommendedCourse = liveCourses.find((c) => c.slug === recommendedSlug) ?? liveCourses[0];

  const port = portfolioQuery.data?.portfolio;
  const currency = port?.currency ?? user.profile?.preferredCurrency ?? "INR";
  const formatVal = (val: number) =>
    new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
    }).format(val);

  const isPositiveTotal = port ? Number(port.totalPnlMinor) >= 0 : true;

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-border-subtle pb-6">
        <div>
          <div className="flex items-center gap-2.5">
            <Badge tone="accent">{skillLabel}</Badge>
            <span className="text-xs text-text-muted tabular-nums">
              {user.profile?.xp ?? 0} learning points · {user.profile?.currentStreak ?? 0}-day
              streak
            </span>
          </div>
          <h1 className="mt-2.5 text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            Welcome back, {user.name.split(" ")[0]}
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Learn one clear idea, try it in the market, and check how your virtual portfolio
            responds.
          </p>
        </div>

        <Disclaimer />
      </div>

      {/* Primary split focus: Learning Next Step + Virtual Portfolio */}
      <div className="grid gap-8 lg:grid-cols-[1.15fr_1fr]">
        {/* Next Step in Learning */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
              <BookOpen className="h-3.5 w-3.5" strokeWidth={1.5} />
              Recommended for you
            </span>
            <Link href="/learn" className="text-xs text-text-secondary hover:text-text-primary">
              All courses
            </Link>
          </div>

          {recommendedCourse ? (
            <div className="mt-4">
              <h2 className="text-xl font-semibold text-text-primary">{recommendedCourse.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {recommendedCourse.subtitle}
              </p>

              <div className="mt-6">
                <div className="flex items-center justify-between text-xs text-text-muted tabular-nums">
                  <span>
                    {recommendedCourse.completedLessonCount} of {recommendedCourse.lessonCount}{" "}
                    lessons finished
                  </span>
                  <span>{recommendedCourse.progressPercent}%</span>
                </div>
                <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-bg-subtle">
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-slow"
                    style={{ width: `${recommendedCourse.progressPercent}%` }}
                  />
                </div>
              </div>

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <Link href={`/learn/${recommendedCourse.slug}`}>
                  <Button size="md">
                    {recommendedCourse.completedLessonCount > 0
                      ? "Continue course"
                      : "Start first lesson"}
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </Button>
                </Link>
                <Link href="/trade">
                  <Button variant="secondary" size="md">
                    <CandlestickChart className="h-4 w-4" strokeWidth={1.5} />
                    Open simulator
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-text-secondary">
              Explore the course library to begin your first lesson.
            </p>
          )}
        </section>

        {/* Virtual Portfolio Summary */}
        <section className="rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-text-secondary">
              <PieChart className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
              Virtual portfolio
            </span>
            <Link href="/portfolio" className="text-xs text-accent hover:underline">
              Full breakdown
            </Link>
          </div>

          {portfolioQuery.isLoading ? (
            <div className="mt-5 space-y-3">
              <Skeleton className="h-9 w-48" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-16 w-full" />
            </div>
          ) : port ? (
            <div className="mt-4">
              <div className="tabular-nums text-3xl font-semibold tracking-tight text-text-primary">
                <CountUpNumber value={port.totalValueNumeric} formatter={formatVal} />
              </div>

              <div className="mt-2 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    isPositiveTotal ? "text-gain" : "text-loss"
                  }`}
                >
                  {isPositiveTotal ? (
                    <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  ) : (
                    <ArrowDownRight className="h-3.5 w-3.5" strokeWidth={1.75} />
                  )}
                  {port.totalPnlDisplay} ({port.totalPnlPercent >= 0 ? "+" : ""}
                  {port.totalPnlPercent}%) overall
                </span>
                <span className="text-text-muted">·</span>
                <span className="text-text-secondary">Virtual cash: {port.cashDisplay}</span>
              </div>

              <div className="mt-6 border-t border-border-subtle pt-4">
                {port.holdings.length === 0 ? (
                  <p className="text-xs leading-relaxed text-text-secondary">
                    You haven&apos;t bought any simulated companies or funds yet. Try picking one in
                    Trade to see how your money spreads out.
                  </p>
                ) : (
                  <div className="space-y-2">
                    <p className="text-xs font-medium text-text-muted">Top holdings</p>
                    {port.holdings.slice(0, 3).map((h) => (
                      <div
                        key={h.symbol}
                        className="flex items-center justify-between text-xs tabular-nums"
                      >
                        <Link
                          href={`/trade?symbol=${encodeURIComponent(h.symbol)}`}
                          className="font-medium text-text-primary hover:text-accent"
                        >
                          {h.symbol}
                        </Link>
                        <span className="text-text-secondary">{h.marketValueDisplay}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <p className="mt-4 text-sm text-text-secondary">
              Your virtual cash is ready inside Portfolio.
            </p>
          )}
        </section>
      </div>

      {/* Daily One-Minute Lesson & Revisit Strip */}
      {recsQuery.data?.dailyOneMinuteLesson || (recsQuery.data?.revisitThese.length ?? 0) > 0 ? (
        <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-border-subtle bg-bg-surface p-5">
          {recsQuery.data?.dailyOneMinuteLesson ? (
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                <Clock className="h-3.5 w-3.5" strokeWidth={1.5} />
                One-minute money lesson
              </span>
              <h2 className="mt-1 text-base font-medium text-text-primary">
                {recsQuery.data.dailyOneMinuteLesson.title}
              </h2>
              <p className="mt-0.5 text-xs text-text-secondary">
                {recsQuery.data.dailyOneMinuteLesson.summary}
              </p>
            </div>
          ) : (
            <div className="max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                Refresher waiting
              </span>
              <p className="mt-1 text-xs text-text-secondary">
                Revisit concepts from your recent quizzes to strengthen what you&apos;ve learned.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            {(recsQuery.data?.revisitThese.length ?? 0) > 0 ? (
              <Link href="/learn">
                <Button variant="secondary" size="sm">
                  Revisit ({recsQuery.data?.revisitThese.length})
                </Button>
              </Link>
            ) : null}
            {recsQuery.data?.dailyOneMinuteLesson ? (
              <Link href={`/learn/lessons/${recsQuery.data.dailyOneMinuteLesson.slug}`}>
                <Button size="sm">
                  Read quick lesson
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} />
                </Button>
              </Link>
            ) : null}
          </div>
        </section>
      ) : null}
    </div>
  );
}
