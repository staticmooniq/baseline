---
id: bi-emi-calculator-math
track: banking-insurance
module: loans-and-emis
order: 1
title: 'Inside an EMI: how principal and interest shift'
summary: Play with our interactive loan EMI slider to see why longer loan periods cost surprisingly more interest.
estimatedMinutes: 5
difficulty: core
lessonType: concept
prerequisites: []
tags:
  - emi
  - loans
  - interest
glossaryTerms:
  - emi
  - principal
widget: loan-emi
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
  - title: Loan Amortization and EMI Math
    publisher: OpenStax (Rice University)
    url: https://openstax.org/books/principles-of-finance/pages/7-1-compound-interest
    licence: CC BY 4.0
    retrievedOn: '2026-12-11'
---

## Hook
Extending a loan from 3 years to 7 years shrinks the monthly payment — so why does total cost jump sharply?

## Plain explanation
An **EMI (Equated Monthly Installment)** combines two parts inside one fixed monthly payment: a slice paying interest on what you still owe, and a slice chipping down principal (the original borrowed sum).

Early months pay mostly interest because total debt is still huge. Stretching a loan longer lets interest accrue across way more months.

## Real-life example
Illustrative example: Borrowing ₹5,00,000 at 10% for 3 years costs ~₹80,809 in total interest. Stretching that exact ₹5,00,000 loan to 7 years cuts monthly EMI, yet raises total interest paid to ~₹1,97,292 — more than double!

## Try it
Move the Tenure (Years) slider in the Loan EMI calculator below and watch Total Interest jump.

## Common mistake
Asking lenders only 'What's the smallest EMI you can give me?' instead of balancing affordable EMI with shortest safe tenure.

## Quick check
```yaml
- prompt: What usually happens when you stretch a fixed-rate loan over twice as many years?
  type: multiple_choice
  options:
    - Monthly EMI drops, but total lifetime interest rises sharply
    - Total interest drops to zero
    - The bank reduces the loan principal in half
  correctAnswerIndex: 0
  explanation: More months of carrying unpaid debt means far more cumulative interest paid.
  conceptTag: emi
- prompt: >-
    True or false: Paying one extra lump-sum prepayment toward principal early saves substantial future
    interest.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Reducing principal early cuts interest charged on every remaining month.
  conceptTag: emi
```

## Sources
- **Loan Amortization and EMI Math** — OpenStax (Rice University) (CC BY 4.0, retrieved 2026-12-11): https://openstax.org/books/principles-of-finance/pages/7-1-compound-interest
