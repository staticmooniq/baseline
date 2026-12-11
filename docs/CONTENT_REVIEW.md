# Content Review Checklist & Editorial Standards

All content written for Baseline enters PostgreSQL in `reviewStatus = DRAFT` (or `OUTLINE` for hidden roadmap placeholders) and remains invisible to learners until an editor/admin completes every verification check below and switches the status to `APPROVED`.

---

## Per-Lesson Pre-Approval Checklist

Before clicking **Approve** (single or **Bulk Approve**) in `/admin` -> **Review & CMS**, verify all 7 criteria:

1. **Facts Verified Against Attributed Sources**
   - Every factual definition matches at least one attached `ContentSource` (`OpenStax`, `Investor.gov`, `RBI`, `SEBI`, `NSE/BSE`, or `Wikipedia`).
   - Time-sensitive figures (FD rates, tax ceilings, fee rules) are avoided or labelled as illustrative / dated with an official link.
   - No invented dates, historical returns, or unverified statistics.

2. **Mathematics Checked Through Tested Shared Code**
   - Compounding, inflation purchasing power, loan EMI, and monthly budget formulas shown in interactive widgets run exclusively through [`src/lib/analytics/finance-math.ts`](../src/lib/analytics/finance-math.ts), verified by automated unit tests (`npm run test`).
   - Numerical examples inside lesson Markdown match exact rounding of the same formulas.

3. **Quiz & Interactive Widget Verification**
   - `Quick check` questions have clear unambiguous stems, at least 2 options, a verified `correctAnswerIndex`, a `conceptTag` for adaptive *"Revisit these"* refreshers, and a plain-English `explanation` explaining **why** the answer is right.
   - Story choices, Spot-the-Scam red flags, and Myth vs Fact cards load cleanly and give accurate debriefs.

4. **Plain-Language & Anti-Slop Audit**
   - Automated check (`npm run content:validate`) passes with zero warnings/errors:
     - No banned AI-marketing prose (`"unlock the power"`, `"revolutionize"`, `"cutting-edge"`, `"empower"`, etc.).
     - Technical words (`expense ratio`, `nominal rate`, `collateral`, `drawdown`, `P/E`) are introduced only alongside everyday comparisons.
     - Short, conversational sentences targeted at smart 16–30 beginners.

5. **Strict Non-Advice & Zero-Prediction Guardrail**
   - The lesson must never tell learners to buy or sell any specific asset, must never promise returns, and must never forecast future prices.

6. **Licence & Source Attribution Attached**
   - `sources` array has `>= 1` entries using an allowlisted open or educational licence (`CC BY 4.0`, `CC BY-SA 4.0`, `Public Domain`, `RBI/SEBI/NSE Educational Attribution`).
   - Any `CC BY-SA 4.0` adaptation sets `shareAlikeRequired = true`.

7. **Creator & Public Correction Accountability**
   - Every lesson page shows reviewer name and `lastReviewedAt` date.
   - Learners can flag any inaccuracy via **"Report a mistake"**, feeding `/admin` -> **About & reports** and publishing resolved fixes cleanly to public [`/corrections`](/corrections).
