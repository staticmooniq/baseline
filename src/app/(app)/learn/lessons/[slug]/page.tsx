"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  CandlestickChart,
  CheckCircle2,
  MessageCircleQuestion,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LessonInteractiveWidget } from "@/components/lesson/interactive-widgets";
import { LessonDiscussions } from "@/components/lesson/lesson-discussions";
import { LessonScrollMeter, SuccessCheck } from "@/components/motion/primitives";
import { useUiStore } from "@/stores/ui-store";

interface LessonData {
  lesson: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    contentJson: {
      sections: Array<{ heading: string; body: string }>;
    };
    interactiveWidgetType: string | null;
    keyTakeaways: string[];
    practiceInstrumentSymbol: string | null;
    practiceScenarioJson: { prompt?: string } | null;
    estimatedMinutes: number;
    xpReward: number;
    completed: boolean;
    course: {
      slug: string;
      title: string;
      quizzes: Array<{ id: string; title: string }>;
    };
    moduleTitle: string;
    position: number;
    totalInCourse: number;
    prevLesson: { slug: string; title: string } | null;
    nextLesson: { slug: string; title: string } | null;
  };
}

export default function LessonPage() {
  const params = useParams<{ slug: string }>();
  const slug = params.slug;
  const queryClient = useQueryClient();
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const setTutorContext = useUiStore((s) => s.setTutorContext);

  const [marking, setMarking] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    setTutorContext({ lessonSlug: slug });
    return () => setTutorContext({});
  }, [slug, setTutorContext]);

  const { data, isLoading, isError, refetch } = useQuery<LessonData>({
    queryKey: ["lesson", slug],
    queryFn: async () => {
      const r = await fetch(`/api/lessons/${slug}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function markComplete() {
    setMarking(true);
    setStatusMessage(null);
    try {
      const r = await fetch(`/api/lessons/${slug}/complete`, { method: "POST" });
      const res = await r.json();
      if (r.ok) {
        setStatusMessage(res.message);
        queryClient.invalidateQueries({ queryKey: ["lesson", slug] });
        queryClient.invalidateQueries({ queryKey: ["courses"] });
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    } finally {
      setMarking(false);
    }
  }

  if (isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-44 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-2xl rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">We couldn&apos;t open this lesson right now.</p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  const { lesson } = data;
  const progressRatio = (lesson.position / Math.max(1, lesson.totalInCourse)) * 100;

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      {/* Sticky thin animated course + reading scroll progress */}
      <div className="glass-modal sticky top-[6.25rem] z-20 -mx-4 space-y-2.5 border-y border-border-strong px-4 py-3 lg:top-[4.5rem] lg:mx-0 lg:rounded-xl lg:border">
        <div className="flex items-center justify-between text-xs text-text-muted">
          <Link
            href={`/learn/${lesson.course.slug}`}
            className="inline-flex items-center gap-1.5 hover:text-text-primary"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
            {lesson.course.title}
          </Link>
          <span className="tabular-nums">
            Lesson {lesson.position} of {lesson.totalInCourse}
          </span>
        </div>
        <div className="h-1 w-full overflow-hidden rounded-full bg-bg-subtle">
          <motion.div
            className="h-full bg-accent/65"
            initial={{ width: 0 }}
            animate={{ width: `${progressRatio}%` }}
            transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
          />
        </div>
        <LessonScrollMeter />
      </div>

      {/* Calm Reading Article */}
      <article className="space-y-8">
        <header className="space-y-3 border-b border-border-subtle pb-6">
          <span className="text-xs font-medium text-accent">{lesson.moduleTitle}</span>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary sm:text-3xl">
            {lesson.title}
          </h1>
          <p className="text-base leading-relaxed text-text-secondary">{lesson.summary}</p>
        </header>

        <div className="space-y-6">
          {(lesson.contentJson.sections ?? []).map((sec) => (
            <section key={sec.heading} className="space-y-2">
              <h2 className="text-lg font-medium text-text-primary">{sec.heading}</h2>
              <p className="text-[15px] leading-7 text-text-secondary">{sec.body}</p>
            </section>
          ))}
        </div>

        {/* Interactive Learning Widget */}
        <LessonInteractiveWidget type={lesson.interactiveWidgetType} />

        {/* Key Takeaways Box */}
        {lesson.keyTakeaways.length > 0 ? (
          <div className="rounded-xl border border-border-subtle bg-bg-surface p-5">
            <h2 className="text-sm font-semibold text-text-primary">Key takeaways</h2>
            <ul className="mt-3 space-y-2">
              {lesson.keyTakeaways.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-2.5 text-sm leading-relaxed text-text-secondary"
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-accent" strokeWidth={1.5} />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Try it yourself link to Trade Simulator */}
        {lesson.practiceInstrumentSymbol ? (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-accent/25 bg-accent-soft/50 p-5">
            <div className="max-w-md">
              <p className="text-sm font-medium text-text-primary">Try it yourself</p>
              <p className="mt-0.5 text-xs text-text-secondary">
                {lesson.practiceScenarioJson?.prompt ??
                  `Open ${lesson.practiceInstrumentSymbol} in the virtual trading simulator.`}
              </p>
            </div>
            <Link
              href={`/trade?symbol=${encodeURIComponent(lesson.practiceInstrumentSymbol)}&lesson=${encodeURIComponent(lesson.slug)}`}
            >
              <Button size="sm">
                <CandlestickChart className="h-4 w-4" strokeWidth={1.5} />
                Practise on {lesson.practiceInstrumentSymbol}
              </Button>
            </Link>
          </div>
        ) : null}

        {/* Completion Action + Study Guide Trigger */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border-subtle bg-bg-surface p-5">
          <div className="flex items-center gap-3">
            {lesson.completed ? <SuccessCheck className="h-7 w-7 text-gain" /> : null}
            <div>
              <p className="text-sm font-medium text-text-primary">
                {lesson.completed ? "Lesson completed" : "Finished reading?"}
              </p>
              <p className="text-xs text-text-secondary">
                {statusMessage ??
                  (lesson.completed
                    ? "You've earned the learning points for this step."
                    : `Mark done to earn +${lesson.xpReward} XP and build your streak.`)}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                setTutorContext({ lessonSlug: lesson.slug });
                setTutorOpen(true);
              }}
            >
              <MessageCircleQuestion className="h-4 w-4" strokeWidth={1.5} />
              Ask Study Guide
            </Button>
            <Button size="sm" onClick={markComplete} disabled={marking || lesson.completed}>
              {lesson.completed ? "Completed" : marking ? "Saving..." : "Mark complete"}
            </Button>
          </div>
        </div>

        {/* Navigation Footer */}
        <div className="flex items-center justify-between border-t border-border-subtle pt-6">
          {lesson.prevLesson ? (
            <Link href={`/learn/lessons/${lesson.prevLesson.slug}`}>
              <Button variant="ghost" size="sm">
                <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                Previous
              </Button>
            </Link>
          ) : (
            <span />
          )}

          {lesson.nextLesson ? (
            <Link href={`/learn/lessons/${lesson.nextLesson.slug}`}>
              <Button size="sm">
                Next lesson
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </Link>
          ) : lesson.course.quizzes[0] ? (
            <Link href={`/learn/quiz/${lesson.course.quizzes[0].id}`}>
              <Button size="sm">
                Take course quiz
                <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
              </Button>
            </Link>
          ) : null}
        </div>

        {/* Lesson Discussions */}
        <LessonDiscussions slug={lesson.slug} />
      </article>
    </div>
  );
}
