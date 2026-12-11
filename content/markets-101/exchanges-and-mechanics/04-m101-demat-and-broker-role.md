---
id: m101-demat-and-broker-role
track: markets-101
module: exchanges-and-mechanics
order: 4
title: What brokers and Demat accounts actually hold
summary: Understand the digital locker (depository) keeping your shares safe even if an app shuts down.
estimatedMinutes: 4
difficulty: starter
lessonType: concept
prerequisites: []
tags:
  - demat
  - broker
  - india-first
glossaryTerms:
  - demat
widget: null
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
  - title: SEBI Investor Awareness — Depositories and Demat Accounts
    publisher: Securities and Exchange Board of India (SEBI)
    url: https://investor.sebi.gov.in/
    licence: SEBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
Wait — if my stock broker app shuts down tomorrow, do my shares disappear?

## Plain explanation
A **broker** is simply the regulated bridge letting you send orders to the exchange.

In India, your actual share ownership rests safely inside government-regulated depositories (**CDSL** or **NSDL**) inside your **Demat (Dematerialized) account**, NOT on your broker's wallet! Checking regular depository statements verifies everything matches safely.

## Real-life example
Safety check: Even if a regulated broker exits business, investors transfer shares cleanly from their depository Demat account to another registered broker.

## Try it
Read why regulated depositories keep physical share certificates cleanly digitized.

## Common mistake
Leaving huge uninvested idle cash balances sitting indefinitely in unregulated offshore websites.

## Quick check
```yaml
- prompt: Where are Indian listed equity shares electronically safeguarded once purchased?
  type: multiple_choice
  options:
    - Inside regulated central depositories (CDSL/NSDL) linked to your Demat account
    - Stored only inside phone screenshots
    - Printed as cash inside ATM machines
  correctAnswerIndex: 0
  explanation: Central depositories hold dematerialized share custody separately from brokers.
  conceptTag: demat
- prompt: >-
    True or false: Verifying that a broker is officially registered with the country's securities regulator
    protects beginners.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Regulated brokers fall under strict custody, segregation, and audit safeguards.
  conceptTag: demat
```

## Sources
- **SEBI Investor Awareness — Depositories and Demat Accounts** — Securities and Exchange Board of India (SEBI) (SEBI Educational Attribution, retrieved 2026-12-11): https://investor.sebi.gov.in/
