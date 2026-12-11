---
id: ssr-overtrading-cost-myth
track: smart-strategy-risk
module: position-sizing-and-exits
order: 3
title: 'Myth vs Fact: Does clicking ''Buy/Sell'' 20 times a week beat holding?'
summary: See how repeated brokerage fees, slippage, and short-term taxes chip away constant churn.
estimatedMinutes: 4
difficulty: core
lessonType: myth_vs_fact
prerequisites: []
tags:
  - overtrading
  - fees
  - slippage
glossaryTerms:
  - slippage
  - brokerage
widget: null
practiceSymbol: null
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig:
  cards:
    - myth: Making 15 trades a week proves you're an active serious investor.
      fact: >-
        Every click pays simulated brokerage, bid-ask spreads, and slippage — broad studies find heavy traders
        often lag simple index holders.
    - myth: Doing nothing for 3 months after buying a solid index mix means failing.
      fact: Patience IS an active strategy when your underlying mix matches your timeline.
sources:
  - title: Trading Activity & Overconfidence Research Summary
    publisher: Wikipedia Contributors
    url: https://en.wikipedia.org/wiki/Overconfidence_effect
    licence: CC BY-SA 4.0
    retrievedOn: '2026-12-11'
---

## Hook
Trading 20 times a month feels productive like running fast on a treadmill — without going anywhere.

## Plain explanation
Every round-trip buy and sell pays commissions, exchange levies, price slippage, and tax friction.

Our Study Guide Tutor monitors weekly trade frequency and nudges gently if churn climbs too fast: calm patience keeps friction close to zero.

## Real-life example
Our Paper Trading engine charges 0.05% brokerage + 0.05% slippage per order so learners actually see transaction drag accumulate in Order History.

## Try it
Audit your Order History total fees column in Trade — ask whether every trade added genuine clarity.

## Common mistake
Trading out of sheer boredom on quiet afternoons when no signal exists.

## Quick check
```yaml
- prompt: Why do hyper-active frequent traders commonly trail patient investors over years?
  type: multiple_choice
  options:
    - Cumulative fees, slippage, taxes, and emotional timing errors steadily drag returns
    - Exchanges delete accounts after 10 trades
    - Patient investors get triple secret interest
  correctAnswerIndex: 0
  explanation: Cumulative friction costs compound negatively with excess turnover.
  conceptTag: overtrading
- prompt: 'True or false: Patience with a well-diversified portfolio often beats daily tinkering.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Letting quality assets compound with minimal churn maximizes net return.
  conceptTag: overtrading
```

## Sources
- **Trading Activity & Overconfidence Research Summary** — Wikipedia Contributors (CC BY-SA 4.0, retrieved 2026-12-11): https://en.wikipedia.org/wiki/Overconfidence_effect
