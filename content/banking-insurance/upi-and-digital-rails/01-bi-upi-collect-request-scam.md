---
id: bi-upi-collect-request-scam
track: banking-insurance
module: upi-and-digital-rails
order: 1
title: 'Spot the scam: ''Enter UPI PIN to receive prize money'''
summary: Master the golden UPI rule — entering your PIN ALWAYS sends money out, never in.
estimatedMinutes: 4
difficulty: starter
lessonType: spot_the_scam
prerequisites: []
tags:
  - upi
  - scam
  - security
  - india-first
glossaryTerms:
  - upi
widget: null
practiceSymbol: null
visibility: public
unlockRule: null
region: india
reviewStatus: draft
reviewedBy: null
lastReviewed: null
isOutlineOnly: false
structuredConfig:
  messageSender: OLX / Classifieds Buyer 'Rajesh'
  messageText: >-
    I am sending ₹8,000 advance for your study table! Tap 'Approve' on this UPI Collect popup and type your
    4-digit UPI PIN so money credits into your bank right away.
  redFlags:
    - 'Golden rule violated: typing a UPI PIN ONLY sends money out — you NEVER need a PIN to receive money'
    - Buyer refuses normal QR receive or bank credit and sends an incoming 'Collect / Pay Request'
    - Creates rush pressure while asking you to authorize a screen showing 'Pay ₹8,000'
sources:
  - title: RBI Ombudsman — Beware of UPI Collect Scams
    publisher: Reserve Bank of India
    url: https://rbi.org.in/financialeducation/Home.aspx
    licence: RBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
A friendly buyer sends a popup saying 'Type your UPI PIN to receive ₹8,000'. Trap or real?

## Plain explanation
One rule protects millions of users instantly: **your UPI PIN is ONLY for taking money OUT of your bank account.**

When anyone legitimately pays you via UPI, cash lands silently without you touching a PIN or approving a collect request. Scammers disguise a 'Request Money' alert as a 'Receive Prize/Advance' step.

## Real-life example
Fictional scam alert: Selling an old bicycle online, Aditi spots the popup header saying 'Pay ₹5,000' instead of receiving money. She hits Decline immediately and blocks the caller.

## Try it
Review every red flag in the Spot-the-Scam checker above and share the golden rule with family.

## Common mistake
Rushing through a phone call while someone coaches you to tap 'Approve' on a payment screen.

## Quick check
```yaml
- prompt: Do you EVER need to type your UPI PIN or scan a QR code to RECEIVE money?
  type: multiple_choice
  options:
    - Never — your PIN only authorizes money leaving your account
    - Yes, when receiving amounts above ₹5,000
    - Only on weekends
  correctAnswerIndex: 0
  explanation: Receiving money never requires entering your UPI PIN or scanning someone's payment QR.
  conceptTag: upi-safety
- prompt: >-
    True or false: Reading the exact words 'Paying / Debiting' on screen before typing a PIN stops
    collect-request scams.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: Pausing for 3 seconds to read whether money is outgoing stops nearly all PIN scams.
  conceptTag: upi-safety
```

## Sources
- **RBI Ombudsman — Beware of UPI Collect Scams** — Reserve Bank of India (RBI Educational Attribution, retrieved 2026-12-11): https://rbi.org.in/financialeducation/Home.aspx
