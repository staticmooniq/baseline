---
id: m101-order-book-hidden
track: markets-101
module: inside-exchange-order-book
order: 1
title: 'Hidden Vault: Reading Bid, Ask, Spread & Slippage'
summary: Unlocked module! Understand why thinly traded tiny stocks cost hidden invisible spreads.
estimatedMinutes: 5
difficulty: core
lessonType: concept
prerequisites: []
tags:
  - order-book
  - slippage
  - hidden-module
glossaryTerms:
  - bid-ask
  - slippage
widget: null
practiceSymbol: HDFCBANK.NS
visibility: hidden
unlockRule: unlock-order-book
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: Order Book & Liquidity Mechanics
    publisher: Wikipedia Contributors
    url: https://en.wikipedia.org/wiki/Order_book
    licence: CC BY-SA 4.0
    retrievedOn: '2026-12-11'
---

## Hook
Ever clicked 'Buy now' and got filled slightly higher than the quote printed on screen?

## Plain explanation
The gap between highest buyer **bid** (`₹1,739`) and lowest seller **ask** (`₹1,740`) is the **bid-ask spread**.

Popular giants like HDFC Bank or Apple have massive trading volume, keeping spreads razor-thin (`0.02%`). Tiny obscure stocks can have wide `3%–5%` gaps — causing big **slippage** (price shifting away while an instant order fills).

## Real-life example
Our Paper Trading simulator adds realistic `0.05%` simulated slippage on instant Market orders so you practice watching fill prices carefully instead of assuming free magic execution.

## Try it
Compare placing a 'Buy/sell now' (Market) vs 'At my price' (Limit) order inside Trade.

## Common mistake
Placing blind instant market orders on illiquid small shares where sellers ask way higher than the last traded price.

## Quick check
```yaml
- prompt: What protects you from getting filled unexpectedly higher on a wide bid-ask spread?
  type: multiple_choice
  options:
    - Using an 'At my price' (Limit) order instead of an unlimited market order
    - Typing twice as many shares
    - Closing your eyes at market open
  correctAnswerIndex: 0
  explanation: Limit orders cap the exact maximum buy price (or minimum sell price) you accept.
  conceptTag: order-book
- prompt: 'True or false: High trading liquidity generally leads to tighter bid-ask spreads.'
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Heavy buyer and seller participation narrows the gap between bid and ask.
  conceptTag: order-book
```

## Sources
- **Order Book & Liquidity Mechanics** — Wikipedia Contributors (CC BY-SA 4.0, retrieved 2026-12-11): https://en.wikipedia.org/wiki/Order_book
