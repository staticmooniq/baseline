"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

interface AdminAboutResponse {
  about: {
    id: string;
    headline: string;
    subheading: string;
    developerName: string;
    affiliation: string;
    originStory: string;
    isStoryApproved: boolean;
    builtNote: string;
    socialLinksJson: Record<string, string>;
  };
  siteFeedbacks: Array<{
    id: string;
    senderName: string;
    category: string;
    message: string;
    status: string;
    adminNotes: string;
    createdAt: string;
  }>;
  mistakeReports: Array<{
    id: string;
    message: string;
    resolutionStatus: string;
    publicCorrectionNote: string | null;
    createdAt: string;
    lesson: { slug: string; title: string };
  }>;
}

export function AboutFeedbackAdminTab() {
  const queryClient = useQueryClient();
  const { data, isLoading } = useQuery<AdminAboutResponse>({
    queryKey: ["admin-about"],
    queryFn: async () => {
      const r = await fetch("/api/admin/about");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const [headline, setHeadline] = useState("");
  const [subheading, setSubheading] = useState("");
  const [developerName, setDeveloperName] = useState("");
  const [affiliation, setAffiliation] = useState("");
  const [originStory, setOriginStory] = useState("");
  const [isStoryApproved, setIsStoryApproved] = useState(false);
  const [builtNote, setBuiltNote] = useState("");
  const [website, setWebsite] = useState("");
  const [github, setGithub] = useState("");
  const [linkedin, setLinkedin] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [correctionNotes, setCorrectionNotes] = useState<Record<string, string>>({});

  useEffect(() => {
    if (data?.about) {
      setHeadline(data.about.headline);
      setSubheading(data.about.subheading);
      setDeveloperName(data.about.developerName);
      setAffiliation(data.about.affiliation);
      setOriginStory(data.about.originStory);
      setIsStoryApproved(data.about.isStoryApproved);
      setBuiltNote(data.about.builtNote);
      setWebsite(data.about.socialLinksJson?.website ?? "");
      setGithub(data.about.socialLinksJson?.github ?? "");
      setLinkedin(data.about.socialLinksJson?.linkedin ?? "");
    }
  }, [data]);

  async function saveAbout(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const r = await fetch("/api/admin/about", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        headline,
        subheading,
        developerName,
        affiliation,
        originStory,
        isStoryApproved,
        builtNote,
        socialLinksJson: { website, github, linkedin },
      }),
    });
    if (r.ok) {
      setNotice("About page updated — live immediately on /about.");
      queryClient.invalidateQueries({ queryKey: ["admin-about"] });
      queryClient.invalidateQueries({ queryKey: ["public-about"] });
    }
  }

  async function updateFeedbackStatus(
    kind: "LESSON_MISTAKE" | "SITE_CONTACT",
    id: string,
    status: "RESOLVED" | "DISMISSED",
    note?: string
  ) {
    await fetch("/api/admin/about", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kind, id, status, note }),
    });
    queryClient.invalidateQueries({ queryKey: ["admin-about"] });
    queryClient.invalidateQueries({ queryKey: ["public-corrections"] });
  }

  if (isLoading) {
    return <Skeleton className="h-64 w-full" />;
  }

  return (
    <div className="space-y-8">
      {/* Editable About Record */}
      <section className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-6">
        <div>
          <h2 className="text-base font-semibold text-text-primary">About page content</h2>
          <p className="mt-1 text-xs text-text-secondary">
            Stored cleanly in PostgreSQL so you can refine your story and links without editing
            code.
          </p>
        </div>

        <form onSubmit={saveAbout} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Headline</label>
              <Input value={headline} onChange={(e) => setHeadline(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Creator name</label>
              <Input value={developerName} onChange={(e) => setDeveloperName(e.target.value)} />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Subheading</label>
              <Input value={subheading} onChange={(e) => setSubheading(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Affiliation</label>
              <Input value={affiliation} onChange={(e) => setAffiliation(e.target.value)} />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">Origin story</label>
            <Textarea
              rows={4}
              value={originStory}
              onChange={(e) => setOriginStory(e.target.value)}
            />
            <label className="mt-2 inline-flex items-center gap-2 text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={isStoryApproved}
                onChange={(e) => setIsStoryApproved(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong accent-accent"
              />
              Mark origin story as creator-approved (removes Draft badge on /about)
            </label>
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">
              How it&apos;s built note
            </label>
            <Input value={builtNote} onChange={(e) => setBuiltNote(e.target.value)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Website (optional)</label>
              <Input
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                placeholder="https://..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">GitHub (optional)</label>
              <Input
                value={github}
                onChange={(e) => setGithub(e.target.value)}
                placeholder="https://github.com/..."
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">LinkedIn (optional)</label>
              <Input
                value={linkedin}
                onChange={(e) => setLinkedin(e.target.value)}
                placeholder="https://linkedin.com/in/..."
              />
            </div>
          </div>

          {notice ? <p className="text-xs text-gain">{notice}</p> : null}

          <Button type="submit" size="sm">
            <Save className="h-3.5 w-3.5" strokeWidth={1.5} />
            Save About page
          </Button>
        </form>
      </section>

      {/* Lesson Mistake Reports -> Public Corrections Log */}
      <section className="space-y-3 rounded-2xl border border-border-subtle bg-bg-surface p-6">
        <h2 className="text-base font-semibold text-text-primary">
          Lesson mistake reports ({data?.mistakeReports.length ?? 0})
        </h2>
        {(data?.mistakeReports ?? []).length === 0 ? (
          <p className="text-xs text-text-muted">No mistake reports queued yet.</p>
        ) : (
          <div className="space-y-3">
            {data?.mistakeReports.map((rep) => (
              <div
                key={rep.id}
                className="space-y-2 rounded-xl border border-border-subtle bg-bg-elevated/40 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-text-primary">{rep.lesson.title}</span>
                  <Badge>{rep.resolutionStatus}</Badge>
                </div>
                <p className="text-text-secondary">Learner report: {rep.message}</p>
                {rep.publicCorrectionNote ? (
                  <p className="text-gain">Published correction: {rep.publicCorrectionNote}</p>
                ) : null}

                {rep.resolutionStatus === "OPEN" ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Input
                      value={correctionNotes[rep.id] ?? ""}
                      onChange={(e) =>
                        setCorrectionNotes((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder="Public correction note (appears on /corrections)..."
                      className="h-8 flex-1"
                    />
                    <Button
                      size="sm"
                      onClick={() =>
                        updateFeedbackStatus(
                          "LESSON_MISTAKE",
                          rep.id,
                          "RESOLVED",
                          correctionNotes[rep.id] ||
                            "Clarified lesson wording and verified figures."
                        )
                      }
                    >
                      <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Resolve &amp; publish correction
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Site Contact Messages from /about */}
      <section className="space-y-3 rounded-2xl border border-border-subtle bg-bg-surface p-6">
        <h2 className="text-base font-semibold text-text-primary">
          Site feedback messages ({data?.siteFeedbacks.length ?? 0})
        </h2>
        {(data?.siteFeedbacks ?? []).length === 0 ? (
          <p className="text-xs text-text-muted">No messages from /about yet.</p>
        ) : (
          <div className="space-y-3">
            {data?.siteFeedbacks.map((msg) => (
              <div
                key={msg.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border-subtle bg-bg-elevated/40 p-4 text-xs"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-text-primary">{msg.senderName}</span>
                    <Badge>{msg.category}</Badge>
                    <Badge>{msg.status}</Badge>
                  </div>
                  <p className="mt-1 text-text-secondary">{msg.message}</p>
                </div>
                {msg.status === "OPEN" ? (
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() =>
                        updateFeedbackStatus("SITE_CONTACT", msg.id, "RESOLVED", "Noted")
                      }
                    >
                      Mark resolved
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => updateFeedbackStatus("SITE_CONTACT", msg.id, "DISMISSED")}
                    >
                      Dismiss
                    </Button>
                  </div>
                ) : null}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
