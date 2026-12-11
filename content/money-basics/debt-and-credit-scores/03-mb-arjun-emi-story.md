---
id: mb-arjun-emi-story
track: money-basics
module: debt-and-credit-scores
order: 3
title: Arjun's 'Zero-Cost EMI' reality check
summary: Look past marketing posters on '0% EMI' electronics deals and spot hidden processing fees.
estimatedMinutes: 4
difficulty: core
lessonType: story
prerequisites: []
tags:
  - emi
  - debt
  - india-first
glossaryTerms:
  - emi
widget: null
practiceSymbol: null
visibility: public
unlockRule: null
region: india
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig:
  character: Arjun Menon (Fictional college senior, Ernakulam)
  setup: >-
    A ₹40,000 laptop sells at ₹37,500 full upfront payment, or 'No-Cost EMI' at ₹40,000 split across 12 months
    plus ₹999 processing fee and GST on interest.
  choices:
    - label: Check total rupees paid across both choices first
      outcome: >-
        Arjun notices '0% EMI' actually costs ₹3,500+ more than the upfront discount — he waits one month with
        saved cash.
      tone: gain
    - label: Sign immediately seeing the word 'No-Cost'
      outcome: Processing fees and missed upfront cashback silently add effective borrowing cost.
      tone: loss
sources:
  - title: RBI Guidelines on Transparent Loan Pricing
    publisher: Reserve Bank of India
    url: https://rbi.org.in/financialeducation/Home.aspx
    licence: RBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
If a lender pays no interest, why is the 'No-Cost EMI' price sometimes ₹2,500 higher than cash?

## Plain explanation
Merchants often bake loan interest into the sticker price by removing upfront cash discounts, adding a processing fee, and charging GST on bank interest components.

EMI (Equated Monthly Installment) isn't inherently bad when urgent, just compare *total out-of-pocket rupees across all months* against upfront cash price before clicking.

## Real-life example
Fictional calculation: ₹37,500 upfront cash vs 12 installments totaling ₹41,450 with fees means paying ₹3,950 extra for convenience.

## Try it
Multiply `EMI × number of months + processing fees` next time you inspect a 'No-Cost EMI' checkout page.

## Common mistake
Looking only at the tiny monthly EMI tag ('just ₹3,333/month!') rather than total contract cost.

## Quick check
```yaml
- prompt: How do you reveal the true price of a 'No-Cost EMI' offer?
  type: multiple_choice
  options:
    - Compare total installments plus processing fees and lost upfront discount against the cash price
    - Ignore all fees because ads say 'zero cost'
    - Assume EMIs lower the item price below retail
  correctAnswerIndex: 0
  explanation: Total rupees leaving your bank account tells the true financing cost.
  conceptTag: emi
- prompt: 'True or false: Missing an EMI due date hurts both your wallet via penalties and your credit score.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Timely repayment protects both your cash and credit history.
  conceptTag: emi
```

## Sources
- **RBI Guidelines on Transparent Loan Pricing** — Reserve Bank of India (RBI Educational Attribution, retrieved 2026-12-11): https://rbi.org.in/financialeducation/Home.aspx
