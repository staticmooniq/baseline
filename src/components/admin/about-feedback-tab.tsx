"use client";

import React, { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, Save, Trash2, Upload, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { DEFAULT_TEAM_MEMBERS, type TeamMember } from "@/lib/about";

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
    socialLinksJson: {
      website?: string;
      github?: string;
      linkedin?: string;
      teamMembers?: TeamMember[];
    };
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
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>(DEFAULT_TEAM_MEMBERS);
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
      const existingTeam = data.about.socialLinksJson?.teamMembers;
      setTeamMembers(
        Array.isArray(existingTeam) && existingTeam.length > 0
          ? existingTeam
          : DEFAULT_TEAM_MEMBERS
      );
    }
  }, [data]);

  function handleAvatarUpload(memberId: string, file: File | undefined) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement("canvas");
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        const compressed = canvas.toDataURL("image/jpeg", 0.82);
        setTeamMembers((prev) =>
          prev.map((m) => (m.id === memberId ? { ...m, avatarUrl: compressed } : m))
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveAbout(e: React.FormEvent) {
    e.preventDefault();
    setNotice(null);
    const cleanedTeam = teamMembers
      .map((m) => ({
        ...m,
        name: m.name.trim() || "Creator",
        role: m.role.trim(),
        bio: m.bio.trim(),
        avatarUrl: m.avatarUrl.trim(),
      }))
      .filter((m) => m.name.length > 0);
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
        socialLinksJson: {
          website,
          github,
          linkedin,
          teamMembers: cleanedTeam,
        },
      }),
    });
    if (r.ok) {
      setNotice("About page & team profiles updated — live immediately on /about.");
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

          {/* Creators & Team Profiles (with profile photos) */}
          <div className="space-y-3 border-t border-border-subtle pt-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-xs font-semibold text-text-primary">
                  Creators &amp; team profiles
                </h3>
                <p className="text-[11px] text-text-muted">
                  Add everyone building the platform with their description and profile picture.
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                variant="secondary"
                onClick={() =>
                  setTeamMembers((prev) => [
                    ...prev,
                    {
                      id: `creator-${Date.now()}`,
                      name: "New person",
                      role: "Role or affiliation",
                      bio: "",
                      avatarUrl: "",
                    },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" strokeWidth={1.6} />
                Add person
              </Button>
            </div>

            <div className="space-y-3">
              {teamMembers.map((member, idx) => (
                <div
                  key={member.id}
                  className="space-y-3 rounded-xl border border-border-subtle bg-bg-elevated/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border-strong bg-bg-surface">
                        {member.avatarUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={member.avatarUrl}
                            alt={member.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <User className="h-5 w-5 text-text-muted" strokeWidth={1.5} />
                        )}
                      </div>
                      <span className="font-mono text-[11px] text-text-muted">
                        Person {idx + 1}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-border-subtle bg-bg-surface px-3 py-1.5 text-[11px] font-medium text-text-primary hover:border-border-strong">
                        <Upload className="h-3 w-3 text-accent" strokeWidth={1.6} />
                        <span>Upload photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="sr-only"
                          onChange={(e) => handleAvatarUpload(member.id, e.target.files?.[0])}
                        />
                      </label>
                      {member.avatarUrl ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setTeamMembers((prev) =>
                              prev.map((m) =>
                                m.id === member.id ? { ...m, avatarUrl: "" } : m
                              )
                            )
                          }
                        >
                          Clear photo
                        </Button>
                      ) : null}
                      {teamMembers.length > 1 ? (
                        <Button
                          type="button"
                          size="sm"
                          variant="ghost"
                          aria-label={`Remove ${member.name}`}
                          onClick={() =>
                            setTeamMembers((prev) => prev.filter((m) => m.id !== member.id))
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-loss" strokeWidth={1.6} />
                        </Button>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="mb-1 block text-[11px] text-text-secondary">Name</label>
                      <Input
                        value={member.name}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((m) =>
                              m.id === member.id ? { ...m, name: e.target.value } : m
                            )
                          )
                        }
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-[11px] text-text-secondary">
                        Role / College
                      </label>
                      <Input
                        value={member.role}
                        onChange={(e) =>
                          setTeamMembers((prev) =>
                            prev.map((m) =>
                              m.id === member.id ? { ...m, role: e.target.value } : m
                            )
                          )
                        }
                      />
                    </div>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-text-secondary">
                      Photo URL (optional if uploading above)
                    </label>
                    <Input
                      value={member.avatarUrl.startsWith("data:") ? "" : member.avatarUrl}
                      placeholder={
                        member.avatarUrl.startsWith("data:")
                          ? "Uploaded photo saved cleanly (paste URL to replace)"
                          : "https://..."
                      }
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          prev.map((m) =>
                            m.id === member.id ? { ...m, avatarUrl: e.target.value } : m
                          )
                        )
                      }
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] text-text-secondary">
                      Short bio / description
                    </label>
                    <Textarea
                      rows={3}
                      value={member.bio}
                      onChange={(e) =>
                        setTeamMembers((prev) =>
                          prev.map((m) =>
                            m.id === member.id ? { ...m, bio: e.target.value } : m
                          )
                        )
                      }
                    />
                  </div>
                </div>
              ))}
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
