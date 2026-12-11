---
id: ssr-crash-survivor-game
track: smart-strategy-risk
module: handling-drawdowns
order: 1
title: 'Mini-game: Survive a sudden -30% market storm'
summary: Play a 4-round decision simulator testing whether cash cushions and calm rebalancing beat panic.
estimatedMinutes: 5
difficulty: core
lessonType: mini_game
prerequisites: []
tags:
  - crash
  - mini-game
  - psychology
glossaryTerms:
  - max-drawdown
  - rebalancing
widget: mini-game-crash-survivor
practiceSymbol: null
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: Market Volatility & Staying Invested
    publisher: Investor.gov (U.S. SEC)
    url: https://www.investor.gov/introduction-investing/investing-basics/what-risk
    licence: Public Domain (US Government)
    retrievedOn: '2026-12-11'
---

## Hook
News flashes red everywhere and your simulated ₹1,00,000 hits ₹78,000 — tap your move.

## Plain explanation
Every real investor faces multi-month storm drops sooner or later. Keeping a separate emergency buffer outside investments lets you avoid forced selling.

Rehearsing calm responses inside low-stakes mini-games builds mental muscle memory long before real stakes appear.

## Real-life example
Step through all four market weather rounds in the Crash Survivor simulator below to compare panicked selling vs steady holding.

## Try it
Launch the Survive a Market Crash mini-game below!

## Common mistake
Checking portfolio percentages every hour during crashes amplifies stress hormones and rash clicking.

## Quick check
```yaml
- prompt: What external habit makes holding calmly through a -25% stock dip far easier?
  type: multiple_choice
  options:
    - Knowing 3–6 months of emergency rent & food sit safely in cash outside the stock market
    - Watching live 1-minute candles every 10 minutes
    - Borrowing 2x margin during drops
  correctAnswerIndex: 0
  explanation: Separate cash buffers prevent forced selling when markets slump.
  conceptTag: drawdowns
- prompt: 'True or false: Portfolio value fluctuations are temporary marks on paper until you actually click sell.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Unrealized dips only turn permanently into losses when sold prematurely.
  conceptTag: drawdowns
```

## Sources
- **Market Volatility & Staying Invested** — Investor.gov (U.S. SEC) (Public Domain (US Government), retrieved 2026-12-11): https://www.investor.gov/introduction-investing/investing-basics/what-risk
