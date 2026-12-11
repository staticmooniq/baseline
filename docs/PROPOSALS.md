# Proposals Log

Non-blocking proposals recorded per Operating Rule 3. None of these are acted upon unless explicitly approved.

## 1. Regulatory & Compliance Review Before Real-Money Launch (Required Note)
- **Context**: Portfolio Studio 5b includes a `"Build it for me"` paid portfolio request flow (currently stubbed with `"Payments are under development..."`).
- **Proposal / Requirement**: Offering real-money portfolio construction, personalized asset allocation, or tailored investment recommendations for a fee in India constitutes regulated Investment Adviser (IA) or Portfolio Manager (PMS) activity under **SEBI** rules. Formal legal and regulatory review must be completed before enabling real payments or real-money portfolio services. Until then, all copy strictly frames the feature as an educational virtual portfolio inside the simulator.

## 2. Default Market Hours Mode for First-Time Learners
- **Context**: Real NSE/BSE market hours (`09:15–15:30 IST`) are closed during evenings and weekends—the exact hours when students and learners most often try a learning platform.
- **Current Spec Behavior (Implemented)**: Orders placed outside exchange hours stay in `WAITING` status until market open, with an explicit `"Simulate market open"` / after-hours practice control for testing.
- **Proposal**: Consider defaulting new users to `"24/7 Learning Market"` during onboarding and introducing `"Real Market Hours"` as an opt-in realism toggle once they complete the *Markets 101: Market hours* lesson, so first-time learners never hit a confusing blocked first trade at night.

## 3. Product Brand Name Ratified (`idkStock`)
- **Context**: Earlier working name replaced explicitly at creator request with **idkStock**.
- **Resolution (Implemented)**: **idkStock** is applied across UI copy, package metadata, session cookies, local storage keys, PWA manifest, certificates, seed accounts, documentation, and automated tests.

---

## Addendum Reconciliations & Conflicts (Recorded per Addendum Rule 1)

## 4. `Course` (6 Seeded Main-Spec Tracks) vs `Track` (12 Addendum Tracks)
- **Conflict**: The main spec implemented `Course > Module > Lesson > Quiz` with 6 published courses (`Foundations`, `Markets 101`, `Analysis`, `Strategy & Risk`, `Portfolio Management`, `FinTech Today`) used by existing certificates, unlock gates, and E2E suites. The Addendum specifies `Track > Module > Lesson > Quick check` across 12 tracks (expanding `Money Basics`, `Banking and Insurance`, `Economy Explained`, `Scams and Safety`, and `Careers`).
- **Resolution (Zero Regression)**: Retain `Course` for backward-compatible certificate/unlock references during transition while introducing `Track` as the canonical top-level curriculum container (`Module` links cleanly to `trackId` and optionally `courseId`).

## 5. `reviewStatus = draft` Visibility Rule vs Existing Starter Seeded Lessons
- **Conflict**: Core starter courses already seeded approved demo lessons (`What money really does`, etc.) required by existing learner walkthroughs and Playwright E2E tests. The Addendum mandates *"All generated lessons ship as `reviewStatus = draft`. Only approved lessons are visible to learners."*
- **Resolution**: Core starter course lessons stay `APPROVED` so existing learner/simulator/unlock E2E tests remain green; **100% of `/content/**` Track lessons ship with `reviewStatus = DRAFT` (or outlined draft state)** and remain invisible to learners on `/learn` and search until explicitly approved inside the Admin Review Queue or Bulk Approve tool.

## 6. About Page Personal/Origin Story Framing vs Main-Spec Privacy & Anti-Slop
- **Conflict**: Main-spec anti-slop discouraged founder bio hype and privacy mandated minimal personal info, while the Addendum explicitly requires `/about` (`"Built by a student, for beginners."`) naming **Vismay** and **Loyola College of Social Sciences** with a first-person story awaiting approval.
- **Resolution**: Store all About fields in `AboutContent` (single DB row editable from Admin), default `isStoryApproved = false` with an explicit *"Draft note — awaiting creator review"* badge, leave external social/portfolio links empty until configured in Admin, and exclude any student ID, address, phone, or email details from public views.

## 7. India-First Localization Over US Curriculum & Exchanges
- **Context**: Creator explicitly directed that **idkStock** is for people in India and must not teach US laws, US regulators, or US-centric investment techniques.
- **Resolution (Implemented)**: All seeded lessons, 12-track curriculum files, glossary entries, simulator watchlists, historical crash replays, options-style trackers, and portfolio benchmarks (`Nifty 50` and `BSE Sensex`) run India-first across INR, NSE/BSE (`09:15–15:30 IST`), SEBI, RBI, UPI, EPF/PPF/NPS, and Indian ETFs/gilt funds.
