---
id: m101-market-hours-india-us
track: markets-101
module: exchanges-and-mechanics
order: 2
title: Market hours, weekends, and off-hours waiting orders
summary: See when NSE (IST) vs US markets (ET) actually trade — and why after-hours orders wait safely.
estimatedMinutes: 4
difficulty: starter
lessonType: concept
prerequisites: []
tags:
  - market-hours
  - nse
  - nasdaq
glossaryTerms:
  - market-hours
widget: null
practiceSymbol: INFY.NS
visibility: public
unlockRule: null
region: global
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig: null
sources:
  - title: NSE Equity Trading Timings
    publisher: National Stock Exchange of India
    url: https://www.nseindia.com/
    licence: NSE / BSE Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
Markets aren't open at midnight Sunday — what happens when you place an order at 9 PM?

## Plain explanation
Regular Indian NSE equity trading runs Monday–Friday `09:15–15:30 IST`, while US NASDAQ/NYSE regular trading runs `09:30–16:00 ET` (evening IST).

Orders submitted while an exchange sleeps stay safely in **Waiting** status until market open — unless you enable Practice After-Hours mode in our simulator for anytime learning.

## Real-life example
Try placing an order in Trade without 'After-hours practice' turned on during weekend hours to see real 'Waiting' order lifecycle queueing cleanly.

## Try it
Toggle 'Practice after-hours' vs 'Use real hours' inside the Trade Order Ticket.

## Common mistake
Panicking that an app broke because a Sunday night order stayed 'Waiting' until Monday 09:15 AM.

## Quick check
```yaml
- prompt: Why do orders placed on Saturday wait until the next market session opens?
  type: multiple_choice
  options:
    - Stock exchanges match live trades only during scheduled weekday trading sessions
    - Saturday orders double brokerage fees
    - Weekends delete portfolios
  correctAnswerIndex: 0
  explanation: Regular equity auctions halt over weekends and public exchange holidays.
  conceptTag: market-hours
- prompt: >-
    True or false: Exchange prices can jump (gap) slightly at Monday open if big weekend news happened while
    markets slept.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Overnight/weekend news resets Monday opening limit matches.
  conceptTag: market-hours
```

## Sources
- **NSE Equity Trading Timings** — National Stock Exchange of India (NSE / BSE Educational Attribution, retrieved 2026-12-11): https://www.nseindia.com/
