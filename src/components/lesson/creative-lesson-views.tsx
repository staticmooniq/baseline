"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle2, ShieldAlert, Sparkles, UserCheck } from "lucide-react";
import { cn } from "@/lib/utils";

interface ChoiceOption {
  label: string;
  outcome: string;
  tone?: "gain" | "loss";
}

interface MythCard {
  myth: string;
  fact: string;
}

export function CreativeLessonPanel({
  lessonType,
  structuredJson,
}: {
  lessonType?: string | null;
  structuredJson?: Record<string, unknown> | null;
}) {
  if (!lessonType || !structuredJson) return null;

  if (
    (lessonType === "STORY" || lessonType === "SCENARIO") &&
    Array.isArray(structuredJson.choices)
  ) {
    return (
      <StoryScenarioWidget
        character={structuredJson.character ? String(structuredJson.character) : undefined}
        heading={
          structuredJson.scenarioTitle
            ? String(structuredJson.scenarioTitle)
            : structuredJson.setup
              ? String(structuredJson.setup)
              : "Choose what happens next"
        }
        setup={
          structuredJson.character && structuredJson.setup
            ? String(structuredJson.setup)
            : undefined
        }
        choices={structuredJson.choices as ChoiceOption[]}
      />
    );
  }

  if (lessonType === "SPOT_THE_SCAM" && Array.isArray(structuredJson.redFlags)) {
    return (
      <SpotTheScamWidget
        sender={String(structuredJson.messageSender ?? "Unknown sender")}
        message={String(structuredJson.messageText ?? "")}
        redFlags={(structuredJson.redFlags as unknown[]).map(String)}
      />
    );
  }

  if (lessonType === "MYTH_VS_FACT" && Array.isArray(structuredJson.cards)) {
    return <MythVsFactCards cards={structuredJson.cards as MythCard[]} />;
  }

  return null;
}

function StoryScenarioWidget({
  character,
  heading,
  setup,
  choices,
}: {
  character?: string;
  heading: string;
  setup?: string;
  choices: ChoiceOption[];
}) {
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div className="space-y-4 rounded-xl border border-accent/25 bg-bg-surface p-5 shadow-surface">
      <div className="flex items-center gap-2 text-xs font-medium text-accent">
        <UserCheck className="h-4 w-4" strokeWidth={1.5} />
        <span>{character ? `Interactive story · ${character}` : "What would you do?"}</span>
      </div>
      <p className="text-sm font-medium text-text-primary">{heading}</p>
      {setup ? <p className="text-xs leading-relaxed text-text-secondary">{setup}</p> : null}

      <div className="grid gap-2.5">
        {choices.map((c, idx) => {
          const picked = selected === idx;
          return (
            <button
              key={c.label}
              type="button"
              onClick={() => setSelected(idx)}
              className={cn(
                "rounded-lg border p-3.5 text-left text-xs transition-colors",
                picked
                  ? c.tone === "loss"
                    ? "border-loss/50 bg-loss-soft text-text-primary"
                    : "border-gain/50 bg-gain-soft text-text-primary"
                  : "border-border-subtle bg-bg-elevated/40 text-text-secondary hover:border-border-strong hover:text-text-primary"
              )}
            >
              <span className="font-medium text-text-primary">{c.label}</span>
              {picked ? (
                <p className="mt-2 border-t border-border-subtle pt-2 leading-relaxed text-text-secondary">
                  {c.outcome}
                </p>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SpotTheScamWidget({
  sender,
  message,
  redFlags,
}: {
  sender: string;
  message: string;
  redFlags: string[];
}) {
  const [revealed, setRevealed] = useState<boolean>(false);

  return (
    <div className="space-y-4 rounded-xl border border-warning/35 bg-bg-surface p-5 shadow-surface">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-warning">
          <ShieldAlert className="h-4 w-4" strokeWidth={1.5} />
          Spot the Scam — Illustrative fake message
        </span>
        <button
          type="button"
          onClick={() => setRevealed((v) => !v)}
          className="rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1 text-xs font-medium text-text-primary transition hover:border-border-strong"
        >
          {revealed ? "Hide red flags" : `Reveal ${redFlags.length} warning signs`}
        </button>
      </div>

      <div className="rounded-lg border border-border-subtle bg-bg-canvas p-4 text-xs">
        <p className="font-mono text-[11px] text-text-muted">From: {sender}</p>
        <p className="mt-2 leading-relaxed text-text-primary">&ldquo;{message}&rdquo;</p>
      </div>

      {revealed ? (
        <ul className="space-y-2 border-t border-border-subtle pt-3">
          {redFlags.map((flag) => (
            <li key={flag} className="flex items-start gap-2 text-xs text-text-secondary">
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning"
                strokeWidth={1.5}
              />
              <span>{flag}</span>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function MythVsFactCards({ cards }: { cards: MythCard[] }) {
  const [flipped, setFlipped] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-3 rounded-xl border border-border-subtle bg-bg-surface p-5">
      <div className="flex items-center gap-2 text-xs font-medium text-accent">
        <Sparkles className="h-4 w-4" strokeWidth={1.5} />
        <span>Myth vs Fact — Tap each card to check the reality</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {cards.map((card, i) => {
          const open = Boolean(flipped[i]);
          return (
            <button
              key={card.myth}
              type="button"
              onClick={() => setFlipped((prev) => ({ ...prev, [i]: !prev[i] }))}
              className={cn(
                "rounded-xl border p-4 text-left text-xs transition-colors",
                open
                  ? "border-accent/40 bg-accent-soft/35"
                  : "border-border-subtle bg-bg-elevated/40 hover:border-border-strong"
              )}
            >
              <span className="font-mono text-[10px] uppercase tracking-wider text-text-muted">
                {open ? "Fact" : "Common myth (tap)"}
              </span>
              <p className="mt-1.5 font-medium leading-relaxed text-text-primary">
                {open ? card.fact : card.myth}
              </p>
              {open ? (
                <span className="mt-2 inline-flex items-center gap-1 text-[11px] text-gain">
                  <CheckCircle2 className="h-3 w-3" strokeWidth={1.5} /> Verified truth
                </span>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
