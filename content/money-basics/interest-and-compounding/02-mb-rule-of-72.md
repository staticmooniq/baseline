---
id: mb-rule-of-72
track: money-basics
module: interest-and-compounding
order: 2
title: The 10-second Rule of 72 trick
summary: Estimate how many years money (or debt!) takes to double using one division.
estimatedMinutes: 3
difficulty: starter
lessonType: concept
prerequisites: []
tags:
  - compounding
  - mental-math
  - interest
glossaryTerms:
  - compounding
widget: compounding
practiceSymbol: null
visibility: public
unlockRule: null
region: india
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: Rule of 72
    publisher: Wikipedia Contributors
    url: https://en.wikipedia.org/wiki/Rule_of_72
    licence: CC BY-SA 4.0
    retrievedOn: '2026-12-11'
---

## Hook
You don't need Excel to see what 8% vs 12% vs 24% does over a decade.

## Plain explanation
Divide 72 by any steady annual rate of return or interest rate. That gives the approximate number of years for the money to double.

At 6%, money doubles in about 72 / 6 = 12 years. At 12%, it doubles in roughly 72 / 12 = 6 years. Remember: high credit card interest uses this exact same trick *against* your debt!

## Real-life example
Illustrative math example: ₹1,00,000 growing at an illustrative 9%/year takes roughly 72 / 9 = 8 years to double to ~₹2,00,000. Meanwhile, a 24% loan doubles what you owe in just 3 years if left unpaid.

## Try it
Check 8% vs 12% growth over 18 years in the compounding widget below.

## Common mistake
Forgetting that debt compounds faster than safe bank deposits when interest rates are high.

## Quick check
```yaml
- prompt: Using the Rule of 72, roughly how long does an investment growing at 8% take to double?
  type: multiple_choice
  options:
    - About 9 years
    - About 2 years
    - About 36 years
  correctAnswerIndex: 0
  explanation: 72 divided by 8 equals 9 years.
  conceptTag: compounding
- prompt: 'True or false: High-rate unpaid debt compounds against you using the same math.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Unpaid 24%–36% interest multiplies debt rapidly just as positive returns grow wealth.
  conceptTag: compounding
```

## Sources
- **Rule of 72** — Wikipedia Contributors (CC BY-SA 4.0, retrieved 2026-12-11): https://en.wikipedia.org/wiki/Rule_of_72
