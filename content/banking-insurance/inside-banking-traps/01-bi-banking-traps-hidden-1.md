---
id: bi-banking-traps-hidden-1
track: banking-insurance
module: inside-banking-traps
order: 1
title: 'Hidden Vault: Overdrafts, hidden ATM charges & pre-checked add-ons'
summary: Unlocked module! Spot subtle fee leaks inside banking apps and loan checkout screens.
estimatedMinutes: 4
difficulty: core
lessonType: spot_the_scam
prerequisites: []
tags:
  - banking
  - fees
  - hidden-module
glossaryTerms:
  - apr
widget: null
practiceSymbol: null
visibility: hidden
unlockRule: unlock-banking-traps
region: india
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig:
  messageSender: Instant Checkout Screen
  messageText: >-
    Congratulations on your ₹30,000 personal credit approval! [✓] Include Loan Shield Care (+₹2,400 added to
    loan) [✓] Daily SMS Platinum Pack (+₹99/mo).
  redFlags:
    - Pre-checked optional add-on insurance inflating your loan principal silently
    - Monthly SMS/maintenance packs that replicate free email or app notifications
    - Hidden conversion charges on Dynamic Currency Conversion when paying abroad
sources:
  - title: RBI — Fair Practices Code for Lenders
    publisher: Reserve Bank of India
    url: https://rbi.org.in/financialeducation/Home.aspx
    licence: RBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
A pre-ticked tiny checkbox added ₹2,400 onto a ₹30,000 loan — at 14% interest on top!

## Plain explanation
Banks and checkout portals sometimes pre-check add-on insurance or premium SMS packs, plus offer 'Pay in INR abroad' (Dynamic Currency Conversion, which adds steep hidden 3%–6% exchange markups).

Always uncheck unrequested add-ons and choose local currency when travelling abroad.

## Real-life example
Illustrative example: Unchecking a pre-selected ₹2,400 optional bundle during a small bike loan checkout saves both the ₹2,400 fee and years of extra interest on it.

## Try it
Audit the pre-checked add-ons inside the interactive card above.

## Common mistake
Tapping 'Agree & Continue' fast without expanding the itemized disbursement summary.

## Quick check
```yaml
- prompt: When paying by card in another country, which currency option usually avoids extra conversion markups?
  type: multiple_choice
  options:
    - Pay in the local currency of that country
    - Let the terminal convert to INR with Dynamic Currency Conversion
    - Always pay double cash
  correctAnswerIndex: 0
  explanation: Declining terminal currency conversion avoids hidden foreign-merchant exchange spreads.
  conceptTag: banking-fees
- prompt: >-
    True or false: Reading every line item on a final loan disbursement sheet can save thousands in hidden
    bundled add-ons.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Inspecting net disbursed vs total sanctioned amount spots unwanted fees fast.
  conceptTag: banking-fees
```

## Sources
- **RBI — Fair Practices Code for Lenders** — Reserve Bank of India (RBI Educational Attribution, retrieved 2026-12-11): https://rbi.org.in/financialeducation/Home.aspx
