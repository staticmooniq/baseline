---
id: ssr-safety-exit-stop-loss
track: smart-strategy-risk
module: position-sizing-and-exits
order: 2
title: Safety exits (Stop-Loss) & locking gains calmly
summary: Learn how pre-set safety exits prevent tiny losses from snowballing into huge regrets.
estimatedMinutes: 4
difficulty: core
lessonType: concept
prerequisites: []
tags:
  - stop-loss
  - take-profit
  - orders
glossaryTerms:
  - stop-loss
  - take-profit
widget: null
practiceSymbol: RELIANCE.NS
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: Stop Orders & Limit Orders Explained
    publisher: Investor.gov (U.S. SEC)
    url: https://www.investor.gov/introduction-investing/investing-basics/glossary/stop-order
    licence: Public Domain (US Government)
    retrievedOn: '2026-12-11'
---

## Hook
A stock dips -8% and you decide 'I'll sell when it breaks even'. Six months later it sits at -45%.

## Plain explanation
A **Safety exit (stop-loss)** is an automatic instruction telling your broker: *'If price drops to ₹X, sell cleanly so a minor mistake never spirals.'*

A **Take profit** order locks gains automatically if a stock climbs to your target level while you're busy in class or work.

## Real-life example
Our Trade Simulator lets you attach Safety Exit or Take Profit orders cleanly and test price ticks automatically.

## Try it
Select 'Safety exit' inside the Trade Order Ticket to inspect how trigger price previews work.

## Common mistake
Deleting your stop-loss limit right as price drops toward it out of stubborn pride.

## Quick check
```yaml
- prompt: What loss recovery gain is needed just to break even after a brutal -50% drop?
  type: multiple_choice
  options:
    - You need a massive +100% gain just to get back to zero!
    - +50% gain breaks even cleanly
    - +25% breaks even
  correctAnswerIndex: 0
  explanation: Falling from 100 to 50 (-50%) requires doubling from 50 back to 100 (+100%).
  conceptTag: stop-loss
- prompt: >-
    True or false: Setting your maximum acceptable exit level BEFORE placing a trade removes emotional panic
    later.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Pre-committed risk exits protect capital objectively.
  conceptTag: stop-loss
```

## Sources
- **Stop Orders & Limit Orders Explained** — Investor.gov (U.S. SEC) (Public Domain (US Government), retrieved 2026-12-11): https://www.investor.gov/introduction-investing/investing-basics/glossary/stop-order
