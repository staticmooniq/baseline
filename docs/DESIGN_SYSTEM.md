# Design System — Baseline

> Single source of truth for design tokens: [`src/styles/tokens.css`](../src/styles/tokens.css)  
> Minimal, quiet, human-designed: dark-mode default with equal light-mode parity, single Cobalt accent, tabular figures, purposeful blur, and 60fps spring motion.

---

## 1. Color Tokens

| Token | Dark Mode (Default) | Light Mode | Usage |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#0b0c0e` | `#f8f9fb` | Primary viewport backdrop (near-black / warm alabaster) |
| `--bg-surface` | `#121418` | `#ffffff` | Cards, panels, tables |
| `--bg-elevated` | `#181b20` | `#f2f4f7` | Hover rows, inset containers, segmented controls |
| `--bg-subtle` | `#1f2329` | `#e9ecf2` | Progress tracks, secondary pill backgrounds |
| `--text-primary` | `#f4f5f7` | `#111318` | Primary headings and values (WCAG AA compliant) |
| `--text-secondary` | `#a1a7b3` | `#4e5664` | Body copy and readable subtitles |
| `--text-muted` | `#707784` | `#6c7585` | Quiet captions, timestamps, formal term secondary labels |
| `--border-subtle` | `rgba(255,255,255,0.08)` | `rgba(17,19,24,0.08)` | Hairline dividers |
| `--border-strong` | `rgba(255,255,255,0.16)` | `rgba(17,19,24,0.16)` | Focus states, active pills, floating modal outlines |
| `--accent-primary` | `#3b82f6` | `#2563eb` | **Single primary accent** — primary CTAs, active progress, focus rings |
| `--gain-text` | `#34d399` | `#059669` | Gains **only** — always paired with `+` and `ArrowUpRight` |
| `--loss-text` | `#f87171` | `#dc2626` | Losses **only** — always paired with `-` and `ArrowDownRight` |

---

## 2. Typography & Numerals

- **Primary Sans**: `Plus Jakarta Sans` (`--font-sans`), generous line heights (`1.6–1.75` for lesson reading columns capped at `~65ch`), sentence-case headings.
- **Monospace / Codes**: `JetBrains Mono` (`--font-mono`) for tickers/exchanges and secondary technical badges.
- **Tabular Figures**: `.tabular-nums` applied to every price, currency amount, percentage, quantity, and countdown so numbers never jitter when ticking live.

---

## 3. Elevation, Blur & Motion

- **Purposeful Frosted Glass**: `.glass-surface` (`14px` blur) and `.glass-modal` (`20px` blur) are reserved strictly for sticky top navigation, modals, floating Study Guide drawer, sliding Order Ticket, and `"What does this mean?"` tooltips. Under `@media (prefers-reduced-motion: reduce)` or browsers without `backdrop-filter`, they degrade cleanly to solid `--bg-surface`.
- **60fps Motion**:
  - Transitions use `--motion-fast: 180ms`, `--motion-base: 280ms`, `--motion-slow: 460ms` with spring easing `--ease-spring: cubic-bezier(0.22, 1, 0.36, 1)`.
  - Animated properties are restricted to `transform`, `opacity`, and SVG `pathLength` (never layout-thrashing properties).
  - Loading states use `.skeleton-shimmer` instead of spinners.

---

## 4. Iconography & Anti-Slop Discipline

- **Single Icon Library**: `lucide-react` at consistent `1.5` stroke weight across all screens. Zero emojis anywhere in UI or copy.
- **Layout Variety**: Editorial split grids and divided lists on the landing page, calm ~65ch article column on lessons, and focused 3-pane execution clarity on Trade.

---

## 5. Verified Screenshots

*(Captured during Phase 1 browser verification across dark mode, light mode, desktop 1440px, tablet 768px, and mobile 375px.)*

- Landing Hero (Dark): `docs/screenshots/phase1-landing-dark.png`
- Landing Hero (Light): `docs/screenshots/phase1-landing-light.png`
- Dashboard Overview: `docs/screenshots/phase1-dashboard.png`
- Lesson & Interactive Widget: `docs/screenshots/phase1-lesson.png`
- Study Guide Tutor Drawer: `docs/screenshots/phase1-tutor.png`
- Paper Trading & Candlestick Chart: `docs/screenshots/phase1-trade.png`
- Paper Trading with Indicators: `docs/screenshots/phase2-trade-indicators.png`
- Portfolio Allocation Ring: `docs/screenshots/phase1-portfolio.png`
- Portfolio Health & Benchmark: `docs/screenshots/phase2-portfolio-health.png`
- Portfolio Studio Builder: `docs/screenshots/phase2-studio-builder.png`
- Blueprint vs Actual Comparison: `docs/screenshots/phase2-studio-compare.png`
- Payment Stub Frosted Modal: `docs/screenshots/phase2-payment-stub.png`
- Trade Journal: `docs/screenshots/phase2-journal.png`
- Mobile Responsive (375px): `docs/screenshots/phase1-mobile.png`
- Admin Operations & Request Inbox: `docs/screenshots/phase3-admin.png`
- Challenges & Historical Scenarios: `docs/screenshots/phase3-challenges.png`
- Community & Risk-Adjusted Leaderboard (Dark): `docs/screenshots/phase3-community.png`
- Community & Risk-Adjusted Leaderboard (Light): `docs/screenshots/phase3-community-light.png`
- Paper Trading Unlock Gates: `docs/screenshots/phase3-trade-locks.png`
- Scroll-Driven Core Loop Timeline: `docs/screenshots/phase4-landing-scroll-loop.png`
- Scroll-Scrubbed 20-Year Compounding Visual (Dark): `docs/screenshots/phase4-landing-compounding.png`
- Scroll-Scrubbed 20-Year Compounding Visual (Light): `docs/screenshots/phase4-landing-compounding-light.png`
- Sticky Lesson Scroll Reading Meter: `docs/screenshots/phase4-lesson-scroll-meter.png`
- Full E2E Video Walkthrough: `docs/recordings/baseline-walkthrough.webm`
