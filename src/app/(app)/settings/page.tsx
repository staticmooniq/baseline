"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Compass, Download, RotateCcw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Skeleton } from "@/components/ui/skeleton";
import { useUiStore } from "@/stores/ui-store";

export default function SettingsPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const smoothMotion = useUiStore((s) => s.smoothMotion);
  const setSmoothMotion = useUiStore((s) => s.setSmoothMotion);
  const setTourOpen = useUiStore((s) => s.setTourOpen);

  const [resetOpen, setResetOpen] = useState(false);
  const [confirmPhrase, setConfirmPhrase] = useState("");
  const [resetCurrency, setResetCurrency] = useState<"INR" | "USD">("INR");
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const meQuery = useQuery({
    queryKey: ["me"],
    queryFn: async () => {
      const r = await fetch("/api/auth/me");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const afterHours = Boolean(meQuery.data?.user?.profile?.afterHoursPractice);

  async function toggleAfterHours() {
    await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ afterHoursPractice: !afterHours }),
    });
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  async function handleStartOver() {
    setResetMessage(null);
    const res = await fetch("/api/settings/reset", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ confirmPhrase, currency: resetCurrency }),
    });
    const data = await res.json();
    if (!res.ok) {
      setResetMessage(data.error ?? "Could not reset right now.");
      return;
    }
    setResetOpen(false);
    setConfirmPhrase("");
    queryClient.invalidateQueries();
  }

  async function handleDeleteAccount() {
    const res = await fetch("/api/settings/account", { method: "DELETE" });
    if (res.ok) {
      queryClient.clear();
      router.push("/");
    }
  }

  if (meQuery.isLoading) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <Skeleton className="h-16 w-64" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (meQuery.isError) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center text-xs">
        <p className="text-text-secondary">Couldn&apos;t load your settings right now.</p>
        <Button size="sm" className="mt-3" onClick={() => meQuery.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div className="border-b border-border-subtle pb-6">
        <h1 className="mt-2 text-3xl font-medium tracking-[-0.04em] text-text-primary">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-text-secondary">
          Adjust appearance, practice hours, and manage your data.
        </p>
      </div>

      {/* Appearance & Tour */}
      <section className="liquid-glass space-y-4 rounded-2xl p-6 shadow-surface">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">Appearance</h2>
            <p className="text-xs text-text-secondary">Switch between dark and light themes.</p>
          </div>
          <div className="flex rounded-lg border border-border-subtle bg-bg-elevated p-1 text-xs">
            {(["dark", "light"] as const).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setTheme(m)}
                className={`rounded-md px-3 py-1 capitalize transition-colors ${
                  theme === m
                    ? "bg-bg-surface text-text-primary shadow-surface"
                    : "text-text-secondary"
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">Smooth motion</h2>
            <p className="text-xs text-text-secondary">
              Buttery smooth scrolling and subtle glass effects. Turn off for standard scrolling on
              older devices.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={smoothMotion}
            aria-label="Toggle smooth motion"
            onClick={() => setSmoothMotion(!smoothMotion)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full p-0.5 transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400/60 ${
              smoothMotion
                ? "bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.35)]"
                : "border border-border-strong bg-bg-elevated"
            }`}
          >
            <span
              className={`pointer-events-none inline-block h-6 w-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${
                smoothMotion ? "translate-x-5" : "translate-x-0"
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">After-hours practice mode</h2>
            <p className="text-xs text-text-secondary">
              By default, orders placed when exchanges close wait until open. Turn this on to
              practise fills anytime.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={toggleAfterHours}>
            {afterHours ? "Turn off" : "Turn on"}
          </Button>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">Guided tour</h2>
            <p className="text-xs text-text-secondary">Replay the quick 3-step introduction.</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setTourOpen(true)}>
            <Compass className="h-4 w-4" strokeWidth={1.5} />
            Replay tour
          </Button>
        </div>
      </section>

      {/* Start Over & Privacy (DPDP/GDPR) */}
      <section className="liquid-glass space-y-4 rounded-2xl p-6 shadow-surface">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">Download my data</h2>
            <p className="text-xs text-text-secondary">
              Save a full copy of your learning progress and virtual orders.
            </p>
          </div>
          <a href="/api/settings/export">
            <Button variant="secondary" size="sm">
              <Download className="h-4 w-4" strokeWidth={1.5} />
              Export JSON
            </Button>
          </a>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <h2 className="text-sm font-medium text-text-primary">Start over</h2>
            <p className="text-xs text-text-secondary">
              Clear your holdings and reset virtual cash back to a clean balance.
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setResetOpen(true)}>
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} />
            Start over
          </Button>
        </div>

        <div className="flex items-center justify-between gap-4 border-t border-border-subtle pt-4">
          <div>
            <h2 className="text-sm font-medium text-loss">Delete account</h2>
            <p className="text-xs text-text-secondary">
              Permanently remove your account and practice history.
            </p>
          </div>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            Delete account
          </Button>
        </div>
      </section>

      <section className="liquid-glass space-y-3 rounded-2xl p-6 shadow-surface">
        <h2 className="text-sm font-medium text-text-primary">About, sources &amp; transparency</h2>
        <p className="text-xs text-text-secondary">
          Read the story behind idkStock, open source licences, and the public corrections log.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/about">
            <Button variant="secondary" size="sm">
              About idkStock
            </Button>
          </Link>
          <Link href="/credits">
            <Button variant="secondary" size="sm">
              Sources &amp; credits
            </Button>
          </Link>
          <Link href="/corrections">
            <Button variant="secondary" size="sm">
              Corrections log
            </Button>
          </Link>
        </div>
      </section>

      {/* Confirm Start Over Modal */}
      <Modal
        open={resetOpen}
        onOpenChange={setResetOpen}
        title="Start over with fresh virtual cash?"
        description="This clears your virtual holdings and orders. Your course lessons stay saved."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            {(["INR", "USD"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setResetCurrency(c)}
                className={`rounded-lg border p-3 text-left text-xs ${
                  resetCurrency === c
                    ? "border-accent bg-accent-soft text-text-primary font-medium"
                    : "border-border-subtle text-text-secondary"
                }`}
              >
                {c === "INR" ? "₹10,00,000 (INR)" : "$100,000 (USD)"}
              </button>
            ))}
          </div>
          <div>
            <label className="block text-xs text-text-secondary">
              Type <strong>START OVER</strong> to confirm
            </label>
            <Input
              value={confirmPhrase}
              onChange={(e) => setConfirmPhrase(e.target.value)}
              placeholder="START OVER"
              className="mt-1.5"
            />
          </div>
          {resetMessage ? <p className="text-xs text-loss">{resetMessage}</p> : null}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" size="sm" onClick={() => setResetOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" onClick={handleStartOver}>
              Confirm reset
            </Button>
          </div>
        </div>
      </Modal>

      {/* Confirm Account Delete Modal */}
      <Modal
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title="Delete your account?"
        description="This action cannot be undone and removes all courses, orders, and profile info."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" size="sm" onClick={() => setDeleteOpen(false)}>
            Keep my account
          </Button>
          <Button variant="danger" size="sm" onClick={handleDeleteAccount}>
            Yes, delete everything
          </Button>
        </div>
      </Modal>
    </div>
  );
}
