"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Flag, MessageSquare, Pin, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";

interface CommentRow {
  id: string;
  body: string;
  createdAt: string;
  author: { id: string; name: string };
}

interface ThreadRow {
  id: string;
  title: string;
  body: string;
  isPinned: boolean;
  createdAt: string;
  author: { id: string; name: string };
  comments: CommentRow[];
}

export function LessonDiscussions({ slug }: { slug: string }) {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [posting, setPosting] = useState(false);
  const [replyBodies, setReplyBodies] = useState<Record<string, string>>({});
  const [replyingId, setReplyingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data, isLoading, isError, refetch } = useQuery<{ threads: ThreadRow[] }>({
    queryKey: ["lesson-threads", slug],
    queryFn: async () => {
      const r = await fetch(`/api/lessons/${encodeURIComponent(slug)}/threads`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  async function handleCreateThread(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setFeedback(null);
    if (title.trim().length < 3 || body.trim().length < 5) {
      setErrorMsg("Add a short title and a few words for your question or note.");
      return;
    }
    setPosting(true);
    try {
      const r = await fetch(`/api/lessons/${encodeURIComponent(slug)}/threads`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: title.trim(), body: body.trim() }),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErrorMsg(res.error ?? "We couldn't post that right now. Try again in a moment.");
        return;
      }
      setTitle("");
      setBody("");
      setFeedback("Posted to this lesson discussion.");
      queryClient.invalidateQueries({ queryKey: ["lesson-threads", slug] });
    } finally {
      setPosting(false);
    }
  }

  async function handleReply(threadId: string) {
    const reply = (replyBodies[threadId] ?? "").trim();
    setErrorMsg(null);
    setFeedback(null);
    if (reply.length < 2) {
      setErrorMsg("Write a brief reply before sending.");
      return;
    }
    setReplyingId(threadId);
    try {
      const r = await fetch(`/api/threads/${encodeURIComponent(threadId)}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ body: reply }),
      });
      const res = await r.json().catch(() => ({}));
      if (!r.ok) {
        setErrorMsg(res.error ?? "Couldn't add your reply right now.");
        return;
      }
      setReplyBodies((prev) => ({ ...prev, [threadId]: "" }));
      setFeedback("Reply added.");
      queryClient.invalidateQueries({ queryKey: ["lesson-threads", slug] });
    } finally {
      setReplyingId(null);
    }
  }

  async function handleReport(targetType: "THREAD" | "COMMENT", targetId: string) {
    setErrorMsg(null);
    setFeedback(null);
    const r = await fetch("/api/community/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        targetType,
        targetId,
        reason: "Needs moderator review from lesson discussion",
      }),
    });
    const res = await r.json().catch(() => ({}));
    if (!r.ok) {
      setErrorMsg(res.error ?? "Couldn't send that report right now.");
      return;
    }
    setFeedback(res.message ?? "Thanks — flagged for review.");
  }

  const threads = data?.threads ?? [];

  return (
    <section
      aria-labelledby="lesson-discussion-heading"
      className="space-y-4 rounded-xl border border-border-subtle bg-bg-surface p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2
            id="lesson-discussion-heading"
            className="flex items-center gap-2 text-sm font-semibold text-text-primary"
          >
            <MessageSquare className="h-4 w-4 text-accent" strokeWidth={1.5} />
            Lesson discussion
          </h2>
          <p className="mt-0.5 text-xs text-text-secondary">
            Ask a beginner question or share what clicked for you.
          </p>
        </div>
        <span className="text-xs text-text-muted tabular-nums">
          {threads.length} {threads.length === 1 ? "thread" : "threads"}
        </span>
      </div>

      <form
        onSubmit={handleCreateThread}
        className="space-y-2.5 rounded-lg border border-border-subtle bg-bg-elevated/40 p-3.5"
      >
        <Input
          placeholder="Short topic or question title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={140}
          aria-label="Discussion topic title"
        />
        <textarea
          rows={2}
          placeholder="Write your question or takeaway in plain words..."
          value={body}
          onChange={(e) => setBody(e.target.value)}
          maxLength={1500}
          aria-label="Discussion message"
          className="w-full rounded-lg border border-border-subtle bg-bg-canvas px-3 py-2 text-sm text-text-primary placeholder:text-text-muted focus:border-accent focus:outline-none"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-text-muted">
            Keep questions educational. Never share personal contact details.
          </p>
          <Button type="submit" size="sm" disabled={posting}>
            <Send className="h-3.5 w-3.5" strokeWidth={1.5} />
            {posting ? "Posting..." : "Post question"}
          </Button>
        </div>
      </form>

      {feedback ? (
        <p className="rounded-lg border border-accent/30 bg-accent-soft/50 px-3 py-2 text-xs text-text-primary">
          {feedback}
        </p>
      ) : null}
      {errorMsg ? (
        <p className="rounded-lg border border-loss/30 bg-loss/10 px-3 py-2 text-xs text-loss">
          {errorMsg}
        </p>
      ) : null}

      {isLoading ? (
        <div className="space-y-3">
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-20 w-full" />
        </div>
      ) : isError ? (
        <div className="rounded-lg border border-border-subtle p-4 text-center">
          <p className="text-xs text-text-secondary">
            Couldn&apos;t load lesson comments right now.
          </p>
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => refetch()}>
            Try again
          </Button>
        </div>
      ) : threads.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border-subtle px-4 py-6 text-center text-xs text-text-muted">
          No questions posted for this lesson yet. Start the first conversation above.
        </p>
      ) : (
        <div className="space-y-3">
          {threads.map((thread) => (
            <div
              key={thread.id}
              className="space-y-3 rounded-lg border border-border-subtle bg-bg-canvas/70 p-4"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {thread.isPinned ? (
                      <span className="inline-flex items-center gap-1 rounded bg-accent-soft px-1.5 py-0.5 text-[10px] font-medium text-accent">
                        <Pin className="h-3 w-3" strokeWidth={1.5} />
                        Pinned
                      </span>
                    ) : null}
                    <h3 className="text-sm font-medium text-text-primary">{thread.title}</h3>
                  </div>
                  <p className="mt-0.5 text-[11px] text-text-muted">
                    {thread.author.name} ·{" "}
                    {new Date(thread.createdAt).toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleReport("THREAD", thread.id)}
                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-[11px] text-text-muted transition hover:bg-bg-elevated hover:text-text-primary"
                  aria-label={`Report thread ${thread.title}`}
                >
                  <Flag className="h-3 w-3" strokeWidth={1.5} />
                  Report
                </button>
              </div>

              <p className="whitespace-pre-line text-xs leading-relaxed text-text-secondary">
                {thread.body}
              </p>

              {thread.comments.length > 0 ? (
                <div className="space-y-2 border-l-2 border-border-subtle pl-3">
                  {thread.comments.map((comment) => (
                    <div
                      key={comment.id}
                      className="flex items-start justify-between gap-2 rounded-md bg-bg-surface/80 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-text-primary">
                          {comment.author.name}
                          <span className="ml-2 font-normal text-text-muted">
                            {new Date(comment.createdAt).toLocaleDateString("en-IN", {
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </p>
                        <p className="mt-0.5 text-xs text-text-secondary">{comment.body}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleReport("COMMENT", comment.id)}
                        className="shrink-0 rounded p-1 text-text-muted transition hover:text-text-primary"
                        aria-label="Report reply"
                      >
                        <Flag className="h-3 w-3" strokeWidth={1.5} />
                      </button>
                    </div>
                  ))}
                </div>
              ) : null}

              <div className="flex items-center gap-2 pt-1">
                <Input
                  placeholder="Write a helpful reply..."
                  value={replyBodies[thread.id] ?? ""}
                  onChange={(e) =>
                    setReplyBodies((prev) => ({ ...prev, [thread.id]: e.target.value }))
                  }
                  maxLength={1000}
                  aria-label={`Reply to ${thread.title}`}
                  className="h-8 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="secondary"
                  disabled={replyingId === thread.id}
                  onClick={() => handleReply(thread.id)}
                >
                  {replyingId === thread.id ? "Sending..." : "Reply"}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
