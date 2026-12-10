"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclaimer } from "@/components/disclaimer";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "We couldn't create your account right now.");
        setLoading(false);
        return;
      }
      router.push("/onboarding");
    } catch {
      setError("Could not connect right now. Check your internet and try again.");
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col justify-between bg-bg-canvas px-4 py-8 sm:px-6">
      <div className="mx-auto w-full max-w-md">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} />
          Back to {BRAND.name}
        </Link>

        <div className="mt-8 rounded-2xl border border-border-subtle bg-bg-surface p-6 shadow-surface sm:p-8">
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">
            Create your free learning account
          </h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Starts with virtual cash only — no card, no bank link, zero real money.
          </p>

          {error ? (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-loss/30 bg-loss-soft px-3.5 py-2.5 text-xs text-loss"
            >
              {error}
            </div>
          ) : null}

          <form onSubmit={onSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="signup-name"
                className="block text-xs font-medium text-text-secondary"
              >
                Your name
              </label>
              <Input
                id="signup-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Aarav Mehta"
                className="mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="signup-email"
                className="block text-xs font-medium text-text-secondary"
              >
                Email address
              </label>
              <Input
                id="signup-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5"
              />
            </div>

            <div>
              <label
                htmlFor="signup-password"
                className="block text-xs font-medium text-text-secondary"
              >
                Password (at least 8 characters)
              </label>
              <Input
                id="signup-password"
                type="password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="mt-1.5"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Setting up your account..." : "Create account"}
            </Button>
          </form>

          <p className="mt-5 text-center text-xs text-text-secondary">
            Already have an account?{" "}
            <Link href="/auth/login" className="font-medium text-accent hover:underline">
              Sign in
            </Link>
          </p>
        </div>

        <div className="mt-5 flex justify-center">
          <Disclaimer />
        </div>
      </div>
    </div>
  );
}
