---
id: ssr-asset-allocation-80-20
track: smart-strategy-risk
module: asset-allocation-rules
order: 1
title: 'Asset allocation: the recipe matters more than the ingredients'
summary: Understand why splitting Shares vs Bonds vs Gold vs Cash decides ~90% of portfolio bumpiness.
estimatedMinutes: 4
difficulty: starter
lessonType: concept
prerequisites: []
tags:
  - asset-allocation
  - portfolio
  - risk-slider
glossaryTerms:
  - asset-allocation
  - max-drawdown
widget: risk-slider
practiceSymbol: BND
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: Asset Allocation Basics
    publisher: Investor.gov (U.S. SEC)
    url: https://www.investor.gov/introduction-investing/investing-basics/getting-started/asset-allocation
    licence: Public Domain (US Government)
    retrievedOn: '2026-12-11'
---

## Hook
Spending hours arguing over Reliance vs Infosys misses the far bigger knob: Equity vs Safety percentage.

## Plain explanation
**Asset allocation** is your high-level recipe across asset buckets — like 65% stocks/index funds (growth engine), 20% bonds (shock absorber), 10% gold (crisis shield), and 5% cash (opportunity buffer).

Even a genius stock picker with 100% equities suffers huge drawdowns; a calm 65/35 mix cushions storms naturally.

## Real-life example
Our Portfolio Studio lets you build this exact mix with drag sliders and run the '-20% stress check' before buying anything!

## Try it
Test different safety vs growth splits in Portfolio Studio → My ideal portfolio.

## Common mistake
Never choosing a target recipe beforehand leads to panic buying peaks and panic selling crashes.

## Quick check
```yaml
- prompt: What drives the biggest share of a portfolio's ups-and-downs over decades?
  type: multiple_choice
  options:
    - The high-level asset allocation mix between growth equities and steady safety assets
    - Changing brokers every 3 months
    - The color of your chart candles
  correctAnswerIndex: 0
  explanation: Asset mix controls drawdown depth and recovery speed far more than minor stock tweaks.
  conceptTag: asset-allocation
- prompt: >-
    True or false: Adding 20%–30% bonds and cash lowers the worst drop from your portfolio peak during
    recessions.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Steady bonds dampen equity crashes cleanly.
  conceptTag: asset-allocation
```

## Sources
- **Asset Allocation Basics** — Investor.gov (U.S. SEC) (Public Domain (US Government), retrieved 2026-12-11): https://www.investor.gov/introduction-investing/investing-basics/getting-started/asset-allocation
