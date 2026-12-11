---
id: m101-circuit-breakers-calm
track: markets-101
module: exchanges-and-mechanics
order: 3
title: 'Circuit breakers: why exchanges pause trading during chaos'
summary: Understand automatic cooling-off halts built into exchanges when panics hit hard.
estimatedMinutes: 3
difficulty: core
lessonType: concept
prerequisites: []
tags:
  - exchanges
  - volatility
  - circuit-breakers
glossaryTerms:
  - volatility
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
  - title: Trading Curb / Circuit Breaker Mechanics
    publisher: Wikipedia Contributors
    url: https://en.wikipedia.org/wiki/Trading_curb
    licence: CC BY-SA 4.0
    retrievedOn: '2026-12-11'
---

## Hook
In March 2020, Indian stock exchanges hit brief '45-minute cooling pauses' — why did exchanges hit pause?

## Plain explanation
Just like a home circuit breaker trips before overloaded wires burn, stock exchanges build in **circuit breakers** (automatic brief trading halts when market indices fall 10%, 15%, or 20% in one day).

Those short pauses give panicked humans and automated bots 15–45 minutes to catch their breath and read facts calmly.

## Real-life example
Historical fact: Both India's NSE and BSE triggered automatic lower circuit cooling halts under SEBI rules during March 2020 volatility without breaking T+ settlement.

## Try it
Remember that calm halts exist to protect orderly price discovery — avoid frantically spamming orders into freezes.

## Common mistake
Spreading rumors that 'exchanges got hacked' whenever routine volatility circuit halts activate.

## Quick check
```yaml
- prompt: Why do stock exchanges install automatic market-wide circuit breakers?
  type: multiple_choice
  options:
    - To pause panic selling briefly so buyers and sellers can review information calmly
    - To permanently delete losing shares
    - To boost daily brokerage fees
  correctAnswerIndex: 0
  explanation: Cooling-off periods reduce disorderly flash crashes.
  conceptTag: exchanges
- prompt: 'True or false: Individual stocks also carry daily upper/lower price bands on Indian exchanges.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: NSE/BSE apply stock-level circuit limits to restrain wild intraday swings.
  conceptTag: exchanges
```

## Sources
- **Trading Curb / Circuit Breaker Mechanics** — Wikipedia Contributors (CC BY-SA 4.0, retrieved 2026-12-11): https://en.wikipedia.org/wiki/Trading_curb
