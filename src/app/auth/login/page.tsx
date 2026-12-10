"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { BRAND } from "@/lib/brand";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Disclaimer } from "@/components/disclaimer";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setGoogleEnabled(Boolean(d.googleAuthEnabled)))
      .catch(() => undefined);
  }, []);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Those sign-in details didn't match.");
        setLoading(false);
        return;
      }
      if (!data.user.onboardingCompleted) {
        router.push("/onboarding");
      } else {
        router.push("/dashboard");
      }
    } catch {
      setError("Could not sign in right now. Check your connection and try again.");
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
          <h1 className="text-xl font-semibold tracking-tight text-text-primary">Welcome back</h1>
          <p className="mt-1.5 text-sm text-text-secondary">
            Pick up your courses and virtual portfolio right where you left off.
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
                htmlFor="login-email"
                className="block text-xs font-medium text-text-secondary"
              >
                Email address
              </label>
              <Input
                id="login-email"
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
                htmlFor="login-password"
                className="block text-xs font-medium text-text-secondary"
              >
                Password
              </label>
              <Input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="mt-1.5"
              />
            </div>

            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? "Signing in..." : "Sign in"}
            </Button>
          </form>

          {googleEnabled ? (
            <div className="mt-4">
              <a href="/api/auth/google">
                <Button type="button" variant="secondary" className="w-full">
                  Continue with Google
                </Button>
              </a>
            </div>
          ) : null}

          <p className="mt-5 text-center text-xs text-text-secondary">
            New to {BRAND.name}?{" "}
            <Link href="/auth/signup" className="font-medium text-accent hover:underline">
              Create a free account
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
