"use client";

import React from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Check, Circle, HelpCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface CourseDetailResponse {
  course: {
    id: string;
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    isOutlineOnly: boolean;
    modules: Array<{
      id: string;
      title: string;
      description: string;
      lessons: Array<{
        id: string;
        slug: string;
        title: string;
        summary: string;
        estimatedMinutes: number;
        xpReward: number;
        completed: boolean;
      }>;
    }>;
    quizzes: Array<{
      id: string;
      title: string;
      description: string;
      passPercentage: number;
      questionCount: number;
      passed: boolean;
      bestScore: number | null;
    }>;
  };
}

export default function CourseDetailPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;

  const { data, isLoading, isError, refetch } = useQuery<CourseDetailResponse>({
    queryKey: ["course", slug],
    queryFn: async () => {
      const r = await fetch(`/api/courses/${slug}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="liquid-glass rounded-2xl p-8 text-center">
        <p className="text-sm text-text-secondary">We couldn&apos;t load this course right now.</p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { course } = data;

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/learn"
        className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
        Back to all courses
      </Link>

      <div className="border-b border-border-subtle pb-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="mono-eyebrow text-accent">[ COURSE SYLLABUS ]</span>
          {course.isOutlineOnly ? <Badge>Curriculum preview — Coming soon</Badge> : null}
        </div>
        <h1 className="mt-2.5 text-3xl font-medium tracking-[-0.04em] text-text-primary sm:text-4xl">
          {course.title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-text-secondary sm:text-base">
          {course.description}
        </p>
      </div>

      <div className="space-y-8">
        {course.modules.map((mod, mIdx) => (
          <section key={mod.id} className="space-y-3">
            <div>
              <span className="font-mono text-[11px] uppercase tracking-wider text-text-muted">
                Module {mIdx + 1}
              </span>
              <h2 className="mt-1 text-lg font-medium text-text-primary">{mod.title}</h2>
              <p className="text-xs text-text-secondary">{mod.description}</p>
            </div>

            {mod.lessons.length === 0 ? (
              <div className="liquid-glass rounded-xl p-4 text-xs text-text-muted">
                Full interactive lessons for this module are coming soon.
              </div>
            ) : (
              <div className="liquid-glass divide-y divide-border-subtle rounded-2xl">
                {mod.lessons.map((lesson) => (
                  <Link
                    key={lesson.id}
                    href={`/learn/lessons/${lesson.slug}`}
                    className="flex items-center justify-between gap-4 p-5 transition-colors hover:bg-bg-elevated/45"
                  >
                    <div className="flex items-start gap-3.5">
                      {lesson.completed ? (
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-gain-soft text-gain">
                          <Check className="h-3.5 w-3.5" strokeWidth={2} />
                        </span>
                      ) : (
                        <Circle
                          className="mt-0.5 h-5 w-5 shrink-0 text-text-muted"
                          strokeWidth={1.5}
                        />
                      )}
                      <div>
                        <h3 className="text-sm font-medium text-text-primary">{lesson.title}</h3>
                        <p className="mt-0.5 text-xs text-text-secondary">{lesson.summary}</p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-3 font-mono text-xs tabular-nums text-text-muted">
                      <span className="hidden sm:inline">{lesson.estimatedMinutes} min</span>
                      <ArrowRight className="h-4 w-4 text-text-secondary" strokeWidth={1.6} />
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        ))}
      </div>

      {course.quizzes.length > 0 ? (
        <section className="space-y-3 pt-2">
          <h2 className="text-lg font-medium tracking-tight text-text-primary">
            Check what you learned
          </h2>
          {course.quizzes.map((quiz) => (
            <div
              key={quiz.id}
              className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6"
            >
              <div>
                <div className="flex items-center gap-2">
                  <HelpCircle className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <h3 className="text-sm font-semibold text-text-primary">{quiz.title}</h3>
                  {quiz.passed ? <Badge tone="gain">Passed</Badge> : null}
                </div>
                <p className="mt-1 text-xs text-text-secondary">
                  {quiz.description} ({quiz.questionCount} questions · Pass mark{" "}
                  {quiz.passPercentage}%)
                  {quiz.bestScore !== null ? ` · Your best: ${quiz.bestScore}%` : ""}
                </p>
              </div>
              <Link href={`/learn/quiz/${quiz.id}`}>
                <Button size="sm" variant="chrome">
                  {quiz.bestScore !== null ? "Retake quiz" : "Take quiz"}
                </Button>
              </Link>
            </div>
          ))}
        </section>
      ) : null}
    </div>
  );
}
