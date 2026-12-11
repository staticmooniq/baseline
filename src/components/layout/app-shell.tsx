"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CandlestickChart,
  Compass,
  Flame,
  Layers,
  LayoutDashboard,
  LogOut,
  MessageCircleQuestion,
  Moon,
  NotebookPen,
  PieChart,
  Settings,
  ShieldCheck,
  Sun,
  Trophy,
  Users,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { BRAND } from "@/lib/brand";
import { cn } from "@/lib/utils";
import { useUiStore } from "@/stores/ui-store";
import { Button } from "@/components/ui/button";
import { AccentSwitcher } from "@/components/ui/accent-switcher";
import { Modal } from "@/components/ui/modal";
import { ScrollProgressBar } from "@/components/motion/primitives";
import { TutorDrawer } from "@/components/tutor/tutor-drawer";

interface MeResponse {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
    unreadNotificationsCount?: number;
    defaultPortfolioId: string | null;
    profile: {
      xp: number;
      currentStreak: number;
      preferredCurrency: "INR" | "USD";
      onboardingCompleted: boolean;
      tourCompleted: boolean;
      afterHoursPractice: boolean;
    } | null;
  };
}

const NAV_ITEMS = [
  { href: "/dashboard", label: "Home", icon: LayoutDashboard },
  { href: "/learn", label: "Learn", icon: BookOpen },
  { href: "/trade", label: "Trade", icon: CandlestickChart },
  { href: "/portfolio", label: "Portfolio", icon: PieChart },
  { href: "/studio", label: "Studio", icon: Layers },
];

const EXTRA_NAV = [
  { href: "/challenges", label: "Challenges", icon: Trophy },
  { href: "/community", label: "Community", icon: Users },
  { href: "/journal", label: "Journal", icon: NotebookPen },
];

const TOUR_STEPS = [
  {
    title: "1. Learn without intimidation",
    body: "Start in Learn with plain-English lessons and real-life examples. Hover or tap 'What does this mean?' whenever you spot a new finance word.",
  },
  {
    title: "2. Practise with virtual money",
    body: "Open Trade to search Indian (NSE) companies, Nifty ETFs, gold, and gilt funds, read their simple summary, and place virtual orders with zero real-money risk.",
  },
  {
    title: "3. Watch your portfolio adapt",
    body: "Visit Portfolio anytime to see how your virtual cash and holdings are spread out — plus ask the Study Guide in the top bar whenever you're stuck.",
  },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const queryClient = useQueryClient();

  const theme = useUiStore((s) => s.theme);
  const setTheme = useUiStore((s) => s.setTheme);
  const setTutorOpen = useUiStore((s) => s.setTutorOpen);
  const tourOpen = useUiStore((s) => s.tourOpen);
  const setTourOpen = useUiStore((s) => s.setTourOpen);
  const [tourIndex, setTourIndex] = React.useState(0);
  const [notifOpen, setNotifOpen] = React.useState(false);

  const notifsQuery = useQuery<{
    notifications: Array<{
      id: string;
      title: string;
      body: string;
      isRead: boolean;
      createdAt: string;
    }>;
  }>({
    queryKey: ["notifications"],
    enabled: notifOpen,
    queryFn: async () => {
      const r = await fetch("/api/notifications");
      if (!r.ok) throw new Error("Failed");
      return r.json();
    },
  });

  const { data } = useQuery<MeResponse>({
    queryKey: ["me"],
    queryFn: async () => {
      const res = await fetch("/api/auth/me");
      if (!res.ok) throw new Error("UNAUTH");
      return res.json();
    },
    retry: false,
  });

  React.useEffect(() => {
    if (
      data?.user.profile &&
      !data.user.profile.tourCompleted &&
      data.user.profile.onboardingCompleted
    ) {
      const seenKey = `idkstock_tour_prompted_${data.user.id}`;
      if (!window.sessionStorage.getItem(seenKey)) {
        window.sessionStorage.setItem(seenKey, "1");
        setTourOpen(true);
      }
    }
  }, [data, setTourOpen]);

  async function finishTour() {
    setTourOpen(false);
    setTourIndex(0);
    await fetch("/api/profile/tour", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tourCompleted: true }),
    }).catch(() => undefined);
    queryClient.invalidateQueries({ queryKey: ["me"] });
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    queryClient.clear();
    router.push("/");
  }

  const profile = data?.user.profile;

  return (
    <div className="min-h-screen bg-bg-canvas text-text-primary">
      <ScrollProgressBar ariaLabel="Page scroll progress" />
      <header className="glass-surface sticky top-0 z-30 border-b border-border-subtle">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/dashboard"
              className="flex shrink-0 items-center gap-2 text-base font-semibold tracking-tight text-text-primary"
            >
              <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent" />
              <span>{BRAND.name}</span>
            </Link>

            <nav aria-label="Main navigation" className="hidden items-center gap-0.5 lg:flex">
              {[...NAV_ITEMS, ...EXTRA_NAV].map((item) => {
                const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                const Icon = item.icon;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={cn(
                      "inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-medium transition-colors xl:text-[13px]",
                      active
                        ? "bg-bg-elevated text-text-primary"
                        : "text-text-secondary hover:bg-bg-subtle hover:text-text-primary"
                    )}
                  >
                    <Icon className="hidden h-3.5 w-3.5 xl:block" strokeWidth={1.5} />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            {profile ? (
              <Link
                href="/profile"
                className="hidden shrink-0 items-center gap-2.5 whitespace-nowrap rounded-full border border-border-subtle bg-bg-surface px-2.5 py-1 text-xs transition-colors hover:border-border-strong 2xl:flex"
              >
                <span className="inline-flex items-center gap-1 tabular-nums text-text-secondary">
                  <Flame className="h-3.5 w-3.5 text-accent" strokeWidth={1.5} />
                  {profile.currentStreak}d
                </span>
                <span className="h-3 w-px bg-border-subtle" />
                <span className="tabular-nums font-medium text-text-primary">{profile.xp} XP</span>
              </Link>
            ) : null}

            {data?.user.role === "ADMIN" ? (
              <Link
                href="/admin"
                aria-label="Admin panel"
                className={cn(
                  "inline-flex h-8 w-8 shrink-0 items-center justify-center gap-1.5 rounded-md border border-border-subtle bg-bg-surface text-xs font-medium text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary sm:h-9 sm:w-auto sm:px-2.5",
                  pathname.startsWith("/admin") && "border-accent text-accent"
                )}
              >
                <ShieldCheck className="h-4 w-4" strokeWidth={1.5} />
                <span className="hidden xl:inline">Admin</span>
              </Link>
            ) : null}

            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="Notifications"
              title="Notifications"
              className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary sm:h-9 sm:w-9"
            >
              <Bell className="h-4 w-4" strokeWidth={1.5} />
              {(data?.user.unreadNotificationsCount ?? 0) > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-accent" />
              ) : null}
            </button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => setTutorOpen(true)}
              aria-label="Open study guide"
              className="h-8 px-2 sm:h-9 sm:px-3"
            >
              <MessageCircleQuestion className="h-4 w-4 text-accent" strokeWidth={1.5} />
              <span className="hidden whitespace-nowrap sm:inline">Study Guide</span>
            </Button>

            <button
              type="button"
              onClick={() => {
                setTourIndex(0);
                setTourOpen(true);
              }}
              aria-label="Replay guided tour"
              title="Guided tour"
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary sm:inline-flex"
            >
              <Compass className="h-4 w-4" strokeWidth={1.5} />
            </button>

            <AccentSwitcher className="hidden 2xl:inline-flex" />

            <button
              type="button"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary sm:h-9 sm:w-9"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" strokeWidth={1.5} />
              ) : (
                <Moon className="h-4 w-4" strokeWidth={1.5} />
              )}
            </button>

            <Link
              href="/settings"
              aria-label="Settings"
              title="Settings"
              className={cn(
                "inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary sm:h-9 sm:w-9",
                pathname === "/settings" && "border-border-strong text-text-primary"
              )}
            >
              <Settings className="h-4 w-4" strokeWidth={1.5} />
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              aria-label="Sign out"
              title="Sign out"
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-bg-surface text-text-secondary transition-colors hover:bg-bg-subtle hover:text-text-primary sm:h-9 sm:w-9"
            >
              <LogOut className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </div>
        </div>

        {/* Tablet & mobile quick links for secondary areas */}
        <div className="flex items-center gap-1.5 overflow-x-auto border-t border-border-subtle/70 px-4 py-1.5 text-xs lg:hidden">
          {EXTRA_NAV.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "inline-flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1 transition-colors",
                  active
                    ? "bg-accent-soft font-medium text-accent"
                    : "text-text-secondary hover:bg-bg-subtle"
                )}
              >
                <Icon className="h-3.5 w-3.5" strokeWidth={1.5} />
                <span>{item.label}</span>
              </Link>
            );
          })}
          {profile ? (
            <Link
              href="/profile"
              className={cn(
                "ml-auto inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-border-subtle bg-bg-surface px-2.5 py-0.5 text-[11px]",
                pathname === "/profile" && "border-accent text-accent"
              )}
            >
              <span>{profile.currentStreak}d</span>
              <span className="font-medium text-text-primary tabular-nums">{profile.xp} XP</span>
            </Link>
          ) : null}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 pb-8 pt-6 sm:px-6">{children}</main>

      <footer className="mx-auto max-w-7xl border-t border-border-subtle/70 px-4 pb-24 pt-5 text-xs text-text-muted sm:px-6 lg:pb-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span>{BRAND.name} · Made by Vismay</span>
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/about" className="hover:text-text-primary">
              About
            </Link>
            <Link href="/credits" className="hover:text-text-primary">
              Credits
            </Link>
            <Link href="/corrections" className="hover:text-text-primary">
              Corrections
            </Link>
          </div>
        </div>
      </footer>

      {/* Mobile & tablet bottom navigation bar (< 1024px) */}
      <nav
        aria-label="Mobile navigation"
        className="glass-surface fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-border-subtle py-2 lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 px-2 py-1 text-[11px]",
                active ? "text-accent font-medium" : "text-text-secondary"
              )}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <TutorDrawer />

      {/* Skippable & Replayable Guided Tour Modal */}
      <Modal
        open={tourOpen}
        onOpenChange={(v) => {
          if (!v) finishTour();
        }}
        title={TOUR_STEPS[tourIndex]?.title ?? "Quick tour"}
        description={`Step ${tourIndex + 1} of ${TOUR_STEPS.length}`}
      >
        <p className="text-sm leading-relaxed text-text-secondary">{TOUR_STEPS[tourIndex]?.body}</p>
        <div className="mt-6 flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={finishTour}>
            Skip tour
          </Button>
          <div className="flex items-center gap-2">
            {tourIndex < TOUR_STEPS.length - 1 ? (
              <Button size="sm" onClick={() => setTourIndex((i) => i + 1)}>
                Next
              </Button>
            ) : (
              <Button size="sm" onClick={finishTour}>
                Got it, let&apos;s begin
              </Button>
            )}
          </div>
        </div>
      </Modal>

      {/* In-app Notifications Modal */}
      <Modal
        open={notifOpen}
        onOpenChange={setNotifOpen}
        title="Notifications"
        description="Updates on your portfolio requests, milestones, and challenges."
      >
        <div className="space-y-3">
          {(notifsQuery.data?.notifications ?? []).length === 0 ? (
            <p className="py-4 text-center text-xs text-text-muted">
              You&apos;re all caught up — no new updates right now.
            </p>
          ) : (
            <div className="max-h-72 space-y-2 overflow-y-auto">
              {(notifsQuery.data?.notifications ?? []).map((n) => (
                <div
                  key={n.id}
                  className="rounded-xl border border-border-subtle bg-bg-elevated/40 p-3 text-xs"
                >
                  <p className="font-semibold text-text-primary">{n.title}</p>
                  <p className="mt-1 text-text-secondary">{n.body}</p>
                </div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button
              size="sm"
              variant="secondary"
              onClick={async () => {
                await fetch("/api/notifications", { method: "PATCH" });
                queryClient.invalidateQueries({ queryKey: ["me"] });
                queryClient.invalidateQueries({ queryKey: ["notifications"] });
              }}
            >
              Mark all read
            </Button>
            <Button size="sm" onClick={() => setNotifOpen(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
