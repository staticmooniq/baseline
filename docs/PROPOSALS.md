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
