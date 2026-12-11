---
id: bi-kyc-phishing-story
track: banking-insurance
module: upi-and-digital-rails
order: 4
title: What would you do? The 'Your bank account will freeze tonight' SMS
summary: Respond calmly when fake urgent messages mimic your exact bank name.
estimatedMinutes: 4
difficulty: starter
lessonType: scenario
prerequisites: []
tags:
  - phishing
  - security
  - banking
glossaryTerms:
  - kyc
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
  scenarioTitle: 'An SMS reads: ''Dear Customer, KYC expired. Account suspended in 2 hrs. Click bit.ly/bank-kyc-update'''
  choices:
    - label: Ignore the link, open your official banking app independently to verify
      outcome: Account is completely fine — clicking official apps rather than SMS URLs stops phishing cold.
      tone: gain
    - label: Click the shortened link and enter net-banking password plus OTP fast
      outcome: Lookalike webpage harvests your login and OTP immediately to drain savings.
      tone: loss
sources:
  - title: RBI Be(A)ware — Booklet on Modus Operandi of Financial Frauds
    publisher: Reserve Bank of India
    url: https://rbi.org.in/financialeducation/Home.aspx
    licence: RBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
Scammers spoof bank headers and count on fear forcing you to tap before thinking.

## Plain explanation
Phishing uses lookalike links (`bit.ly/...` or `bank-update-kyc.xyz`) that mimic your bank's colors and ask for passwords and OTPs.

**Never tap login links sent inside SMS or WhatsApp warnings.** Open the bank's official app icon directly from your home screen to see if any real alert exists.

## Real-life example
Fictional scenario: Seeing 'Account suspended tonight!' scares Rohan briefly, until he notices the `bit.ly` link instead of his bank's `.in`/`.bank.in` app — he closes the message and confirms inside his real banking app.

## Try it
Test both paths inside the scenario choice box above.

## Common mistake
Checking only whether the message logo looks authentic rather than checking the actual URL domain.

## Quick check
```yaml
- prompt: When an SMS warns your bank KYC expires in 2 hours with a shortened link, what is the safest step?
  type: multiple_choice
  options:
    - Close the SMS and open your bank's official app or call the official number from your card
    - Click the link quickly and enter your OTP before the timer hits zero
    - Forward the link to friends
  correctAnswerIndex: 0
  explanation: Never use login links sent inside unexpected alerts; verify independently inside your real app.
  conceptTag: phishing
- prompt: >-
    True or false: Legitimate banks lock accounts within 2 hours solely through random URL-shortener SMS
    blasts.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 1
  explanation: Fake urgency timers are standard phishing manipulation.
  conceptTag: phishing
```

## Sources
- **RBI Be(A)ware — Booklet on Modus Operandi of Financial Frauds** — Reserve Bank of India (RBI Educational Attribution, retrieved 2026-12-11): https://rbi.org.in/financialeducation/Home.aspx
