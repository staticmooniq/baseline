---
id: ssr-risk-reward-ratios
track: smart-strategy-risk
module: position-sizing-and-exits
order: 4
title: 'Risk vs Reward: aiming for asymmetric upside'
summary: Learn why risking ₹100 to potentially earn ₹300 lets you win even when half your ideas misfire.
estimatedMinutes: 4
difficulty: core
lessonType: concept
prerequisites: []
tags:
  - risk-reward
  - strategy
  - orders
glossaryTerms:
  - stop-loss
  - take-profit
widget: null
practiceSymbol: TCS.NS
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: OpenStax Principles of Finance — Risk Measurement
    publisher: OpenStax (Rice University)
    url: https://openstax.org/books/principles-of-finance/pages/10-introduction
    licence: CC BY 4.0
    retrievedOn: '2026-12-11'
---

## Hook
You don't have to be right 90% of the time if your small exits cost far less than your winners gain.

## Plain explanation
A **1:2.5 Risk-to-Reward** plan risks ₹200 downside via a safety exit to target ₹500 upside toward take profit.

Notice the math: across 10 independent trades even winning just 4 (`4 × +₹500 = +₹2,000`) and losing 6 (`6 × -₹200 = -₹1,200`) still nets `+₹800` before tiny fees!

## Real-life example
Always sketch both your Safety Exit distance and Target level before entering an active trade in Trade.

## Try it
Test comparing a 5% Safety Exit with a 12% Take Profit level on a practice stock.

## Common mistake
Risking ₹1,000 downside just to scalp ₹100 tiny gains — one unlucky slip erases ten wins.

## Quick check
```yaml
- prompt: Why do experienced risk managers dislike risking ₹500 to target only ₹100?
  type: multiple_choice
  options:
    - One single loss erases five winning trades cleanly
    - Because brokers block targets smaller than losses
    - Because small gains always pay higher commissions only
  correctAnswerIndex: 0
  explanation: Poor asymmetry requires nearly 90%+ win rates just to survive.
  conceptTag: risk-reward
- prompt: 'True or false: Defining exit risk before entry creates clear Risk-to-Reward awareness.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Known risk bounds make mathematical payoff ratios clear.
  conceptTag: risk-reward
```

## Sources
- **OpenStax Principles of Finance — Risk Measurement** — OpenStax (Rice University) (CC BY 4.0, retrieved 2026-12-11): https://openstax.org/books/principles-of-finance/pages/10-introduction
