"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, CheckCircle2, ExternalLink, History, Plus, RotateCcw, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";

interface TrackCountRow {
  track: string;
  slug: string;
  draftFull: number;
  reviewed: number;
  approved: number;
  changesRequested: number;
  rejected: number;
  outlines: number;
}

interface ReviewLessonRow {
  id: string;
  slug: string;
  title: string;
  summary: string;
  lessonType: string;
  difficulty: string;
  reviewStatus: string;
  reviewedByName: string | null;
  lastReviewedAt: string | null;
  isOutlineOnly: boolean;
  version: number;
  trackTitle: string;
  trackSlug: string;
  moduleTitle: string;
  moduleVisibility: string;
  bodyMarkdown: string;
  sources: Array<{
    title: string;
    publisher: string;
    url: string;
    licence: string;
    retrievedOn: string;
  }>;
  checklist: {
    hasSources: boolean;
    allLicencesPermitted: boolean;
    isFullLesson: boolean;
  };
}

interface AdminReviewResponse {
  tracks: Array<{ id: string; slug: string; title: string }>;
  countsByTrack: TrackCountRow[];
  lessons: ReviewLessonRow[];
}

interface AdminContentTracksResponse {
  tracks: Array<{
    id: string;
    slug: string;
    title: string;
    modules: Array<{
      id: string;
      slug: string;
      title: string;
      orderIndex: number;
      visibility: string;
    }>;
  }>;
}

interface LessonDetailResponse {
  lesson: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    bodyMarkdown: string;
    version: number;
    revisions: Array<{
      id: string;
      versionNumber: number;
      title: string;
      changeSummary: string;
      createdAt: string;
      editedBy?: { name: string } | null;
    }>;
  };
}

export function ContentReviewCmsTab() {
  const queryClient = useQueryClient();
  const [statusFilter, setStatusFilter] = useState("DRAFT");
  const [trackFilter, setTrackFilter] = useState("ALL");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reviewComment, setReviewComment] = useState("");
  const [actionMsg, setActionMsg] = useState<string | null>(null);

  // Selected lesson drawer for edit / revisions
  const [activeLessonId, setActiveLessonId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editSummary, setEditSummary] = useState("");
  const [editMarkdown, setEditMarkdown] = useState("");
  const [editReason, setEditReason] = useState("");

  // Create new lesson form
  const [createTrackId, setCreateTrackId] = useState("");
  const [createModuleId, setCreateModuleId] = useState("");
  const [newSlug, setNewSlug] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [newSummary, setNewSummary] = useState("");
  const [newBody, setNewBody] = useState(
    "## Hook\nEveryday choices shape your finances.\n\n## Plain explanation\nKeep explanations concise and free of jargon.\n\n## Real-life example\nA monthly saving plan works steadily.\n\n## Try it\nTest one trade idea in the simulator.\n\n## Common mistake\nSkipping an emergency cushion.\n\n## Quick check\nWrite your own note to lock this in.\n\n## Sources\nOpenStax Personal Finance (CC BY)."
  );
  const [newSourceTitle, setNewSourceTitle] = useState("OpenStax Personal Finance");
  const [newSourcePub, setNewSourcePub] = useState("OpenStax");
  const [newSourceUrl, setNewSourceUrl] = useState(
    "https://openstax.org/details/books/principles-finance"
  );
  const [newSourceLicence, setNewSourceLicence] = useState("CC BY 4.0");
  const [approveNow, setApproveNow] = useState(true);
  const [creating, setCreating] = useState(false);

  const reviewQuery = useQuery<AdminReviewResponse>({
    queryKey: ["admin-review", statusFilter, trackFilter],
    queryFn: async () => {
      const r = await fetch(
        `/api/admin/review?status=${encodeURIComponent(statusFilter)}&track=${encodeURIComponent(trackFilter)}`
      );
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const cmsTracksQuery = useQuery<AdminContentTracksResponse>({
    queryKey: ["admin-cms-tracks"],
    queryFn: async () => {
      const r = await fetch("/api/admin/content");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const lessonDetailQuery = useQuery<LessonDetailResponse>({
    queryKey: ["admin-cms-lesson", activeLessonId],
    enabled: Boolean(activeLessonId),
    queryFn: async () => {
      const r = await fetch(`/api/admin/content?lessonId=${encodeURIComponent(activeLessonId!)}`);
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const activeTrackModules = useMemo(() => {
    const tracks = cmsTracksQuery.data?.tracks ?? [];
    const targetTrack = tracks.find((t) => t.id === createTrackId) ?? tracks[0];
    return targetTrack?.modules ?? [];
  }, [cmsTracksQuery.data, createTrackId]);

  function openEditor(row: ReviewLessonRow) {
    setActiveLessonId(row.id);
    setEditTitle(row.title);
    setEditSummary(row.summary);
    setEditMarkdown(row.bodyMarkdown || "");
    setEditReason("");
  }

  async function runReviewAction(
    action: "APPROVE" | "REQUEST_CHANGES" | "REJECT" | "MARK_REVIEWED",
    lessonId: string
  ) {
    setActionMsg(null);
    const r = await fetch("/api/admin/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, lessonId, comment: reviewComment || undefined }),
    });
    const json = await r.json();
    if (!r.ok) {
      setActionMsg(json.error ?? "Review action failed.");
      return;
    }
    setActionMsg(`Lesson updated (${action.toLowerCase().replace("_", " ")}).`);
    queryClient.invalidateQueries({ queryKey: ["admin-review"] });
    queryClient.invalidateQueries({ queryKey: ["tracks"] });
    queryClient.invalidateQueries({ queryKey: ["admin-cms-lesson", lessonId] });
  }

  async function runBulkApprove() {
    if (selectedIds.length === 0) return;
    setActionMsg(null);
    const r = await fetch("/api/admin/review", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "BULK_APPROVE",
        lessonIds: selectedIds,
        comment: reviewComment || "Bulk approved in review queue",
      }),
    });
    const json = await r.json();
    if (!r.ok) {
      setActionMsg(json.error ?? "Bulk approve failed.");
      return;
    }
    setActionMsg(json.message);
    setSelectedIds([]);
    queryClient.invalidateQueries({ queryKey: ["admin-review"] });
    queryClient.invalidateQueries({ queryKey: ["tracks"] });
  }

  async function saveLessonEdit() {
    if (!activeLessonId) return;
    setActionMsg(null);
    const r = await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        lessonId: activeLessonId,
        title: editTitle,
        summary: editSummary,
        bodyMarkdown: editMarkdown,
        changeSummary: editReason || "Updated content in Admin CMS",
      }),
    });
    const json = await r.json();
    if (!r.ok) {
      setActionMsg(json.error ?? "Could not save revision.");
      return;
    }
    setActionMsg(`Saved new version v${json.lesson.version}.`);
    setEditReason("");
    queryClient.invalidateQueries({ queryKey: ["admin-review"] });
    queryClient.invalidateQueries({ queryKey: ["admin-cms-lesson", activeLessonId] });
  }

  async function restoreRevision(revisionId: string) {
    if (!activeLessonId) return;
    const r = await fetch("/api/admin/content", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ lessonId: activeLessonId, restoreRevisionId: revisionId }),
    });
    const json = await r.json();
    if (r.ok && json.lesson) {
      setEditTitle(json.lesson.title);
      setEditSummary(json.lesson.summary);
      setEditMarkdown(json.lesson.bodyMarkdown);
      setActionMsg(`Restored snapshot into v${json.lesson.version}.`);
      queryClient.invalidateQueries({ queryKey: ["admin-review"] });
      queryClient.invalidateQueries({ queryKey: ["admin-cms-lesson", activeLessonId] });
    }
  }

  async function handleCreateLesson(e: React.FormEvent) {
    e.preventDefault();
    const targetModId = createModuleId || activeTrackModules[0]?.id;
    if (!targetModId) {
      setActionMsg("Pick a module before creating a lesson.");
      return;
    }
    setCreating(true);
    setActionMsg(null);
    try {
      const r = await fetch("/api/admin/content", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "LESSON",
          moduleId: targetModId,
          slug: newSlug,
          title: newTitle,
          summary: newSummary,
          bodyMarkdown: newBody,
          sourceTitle: newSourceTitle,
          sourcePublisher: newSourcePub,
          sourceUrl: newSourceUrl,
          sourceLicence: newSourceLicence,
          approveNow,
        }),
      });
      const json = await r.json();
      if (!r.ok) {
        setActionMsg(json.error ?? "Could not create lesson.");
      } else {
        setActionMsg(`Created lesson "${json.lesson.title}" (${json.lesson.reviewStatus}).`);
        setNewSlug("");
        setNewTitle("");
        setNewSummary("");
        queryClient.invalidateQueries({ queryKey: ["admin-review"] });
        queryClient.invalidateQueries({ queryKey: ["tracks"] });
      }
    } finally {
      setCreating(false);
    }
  }

  const lessons = reviewQuery.data?.lessons ?? [];

  return (
    <div className="space-y-8">
      {actionMsg ? (
        <div className="rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-xs text-text-primary">
          {actionMsg}
        </div>
      ) : null}

      {/* Track Status Summary Table */}
      <section className="space-y-3 rounded-2xl border border-border-subtle bg-bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-text-primary">
            Library counts by track and status
          </h2>
          <span className="text-xs text-text-muted">Learners only see Approved full lessons</span>
        </div>

        {reviewQuery.isLoading ? (
          <Skeleton className="h-32 w-full" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[600px] text-left text-xs">
              <thead>
                <tr className="border-b border-border-subtle text-text-muted">
                  <th className="py-2 font-medium">Track / Course</th>
                  <th className="py-2 font-medium tabular-nums">Draft (Full)</th>
                  <th className="py-2 font-medium tabular-nums">Reviewed</th>
                  <th className="py-2 font-medium tabular-nums">Approved</th>
                  <th className="py-2 font-medium tabular-nums">Changes Req.</th>
                  <th className="py-2 font-medium tabular-nums">Outlines</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border-subtle">
                {(reviewQuery.data?.countsByTrack ?? []).map((row) => (
                  <tr key={row.slug}>
                    <td className="py-2 font-medium text-text-primary">{row.track}</td>
                    <td className="py-2 tabular-nums text-text-secondary">{row.draftFull}</td>
                    <td className="py-2 tabular-nums text-text-secondary">{row.reviewed}</td>
                    <td className="py-2 tabular-nums font-medium text-gain">{row.approved}</td>
                    <td className="py-2 tabular-nums text-text-secondary">
                      {row.changesRequested}
                    </td>
                    <td className="py-2 tabular-nums text-text-muted">{row.outlines}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Review Queue Filters & Bulk Approve */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              aria-label="Filter by review status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setSelectedIds([]);
              }}
              className="h-9 rounded-lg border border-border-subtle bg-bg-surface px-3 text-text-primary"
            >
              <option value="DRAFT">Drafts awaiting review</option>
              <option value="REVIEWED">Reviewed</option>
              <option value="APPROVED">Approved &amp; live</option>
              <option value="CHANGES_REQUESTED">Changes requested</option>
              <option value="REJECTED">Rejected</option>
              <option value="ALL">All non-outline lessons</option>
            </select>

            <select
              aria-label="Filter by track"
              value={trackFilter}
              onChange={(e) => {
                setTrackFilter(e.target.value);
                setSelectedIds([]);
              }}
              className="h-9 rounded-lg border border-border-subtle bg-bg-surface px-3 text-text-primary"
            >
              <option value="ALL">All tracks</option>
              {(reviewQuery.data?.tracks ?? []).map((t) => (
                <option key={t.id} value={t.slug}>
                  {t.title}
                </option>
              ))}
            </select>

            <Input
              value={reviewComment}
              onChange={(e) => setReviewComment(e.target.value)}
              placeholder="Optional review note..."
              className="h-9 w-56"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                if (selectedIds.length === lessons.length) {
                  setSelectedIds([]);
                } else {
                  setSelectedIds(lessons.map((l) => l.id));
                }
              }}
            >
              {selectedIds.length > 0 && selectedIds.length === lessons.length
                ? "Clear selection"
                : `Select visible (${lessons.length})`}
            </Button>
            <Button size="sm" disabled={selectedIds.length === 0} onClick={runBulkApprove}>
              <CheckCircle2 className="h-3.5 w-3.5" strokeWidth={1.5} />
              Bulk approve ({selectedIds.length})
            </Button>
          </div>
        </div>

        {lessons.length === 0 ? (
          <div className="rounded-xl border border-border-subtle bg-bg-surface p-8 text-center text-xs text-text-muted">
            No lessons match this filter right now.
          </div>
        ) : (
          <div className="space-y-3">
            {lessons.map((row) => {
              const checked = selectedIds.includes(row.id);
              const canApprove =
                row.checklist.hasSources &&
                row.checklist.allLicencesPermitted &&
                row.checklist.isFullLesson;

              return (
                <div
                  key={row.id}
                  className="rounded-2xl border border-border-subtle bg-bg-surface p-4 text-xs"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Select ${row.title}`}
                        checked={checked}
                        onChange={(e) => {
                          setSelectedIds((prev) =>
                            e.target.checked
                              ? [...prev, row.id]
                              : prev.filter((id) => id !== row.id)
                          );
                        }}
                        className="mt-1 h-4 w-4 rounded border-border-strong accent-accent"
                      />
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-text-primary">
                            {row.title}
                          </span>
                          <Badge>{row.reviewStatus}</Badge>
                          <Badge>{row.lessonType}</Badge>
                          <span className="font-mono text-[11px] text-text-muted">
                            v{row.version}
                          </span>
                        </div>
                        <p className="mt-0.5 text-text-secondary">
                          {row.trackTitle} · {row.moduleTitle}
                        </p>
                        <p className="mt-1 text-text-muted">{row.summary}</p>
                        <div className="mt-2 flex flex-wrap gap-3 text-[11px]">
                          <span className={row.checklist.hasSources ? "text-gain" : "text-loss"}>
                            {row.checklist.hasSources ? "Sources attached" : "Missing sources"}
                          </span>
                          <span
                            className={
                              row.checklist.allLicencesPermitted ? "text-gain" : "text-loss"
                            }
                          >
                            {row.checklist.allLicencesPermitted
                              ? "Licence verified"
                              : "Check licence"}
                          </span>
                          <Link
                            href={`/learn/lessons/${row.slug}?preview=1`}
                            className="inline-flex items-center gap-1 text-accent hover:underline"
                          >
                            Preview rendered lesson
                            <ExternalLink className="h-3 w-3" strokeWidth={1.5} />
                          </Link>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Button size="sm" variant="secondary" onClick={() => openEditor(row)}>
                        Edit &amp; history
                      </Button>
                      <Button
                        size="sm"
                        disabled={!canApprove || row.reviewStatus === "APPROVED"}
                        onClick={() => runReviewAction("APPROVE", row.id)}
                      >
                        <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                        Approve
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => runReviewAction("REQUEST_CHANGES", row.id)}
                      >
                        Request changes
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => runReviewAction("REJECT", row.id)}
                      >
                        <XCircle className="h-3.5 w-3.5" strokeWidth={1.5} />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Active Lesson Editor & Version Revisions */}
      {activeLessonId ? (
        <section className="space-y-4 rounded-2xl border border-accent/40 bg-bg-surface p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-semibold text-text-primary">
              Edit lesson &amp; version history
            </h3>
            <Button size="sm" variant="ghost" onClick={() => setActiveLessonId(null)}>
              Close editor
            </Button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Lesson title</label>
              <Input value={editTitle} onChange={(e) => setEditTitle(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Revision summary</label>
              <Input
                value={editReason}
                onChange={(e) => setEditReason(e.target.value)}
                placeholder="What did you update?"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">Short summary</label>
            <Input value={editSummary} onChange={(e) => setEditSummary(e.target.value)} />
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">Lesson body (Markdown)</label>
            <Textarea
              rows={8}
              value={editMarkdown}
              onChange={(e) => setEditMarkdown(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <Button size="sm" onClick={saveLessonEdit}>
            Save new revision
          </Button>

          {(lessonDetailQuery.data?.lesson.revisions?.length ?? 0) > 0 ? (
            <div className="space-y-2 border-t border-border-subtle pt-4">
              <p className="inline-flex items-center gap-1.5 text-xs font-medium text-text-primary">
                <History className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                Revision history
              </p>
              <div className="divide-y divide-border-subtle rounded-xl border border-border-subtle bg-bg-elevated/40 text-xs">
                {lessonDetailQuery.data?.lesson.revisions.map((rev) => (
                  <div
                    key={rev.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div>
                      <span className="font-mono font-medium text-text-primary">
                        v{rev.versionNumber}
                      </span>{" "}
                      <span className="text-text-secondary">— {rev.changeSummary}</span>
                      {rev.editedBy?.name ? (
                        <span className="text-text-muted"> ({rev.editedBy.name})</span>
                      ) : null}
                    </div>
                    <Button size="sm" variant="ghost" onClick={() => restoreRevision(rev.id)}>
                      <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.5} />
                      Restore
                    </Button>
                  </div>
                ))}
              </div>
            </div>
          ) : null}
        </section>
      ) : null}

      {/* Create New Database Lesson (appears immediately without redeploy) */}
      <section className="space-y-4 rounded-2xl border border-border-subtle bg-bg-surface p-6">
        <div className="flex items-center gap-2">
          <Plus className="h-4 w-4 text-accent" strokeWidth={1.5} />
          <h3 className="text-base font-semibold text-text-primary">Add new database lesson</h3>
        </div>
        <p className="text-xs text-text-secondary">
          Lessons created here save straight into PostgreSQL with full source attribution and
          revision tracking — no code change or redeploy needed.
        </p>

        <form onSubmit={handleCreateLesson} className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Track</label>
              <select
                value={createTrackId || cmsTracksQuery.data?.tracks?.[0]?.id || ""}
                onChange={(e) => {
                  setCreateTrackId(e.target.value);
                  setCreateModuleId("");
                }}
                className="h-9 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-xs text-text-primary"
              >
                {(cmsTracksQuery.data?.tracks ?? []).map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs text-text-secondary">Module</label>
              <select
                value={createModuleId || activeTrackModules[0]?.id || ""}
                onChange={(e) => setCreateModuleId(e.target.value)}
                className="h-9 w-full rounded-lg border border-border-subtle bg-bg-elevated px-3 text-xs text-text-primary"
              >
                {activeTrackModules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs text-text-secondary">URL slug</label>
              <Input
                required
                value={newSlug}
                onChange={(e) => setNewSlug(e.target.value)}
                placeholder="e.g. emergency-cushion-check"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-text-secondary">Lesson title</label>
              <Input
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Plain-English lesson title"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">One-line summary</label>
            <Input
              required
              value={newSummary}
              onChange={(e) => setNewSummary(e.target.value)}
              placeholder="What the learner takes away in one sentence"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs text-text-secondary">Body (Markdown)</label>
            <Textarea
              required
              rows={5}
              value={newBody}
              onChange={(e) => setNewBody(e.target.value)}
              className="font-mono text-xs"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-4">
            <Input
              required
              value={newSourceTitle}
              onChange={(e) => setNewSourceTitle(e.target.value)}
              placeholder="Source title"
            />
            <Input
              required
              value={newSourcePub}
              onChange={(e) => setNewSourcePub(e.target.value)}
              placeholder="Publisher"
            />
            <Input
              required
              value={newSourceUrl}
              onChange={(e) => setNewSourceUrl(e.target.value)}
              placeholder="https://..."
            />
            <Input
              required
              value={newSourceLicence}
              onChange={(e) => setNewSourceLicence(e.target.value)}
              placeholder="CC BY 4.0"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-xs text-text-secondary">
              <input
                type="checkbox"
                checked={approveNow}
                onChange={(e) => setApproveNow(e.target.checked)}
                className="h-4 w-4 rounded border-border-strong accent-accent"
              />
              Publish and mark Approved immediately
            </label>

            <Button type="submit" size="sm" disabled={creating}>
              {creating ? "Creating..." : "Create database lesson"}
            </Button>
          </div>
        </form>
      </section>
    </div>
  );
}
