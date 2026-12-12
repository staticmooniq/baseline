"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SuccessCheck } from "@/components/motion/primitives";
import { cn } from "@/lib/utils";

interface QuizDetail {
  quiz: {
    id: string;
    title: string;
    description: string;
    passPercentage: number;
    course: { slug: string; title: string } | null;
    questions: Array<{
      id: string;
      type: string;
      prompt: string;
      optionsJson: string[];
      orderIndex: number;
    }>;
  };
}

interface QuizResult {
  scorePercent: number;
  correctCount: number;
  totalCount: number;
  passed: boolean;
  message: string;
  feedback: Array<{
    questionId: string;
    selectedIndex: number;
    correctIndex: number;
    isCorrect: boolean;
    explanation: string;
  }>;
}

export default function QuizPage() {
  const params = useParams<{ id: string }>();
  const quizId = params.id;
  const queryClient = useQueryClient();

  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<QuizResult | null>(null);

  const { data, isLoading } = useQuery<QuizDetail>({
    queryKey: ["quiz", quizId],
    queryFn: async () => {
      const r = await fetch(`/api/quizzes/${quizId}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function submitQuiz() {
    setError(null);
    setSubmitting(true);
    try {
      const r = await fetch(`/api/quizzes/${quizId}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const res = await r.json();
      if (!r.ok) {
        setError(res.error ?? "We couldn't check your answers right now.");
      } else {
        setResult(res);
        queryClient.invalidateQueries({ queryKey: ["courses"] });
        queryClient.invalidateQueries({ queryKey: ["me"] });
      }
    } catch {
      setError("Could not submit your quiz right now. Try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (isLoading || !data) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-16 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  const { quiz } = data;
  const allAnswered = quiz.questions.every((q) => answers[q.id] !== undefined);

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <Link
        href={quiz.course ? `/learn/${quiz.course.slug}` : "/learn"}
        className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
        Back to {quiz.course?.title ?? "courses"}
      </Link>

      <div className="border-b border-border-subtle pb-6">
        <p className="mono-eyebrow text-accent">[ KNOWLEDGE CHECK ]</p>
        <h1 className="mt-2 text-2xl font-medium tracking-[-0.03em] text-text-primary sm:text-3xl">
          {quiz.title}
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">{quiz.description}</p>
      </div>

      {result ? (
        <div className="liquid-glass flex items-center gap-4 rounded-2xl p-6 shadow-floating">
          {result.passed ? <SuccessCheck className="h-10 w-10 shrink-0 text-gain" /> : null}
          <div>
            <p className="text-base font-semibold text-text-primary">
              Score: {result.scorePercent}% ({result.correctCount} of {result.totalCount} right)
            </p>
            <p className="mt-1 text-sm text-text-secondary">{result.message}</p>
          </div>
        </div>
      ) : null}

      {error ? (
        <div className="rounded-xl border border-loss/30 bg-loss-soft px-4 py-3 text-xs text-loss">
          {error}
        </div>
      ) : null}

      <div className="space-y-6">
        {quiz.questions.map((q, idx) => {
          const fb = result?.feedback.find((f) => f.questionId === q.id);
          return (
            <div key={q.id} className="liquid-glass rounded-2xl p-6">
              <p className="text-sm font-medium text-text-primary">
                <span className="mr-2 font-mono text-xs text-text-muted">Q{idx + 1}.</span>
                {q.prompt}
              </p>

              <div className="mt-4 space-y-2">
                {q.optionsJson.map((opt, optIdx) => {
                  const chosen = answers[q.id] === optIdx;
                  const isCorrectOpt = fb && fb.correctIndex === optIdx;
                  const isWrongChosen = fb && chosen && !fb.isCorrect;

                  return (
                    <button
                      key={opt}
                      type="button"
                      disabled={Boolean(result)}
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                      className={cn(
                        "flex w-full items-center justify-between rounded-xl border px-4 py-3 text-left text-sm transition-colors",
                        isCorrectOpt
                          ? "border-gain bg-gain-soft text-text-primary"
                          : isWrongChosen
                            ? "border-loss bg-loss-soft text-text-primary"
                            : chosen
                              ? "border-accent bg-accent-soft font-medium text-text-primary"
                              : "border-border-subtle bg-bg-surface/65 text-text-secondary hover:border-border-strong"
                      )}
                    >
                      <span>{opt}</span>
                      {isCorrectOpt ? <Check className="h-4 w-4 text-gain" /> : null}
                      {isWrongChosen ? <X className="h-4 w-4 text-loss" /> : null}
                    </button>
                  );
                })}
              </div>

              {fb ? (
                <p className="mt-3 rounded-xl bg-bg-elevated px-3.5 py-2.5 text-xs leading-relaxed text-text-secondary">
                  {fb.explanation}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        {result ? (
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setResult(null);
                setAnswers({});
              }}
            >
              Retake quiz
            </Button>
            <div className="flex flex-wrap gap-2">
              {result.passed ? (
                <Link href="/learn/certificates">
                  <Button variant="secondary">View certificate</Button>
                </Link>
              ) : null}
              <Link href="/trade">
                <Button variant="chrome">Try practising in Trade</Button>
              </Link>
            </div>
          </>
        ) : (
          <Button variant="chrome" onClick={submitQuiz} disabled={!allAnswered || submitting}>
            {submitting ? "Checking answers..." : "Submit quiz"}
          </Button>
        )}
      </div>
    </div>
  );
}
