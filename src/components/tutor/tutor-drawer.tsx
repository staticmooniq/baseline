"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, MessageSquare, Send, X } from "lucide-react";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclaimer } from "@/components/disclaimer";

interface ChatMessage {
  id: string;
  role: "user" | "guide";
  text: string;
  suggestions?: string[];
}

export function TutorDrawer() {
  const open = useUiStore((s) => s.tutorOpen);
  const setOpen = useUiStore((s) => s.setTutorOpen);
  const context = useUiStore((s) => s.tutorContext);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: "welcome",
      role: "guide",
      text: "Ask me what any finance word means, ask for a review of your portfolio health, compare your ideal blueprint, or try a quick quiz.",
      suggestions: [
        "Review my portfolio health",
        "Compare my ideal blueprint",
        "What is inflation?",
        "Quiz me on this topic",
      ],
    },
  ]);

  async function sendQuestion(question: string, mode: "qna" | "quiz" = "qna") {
    const trimmed = question.trim();
    if (!trimmed || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/tutor/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: trimmed,
          context: { ...context, mode },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: "guide",
            text: data.error ?? "Something went wrong on our side. Try again in a moment.",
          },
        ]);
      } else {
        setMessages((prev) => [
          ...prev,
          {
            id: `g-${Date.now()}`,
            role: "guide",
            text: data.reply.answer,
            suggestions: data.reply.suggestedQuestions,
          },
        ]);
      }
    } catch {
      setMessages((prev) => [
        ...prev,
        {
          id: `g-${Date.now()}`,
          role: "guide",
          text: "Couldn't reach the study guide right now. Check your connection and try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <AnimatePresence>
      {open ? (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs"
          />
          <motion.aside
            role="dialog"
            aria-label="Study Guide"
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "spring", stiffness: 340, damping: 32 }}
            className="glass-modal fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-border-strong shadow-floating"
          >
            <div className="flex items-center justify-between border-b border-border-subtle px-5 py-4">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent-soft text-accent">
                  <BookOpen className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-text-primary">Study Guide</h2>
                  <p className="text-xs text-text-muted">Plain-language explanations</p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close study guide"
                onClick={() => setOpen(false)}
                className="rounded-md p-1.5 text-text-muted transition-colors hover:bg-bg-subtle hover:text-text-primary"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={
                    m.role === "user"
                      ? "ml-8 rounded-xl bg-accent px-4 py-2.5 text-sm text-accent-contrast"
                      : "mr-4 rounded-xl border border-border-subtle bg-bg-surface/90 px-4 py-3 text-sm text-text-primary"
                  }
                >
                  <p className="whitespace-pre-line leading-relaxed">{m.text}</p>
                  {m.role === "guide" && m.suggestions && m.suggestions.length > 0 ? (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {m.suggestions.map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={() =>
                            sendQuestion(sug, sug.toLowerCase().includes("quiz") ? "quiz" : "qna")
                          }
                          className="rounded-full border border-border-subtle bg-bg-elevated px-2.5 py-1 text-xs text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
                        >
                          {sug}
                        </button>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {loading ? (
                <div className="mr-8 rounded-xl border border-border-subtle bg-bg-surface px-4 py-3 text-xs text-text-muted">
                  Looking that up for you...
                </div>
              ) : null}
            </div>

            <div className="border-t border-border-subtle px-5 py-3">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendQuestion(input);
                }}
                className="flex items-center gap-2"
              >
                <Input
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  placeholder="Ask about a word, lesson, or order..."
                  aria-label="Ask the study guide"
                />
                <Button
                  type="submit"
                  size="icon"
                  disabled={loading || !input.trim()}
                  aria-label="Send question"
                >
                  <Send className="h-4 w-4" strokeWidth={1.5} />
                </Button>
              </form>
              <div className="mt-2.5 flex items-center justify-between gap-2">
                <Disclaimer />
                <button
                  type="button"
                  onClick={() => sendQuestion("Quiz me", "quiz")}
                  className="inline-flex items-center gap-1 text-xs text-accent hover:underline"
                >
                  <MessageSquare className="h-3 w-3" strokeWidth={1.5} />
                  Quick quiz
                </button>
              </div>
            </div>
          </motion.aside>
        </>
      ) : null}
    </AnimatePresence>
  );
}
