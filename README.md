# idkStock — India-First FinTech Learning & Paper-Trading Platform

> **Educational simulation only. Not investment advice.**
> Runs completely at **\$0/month** with **zero required third-party API keys**.

idkStock helps complete beginners in India learn money, NSE/BSE markets, and portfolio thinking in plain English, practise placing simulated rupee orders with virtual cash, and review how their portfolio behaves—all inside one calm workspace.

---

## Local Setup (Quick Start)

Prerequisites: **Node.js 20+ LTS**, **Docker** (or native **PostgreSQL 16**).

1. **Install dependencies**
   ```bash
   npm install
   ```
2. **Configure environment** (works immediately with zero third-party keys)
   ```bash
   cp .env.example .env
   ```
3. **Start PostgreSQL** (one command with Docker Compose)
   ```bash
   npm run db:up
   ```
   *(If hardware virtualization / Docker is unavailable on your machine, point `DATABASE_URL` and `DIRECT_URL` in `.env` at any local PostgreSQL 16 database named `idkstock`.)*
4. **Push schema & seed beginner curriculum, tickers, glossary, content library, and demo users**
   ```bash
   npx prisma db push && npm run db:seed && npm run content:import
   ```
5. **Start the development server**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

### Local Demo Accounts (Seeded)
- **Learner**: `learner@idkstock.demo` / `LearnSafe123!`
- **Admin**: `admin@idkstock.demo` / `AdminIdkStock123!`
*(Rotate or remove seeded credentials before deploying publicly.)*

---

## Architecture Summary

- **Frontend & PWA**: Next.js (App Router), TypeScript, Tailwind CSS with single-file design tokens (`src/styles/tokens.css`), restyled Radix primitives, Framer Motion, TradingView Lightweight Charts (candlestick/line), Recharts (allocation rings), TanStack Query, Zustand, and a lightweight PWA shell (`public/manifest.webmanifest`, `public/sw.js`).
- **Backend & Database**: Next.js route handlers, Zod validation, `bcryptjs` password hashing, HTTP-only DB-backed sessions, and PostgreSQL via Prisma. Monetary amounts are stored strictly as integer minor units (`BigInt`, paise/cents) and quantities as fixed `Decimal(18, 6)`.
- **Zero-Cost Default Adapters**:
  - `MockMarketDataProvider`: Deterministic seeded OHLC + live tick simulator covering Indian NSE (`RELIANCE.NS`, `TCS.NS`, `NIFTYBEES.NS`, `GILT5YBEES.NS`, `GOLDBEES.NS`, etc.), with IST market-hours checks, simulated `0.05%` brokerage fees (min ₹1), and `0.05%` slippage.
  - `RuleBasedTutorProvider`: Context-aware plain-language Study Guide using glossary/lesson matching, question-bank quizzing, and strict non-advice guardrails.
  - `StubPaymentProvider`: Ready interface for Phase 2 Studio payment stub.

---

## Free-Tier Service Map & Limits (\$0/month Forever)

| Service | Role | Free-Tier Limits | When Limits Are Exceeded / Degradation |
| :--- | :--- | :--- | :--- |
| **Vercel Hobby** | Next.js App Hosting | 100 GB bandwidth/mo, serverless execution caps, **non-commercial use only** | SSE price stream gracefully closes after 24s; client switches seamlessly to polling. |
| **Neon Free** *(or Supabase Free)* | Managed PostgreSQL | Neon: 0.5 GB storage, 100 CU-hours/mo. Supabase: 500 MB DB, pauses after 7d idle | Pooled connection URL (`DATABASE_URL`) prevents connection exhaustion; `DIRECT_URL` handles migrations. |
| **Market Data (Default: Mock)** | Price quotes & candles | Unlimited deterministic local math (0 external calls) | Phase 3 optional real adapters (Twelve Data: 8 req/min, 800/day; Alpha Vantage: 25/day) share one DB cache across all users and degrade to cached/mock data with a visible **"Delayed data"** badge. |
| **Auth** | Email/password sign-in | Built-in PostgreSQL sessions (`0` external cost) | Optional Google OAuth renders only when `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` are provided. |
| **Tutor** | Study Guide chat | Unlimited rule-based engine (`0` external cost) | Optional Phase 3 LLM adapter enforces per-user/IP/global daily caps + kill switch and silently falls back to the rule-based engine. |

### Commercialization & Migration Note
**Important**: **Vercel Hobby is strictly for non-commercial personal/educational projects.** If this platform is ever monetized (for example, when enabling live Studio fees), migrate hosting and database to paid/commercial tiers such as:
- **Vercel Pro** + **Neon Launch** or **Supabase Pro**, or
- Self-hosted Docker container on **Railway**, **Fly.io**, or **Hetzner Cloud** + managed PostgreSQL,
and complete the regulatory/compliance review documented in [docs/PROPOSALS.md](docs/PROPOSALS.md).

---

## Deploying Free to Vercel + Neon

1. Create a free project on [Neon](https://neon.tech) (no billing method required).
2. Copy the **Pooled connection string** into Vercel's `DATABASE_URL`, and the **Direct connection string** into `DIRECT_URL`.
3. Set `SESSION_SECRET` to a random 32+ character string, and set `NEXT_PUBLIC_APP_URL` to your `https://<app>.vercel.app` domain.
4. Deploy on **Vercel Hobby** (`npm run build` runs `prisma generate && next build`), then push schema & seed once from local:
   ```bash
   npx prisma db push && npm run db:seed
   ```

---

## Running Quality Checks & Tests

```bash
npm run content:validate # Validate all /content markdown, licences, DAG prerequisites & plain-language lint
npm run content:import   # Idempotent upsert into PostgreSQL + full-text search vectors
npm run typecheck        # Strict TypeScript check
npm run lint             # ESLint
npm run test             # Vitest unit tests (money, finance math, unlocks, content validator, copy audit)
npm run test:e2e         # Playwright end-to-end tests across Phases 1–4 and Addendum flows
```

---

## Content Library & Projected Database Storage Size

Lessons live cleanly as Markdown + YAML frontmatter under [`/content`](content) (`/content/<track>/<module>/<lesson>.md`) and are synced into PostgreSQL via `npm run content:import` (zero redeploy needed for Admin CMS edits or new lessons). All new Addendum lessons ship in `DRAFT` status until approved in Admin -> **Review & CMS**.

### Projected Free-Tier Database Size (for 1,000 Full Lessons)
| Entity / Index Category | Average Row Footprint | 1,000-Lesson Projection |
| :--- | :--- | :--- |
| `Lesson` (`bodyMarkdown` + `contentJson` + `searchText` + `tsvector` GIN) | `~32 KB` per lesson + `~18 KB` GIN/B-tree index | `~50.0 MB` |
| `Track`, `Module`, `UnlockRule`, `ContentSource`, `LessonSource`, `GlossaryTerm` | Metadata + search indexes | `~3.8 MB` |
| `Quiz`, `Question` (~3 questions/lesson), `LessonRevision` (~2 revisions/lesson) | Structured text & version snapshots | `~15.0 MB` |
| User data (`User`, `Portfolio`, `Order`, `Trade`, `LessonProgress`, `MissedConcept`, etc. at 500 learners) | Simulation + adaptive spaced-review rows | `~10.0 MB` |
| **Total Projected Footprint** | **PostgreSQL (Neon / Supabase 500 MB Free Tier)** | **`~78.8 MB` (`~15.8%` of free tier)** |

Because images/videos are never stored as blobs in PostgreSQL (interactive diagrams and widgets run in TypeScript/SVG), 1,000+ lessons fit comfortably inside the `$0/month` database ceiling.

---

## Documentation & Walkthrough
- [Demo Walkthrough Script](docs/DEMO_SCRIPT.md)
- [Design System & Verified Screenshots](docs/DESIGN_SYSTEM.md)
- [Plain-Language Copy Guide](docs/COPY_GUIDE.md)
- [Sources & Open Licences Registry](docs/SOURCES.md)
- [Content Editorial Review Checklist](docs/CONTENT_REVIEW.md)
- [Assumptions Log](docs/ASSUMPTIONS.md)
- [Proposals & Regulatory Notes](docs/PROPOSALS.md)
