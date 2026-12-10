"use client";

import React from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Award, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

interface CertsData {
  certificates: Array<{
    id: string;
    certificateCode: string;
    recipientName: string;
    courseTitle: string;
    courseSlug: string;
    issuedAt: string;
  }>;
  badges: Array<{
    id: string;
    slug: string;
    title: string;
    description: string;
    earnedAt: string;
  }>;
}

export default function CertificatesPage() {
  const { data, isLoading, isError, refetch } = useQuery<CertsData>({
    queryKey: ["certificates"],
    queryFn: async () => {
      const r = await fetch("/api/certificates");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  if (isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-44 w-full" />
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="mx-auto max-w-4xl rounded-xl border border-border-subtle bg-bg-surface p-8 text-center">
        <p className="text-sm text-text-secondary">
          We couldn&apos;t load your certificates right now.
        </p>
        <Button size="sm" className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8">
      <Link
        href="/learn"
        className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
        Back to Learn
      </Link>

      <div className="border-b border-border-subtle pb-5">
        <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
          Certificates &amp; Badges
        </h1>
        <p className="mt-1 text-sm text-text-secondary">
          Pass any course final quiz with 70% or higher to download a completion certificate.
        </p>
      </div>

      {/* Certificates */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-text-primary">Completion certificates</h2>
        {data.certificates.length === 0 ? (
          <div className="rounded-2xl border border-border-subtle bg-bg-surface p-8 text-center">
            <p className="text-sm text-text-secondary">
              No certificates earned yet. Finish a course and score 70%+ on its final quiz to unlock
              your PDF certificate.
            </p>
            <Link href="/learn">
              <Button size="sm" className="mt-4">
                Browse courses
              </Button>
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border-subtle rounded-2xl border border-border-subtle bg-bg-surface">
            {data.certificates.map((cert) => (
              <div key={cert.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <div className="flex items-center gap-2">
                    <Award className="h-4 w-4 text-accent" strokeWidth={1.5} />
                    <h3 className="text-sm font-semibold text-text-primary">{cert.courseTitle}</h3>
                  </div>
                  <p className="mt-1 text-xs text-text-muted">
                    Awarded to {cert.recipientName} · Verification ID{" "}
                    <span className="font-mono">{cert.certificateCode}</span> ·{" "}
                    {new Date(cert.issuedAt).toLocaleDateString()}
                  </p>
                </div>
                <a href={`/api/certificates/${cert.id}/pdf`}>
                  <Button size="sm" variant="secondary">
                    <Download className="h-3.5 w-3.5" strokeWidth={1.5} />
                    Download PDF
                  </Button>
                </a>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Badges */}
      <section className="space-y-4">
        <h2 className="text-base font-semibold text-text-primary">Milestones earned</h2>
        {data.badges.length === 0 ? (
          <p className="text-xs text-text-muted">
            Complete lessons, pass a quiz, or place your first simulated trade to earn badges.
          </p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {data.badges.map((b) => (
              <div key={b.id} className="rounded-xl border border-border-subtle bg-bg-surface p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-medium text-text-primary">{b.title}</h3>
                  <Badge tone="accent">Earned</Badge>
                </div>
                <p className="mt-1 text-xs text-text-secondary">{b.description}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
