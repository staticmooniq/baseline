# Proposals Log

Non-blocking proposals recorded per Operating Rule 3. None of these are acted upon unless explicitly approved.

## 1. Regulatory & Compliance Review Before Real-Money Launch (Required Note)
- **Context**: Portfolio Studio 5b includes a `"Build it for me"` paid portfolio request flow (currently stubbed with `"Payments are under development..."`).
- **Proposal / Requirement**: Offering real-money portfolio construction, personalized asset allocation, or tailored investment recommendations for a fee may constitute regulated Investment Advisory or Portfolio Management services (for example, SEBI Investment Advisers / Portfolio Managers regulations in India, or SEC/FINRA rules in the US). Formal legal and regulatory review must be completed before enabling real payments or real-money portfolio services. Until then, all copy strictly frames the feature as an educational virtual portfolio inside the simulator.

## 2. Default Market Hours Mode for First-Time Learners
- **Context**: Real NSE/US market hours are closed during evenings and weekends—the exact hours when students and learners most often try a learning platform.
- **Current Spec Behavior (Implemented)**: Orders placed outside exchange hours stay in `WAITING` status until market open, with an explicit `"Simulate market open"` / after-hours practice control for testing.
- **Proposal**: Consider defaulting new users to `"24/7 Learning Market"` during onboarding and introducing `"Real Market Hours"` as an opt-in realism toggle once they complete the *Markets 101: Market hours* lesson, so first-time learners never hit a confusing blocked first trade at night.

## 3. Confirm Final Product Brand Name
- **Context**: Working title **Baseline** is used in the absence of a specified brand name.
- **Proposal**: Confirm whether to keep **Baseline** or supply a preferred name before the Phase 4 polish and screenshot pass.

---

## Addendum Reconciliations & Conflicts (Recorded per Addendum Rule 1)

## 4. `Course` (6 Seeded Main-Spec Tracks) vs `Track` (12 Addendum Tracks)
- **Conflict**: The main spec implemented `Course > Module > Lesson > Quiz` with 6 published courses (`Foundations`, `Markets 101`, `Analysis`, `Strategy & Risk`, `Portfolio Management`, `FinTech Today`) used by existing certificates, unlock gates, and E2E suites. The Addendum specifies `Track > Module > Lesson > Quick check` across 12 tracks (renaming/splitting courses—for example splitting `Markets` / `Trading Practice` and expanding `Money Basics`, `Banking and Insurance`, `Economy Explained`, `Scams and Safety`, and `Careers`).
- **Resolution (Zero Regression)**: Retain `Course` for backward-compatible certificate/unlock references during transition while introducing `Track` as the canonical top-level curriculum container (`Module` links cleanly to `trackId` and optionally `courseId`, and existing main-spec modules map into the corresponding Tracks via idempotent migration/seed so existing routes never break).

## 5. `reviewStatus = draft` Visibility Rule vs Existing Phase 1–4 Seeded Lessons
- **Conflict**: Main-spec Phases 1–4 already seeded and published demo lessons (`What money really does`, etc.) required by existing learner walkthroughs and Playwright E2E tests. The Addendum mandates *"All generated lessons ship as `reviewStatus = draft`. Only approved lessons are visible to learners."*
- **Resolution**: Existing pre-addendum baseline lessons keep `reviewStatus = APPROVED` so existing learner/simulator/unlock E2E tests remain green; **100% of newly generated Addendum `/content/**` lessons ship with `reviewStatus = DRAFT` (or outlined draft state)** and remain invisible to learners on `/learn` and search until explicitly approved by the admin inside the Review Queue or Bulk Approve tool.

## 6. About Page Personal/Origin Story Framing vs Main-Spec Privacy & Anti-Slop
- **Conflict**: Main-spec anti-slop discouraged founder bio hype and privacy mandated minimal personal info, while the Addendum explicitly requires `/about` (`"Built by a student, for beginners."`) naming **Vismay** and **Loyola College of Social Sciences** with a first-person story awaiting approval.
- **Resolution**: Store all About fields in `AboutContent` (single DB row editable from Admin), include `isStoryPublished` / `storyStatus` defaulted clearly as *"Draft awaiting founder review"*, leave external social/portfolio links empty until configured in Admin, and exclude any student ID, address, phone, or email details from public views.

## 7. Full 12-Track Outline Size vs Phased Batch Generation
- **Conflict**: Addendum requests target `10–30` modules per track across 12 tracks (`~120+` modules -> `~500–1,000+` eventual lessons) while enforcing *"Launch Set of 80 to 100 lessons"* and *"Do not generate more than one track of full lessons per phase step without my approval."*
- **Resolution**: Phase 1 creates the complete 12-track + module outline skeleton (`isOutlineOnly` / `DRAFT` stubs) and generates **Batch 1 only (Track 1: Money Basics)** full Markdown lessons in `/content/money-basics/...` as `draft` with validation report, then waits for explicit `"go"` before generating Tracks 2, 3, and 6 in Phase 2 batches.
