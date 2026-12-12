"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery } from "@tanstack/react-query";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  FileWarning,
  Send,
  ShieldCheck,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { DEFAULT_TEAM_MEMBERS, type TeamMember } from "@/lib/about";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Disclaimer } from "@/components/disclaimer";
import { FadeSlide, ScrollProgressBar } from "@/components/motion/primitives";

interface AboutRecord {
  id: string;
  headline: string;
  subheading: string;
  developerName: string;
  affiliation: string;
  originStory: string;
  isStoryApproved: boolean;
  builtNote: string;
  promiseItemsJson: string[];
  socialLinksJson: {
    website?: string;
    github?: string;
    linkedin?: string;
    teamMembers?: TeamMember[];
  };
}

export default function AboutPage() {
  const [senderName, setSenderName] = useState("");
  const [category, setCategory] = useState("General");
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const aboutQuery = useQuery<{ about: AboutRecord }>({
    queryKey: ["public-about"],
    queryFn: async () => {
      const r = await fetch("/api/about");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const feedbackMutation = useMutation({
    mutationFn: async () => {
      const r = await fetch("/api/about", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ senderName, category, message }),
      });
      const json = await r.json();
      if (!r.ok) throw new Error(json.error ?? "We couldn't save your message right now.");
      return json as { message: string };
    },
    onSuccess: (res) => {
      setErrorMsg(null);
      setNotice(res.message);
      setSenderName("");
      setMessage("");
    },
    onError: (err: Error) => {
      setNotice(null);
      setErrorMsg(err.message);
    },
  });

  const about = aboutQuery.data?.about;
  const socialEntries = Object.entries(about?.socialLinksJson ?? {}).filter(
    ([key, val]) =>
      key !== "teamMembers" && typeof val === "string" && val.trim().length > 0
  ) as Array<[string, string]>;
  const teamMembers: TeamMember[] =
    Array.isArray(about?.socialLinksJson?.teamMembers) &&
    about.socialLinksJson.teamMembers.length > 0
      ? about.socialLinksJson.teamMembers
      : DEFAULT_TEAM_MEMBERS;

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="About page scroll progress" />
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link href="/dashboard" className="text-sm font-semibold tracking-tight text-text-primary">
            {BRAND.name}
          </Link>
          <div className="flex items-center gap-4 text-xs">
            <Link href="/credits" className="text-text-secondary hover:text-text-primary">
              Credits
            </Link>
            <Link href="/corrections" className="text-text-secondary hover:text-text-primary">
              Corrections
            </Link>
            <Link href="/dashboard">
              <Button size="sm" variant="secondary">
                Open app
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-10 px-4 py-14 sm:px-6">
        <Link
          href="/"
          className="liquid-glass inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 font-mono text-[11px] text-text-secondary transition-colors hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.6} />
          Back to home
        </Link>

        {aboutQuery.isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-12 w-3/4" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-36 w-full" />
          </div>
        ) : aboutQuery.isError || !about ? (
          <div className="liquid-glass rounded-2xl p-8 text-center">
            <p className="text-sm text-text-secondary">
              We couldn&apos;t load this page right now.
            </p>
            <Button size="sm" className="mt-4" onClick={() => aboutQuery.refetch()}>
              Try again
            </Button>
          </div>
        ) : (
          <>
            <FadeSlide className="space-y-5 border-b border-border-subtle pb-10">
              <Badge>About {BRAND.name}</Badge>
              <h1 className="text-4xl font-medium leading-[1.04] tracking-[-0.04em] text-text-primary sm:text-5xl">
                {about.headline}
              </h1>
              <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-lg">
                {about.subheading}
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1 font-mono text-[11px] text-text-muted">
                <span>Created by {about.developerName}</span>
                <span>·</span>
                <span>{about.affiliation}</span>
              </div>
            </FadeSlide>

            {/* Creators & Team Members */}
            <FadeSlide className="space-y-4">
              <h2 className="text-lg font-medium tracking-tight text-text-primary">
                The people behind {BRAND.name}
              </h2>
              <div className="grid gap-5 sm:grid-cols-2">
                {teamMembers.map((member) => {
                  const initials = member.name
                    .split(/\s+/)
                    .filter(Boolean)
                    .slice(0, 2)
                    .map((p) => p[0]?.toUpperCase() ?? "")
                    .join("");
                  return (
                    <div
                      key={member.id}
                      className="liquid-glass flex flex-col gap-4 rounded-2xl p-6"
                    >
                      <div className="flex items-center gap-4">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-bg-surface text-sm font-semibold text-accent">
                          {member.avatarUrl ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={member.avatarUrl}
                              alt={member.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span>{initials || "C"}</span>
                          )}
                        </div>
                        <div className="min-w-0">
                          <h3 className="text-base font-medium text-text-primary">
                            {member.name}
                          </h3>
                          {member.role ? (
                            <p className="text-xs text-text-muted">{member.role}</p>
                          ) : null}
                        </div>
                      </div>
                      {member.bio ? (
                        <p className="text-sm leading-relaxed text-text-secondary">
                          {member.bio}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </FadeSlide>

            <FadeSlide className="liquid-glass space-y-4 rounded-2xl p-6 sm:p-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-medium tracking-tight text-text-primary">
                  Why it started
                </h2>
                {!about.isStoryApproved ? (
                  <Badge>Draft note — awaiting creator review</Badge>
                ) : null}
              </div>
              <p className="text-sm leading-7 text-text-secondary sm:text-base">
                {about.originStory}
              </p>
            </FadeSlide>

            <div className="grid gap-6 md:grid-cols-2">
              <FadeSlide className="liquid-glass space-y-4 rounded-2xl p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <BookOpen className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <h2>How it&apos;s built</h2>
                </div>
                <p className="text-sm leading-relaxed text-text-secondary">{about.builtNote}</p>

                {socialEntries.length > 0 ? (
                  <div className="flex flex-wrap gap-3 border-t border-border-subtle pt-4">
                    {socialEntries.map(([label, href]) => (
                      <a
                        key={label}
                        href={href}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-xs capitalize text-accent hover:underline"
                      >
                        {label}
                        <ExternalLink className="h-3 w-3" strokeWidth={1.6} />
                      </a>
                    ))}
                  </div>
                ) : null}
              </FadeSlide>

              <FadeSlide className="liquid-glass space-y-4 rounded-2xl p-6">
                <div className="flex items-center gap-2 text-sm font-medium text-text-primary">
                  <ShieldCheck className="h-4 w-4 text-accent" strokeWidth={1.6} />
                  <h2>Our promise</h2>
                </div>
                <ul className="space-y-2.5">
                  {(Array.isArray(about.promiseItemsJson) ? about.promiseItemsJson : []).map(
                    (item) => (
                      <li key={item} className="flex items-start gap-2.5 text-sm text-text-secondary">
                        <CheckCircle2
                          className="mt-0.5 h-4 w-4 shrink-0 text-accent"
                          strokeWidth={1.6}
                        />
                        <span>{item}</span>
                      </li>
                    )
                  )}
                </ul>
              </FadeSlide>
            </div>

            <FadeSlide className="liquid-glass flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
              <div>
                <h2 className="text-sm font-medium text-text-primary">
                  Sources, licences and public corrections
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Every lesson names its source and open licence, and verified reader fixes are
                  logged openly.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Link href="/credits">
                  <Button variant="secondary" size="sm">
                    <BookOpen className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Sources &amp; credits
                  </Button>
                </Link>
                <Link href="/corrections">
                  <Button variant="secondary" size="sm">
                    <FileWarning className="h-3.5 w-3.5" strokeWidth={1.6} />
                    Corrections log
                  </Button>
                </Link>
              </div>
            </FadeSlide>

            <FadeSlide className="liquid-glass space-y-5 rounded-2xl p-6 sm:p-8">
              <div>
                <h2 className="text-lg font-medium tracking-tight text-text-primary">
                  Send a note
                </h2>
                <p className="mt-1 text-xs text-text-secondary">
                  Share an idea, ask a question, or report something unclear. Saved straight in the
                  app without tracking scripts or external email tools.
                </p>
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  feedbackMutation.mutate();
                }}
                className="space-y-4"
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                      Your name
                    </label>
                    <Input
                      required
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Aarav, Priya, or Sam"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                      Topic
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="h-10 w-full rounded-lg border border-border-subtle bg-bg-surface/90 px-3 text-sm text-text-primary focus:border-accent focus:outline-none"
                    >
                      <option value="General">General feedback</option>
                      <option value="Content suggestion">Lesson idea</option>
                      <option value="Report bug">Something looks broken</option>
                      <option value="Say hello">Say hello</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-medium text-text-secondary">
                    Message
                  </label>
                  <Textarea
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Write your feedback or suggestion in plain words..."
                  />
                </div>

                {errorMsg ? <p className="text-xs text-loss">{errorMsg}</p> : null}
                {notice ? <p className="text-xs text-gain">{notice}</p> : null}

                <Button type="submit" size="sm" variant="chrome" disabled={feedbackMutation.isPending}>
                  <Send className="h-3.5 w-3.5" strokeWidth={1.6} />
                  {feedbackMutation.isPending ? "Saving..." : "Send message"}
                </Button>
              </form>
            </FadeSlide>
          </>
        )}
      </main>

      <footer className="border-t border-border-subtle py-8">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-text-muted sm:px-6">
          <span>{BRAND.name}</span>
          <Disclaimer />
        </div>
      </footer>
    </div>
  );
}
