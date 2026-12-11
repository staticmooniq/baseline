---
id: bi-instant-loan-app-scam
track: banking-insurance
module: loans-and-emis
order: 4
title: 'Spot the scam: unauthorized instant loan apps'
summary: Recognize predatory 7-day loan apps that demand phone contacts access and harass borrowers.
estimatedMinutes: 4
difficulty: starter
lessonType: spot_the_scam
prerequisites: []
tags:
  - scam
  - digital-lending
  - india-first
glossaryTerms:
  - apr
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
  messageSender: Sideloaded APK / Ad 'FastCash 5Min Loan'
  messageText: >-
    Get ₹15,000 in 3 minutes! Download our special APK link. Allow full Contacts, Photos & Gallery
    permissions. Repay ₹19,500 in 7 days!
  redFlags:
    - Demands Contacts and Photo Gallery permissions unrelated to credit assessment
    - Distributed via private APK links outside official app stores & RBI-regulated lender lists
    - Asks for ₹19,500 back on ₹15,000 in just 7 days (over 1,500% annualized rate!)
sources:
  - title: RBI Advisory — Caution Against Unauthorized Digital Lending Apps
    publisher: Reserve Bank of India
    url: https://rbi.org.in/financialeducation/Home.aspx
    licence: RBI Educational Attribution
    retrievedOn: '2026-12-11'
---

## Hook
A popup ad promises ₹15,000 in 3 minutes — why does it demand access to your family photo gallery?

## Plain explanation
Predatory unapproved apps skip real credit checks and weaponize your contacts list and photos for blackmail, while charging illegal 30% fees for a 7-day cycle.

Legitimate regulated lenders ALWAYS display their registered NBFC/Bank partner name clearly and NEVER ask for photo galleries or phone contact lists.

## Real-life example
Safety check: Always check if a digital lending app discloses a regulated RBI-registered bank/NBFC partner and clear Key Fact Statement (KFS) APR before tapping Agree.

## Try it
Examine the three warning signs in the interactive scam alert above.

## Common mistake
Granting 'Allow All' app permissions blindly during urgent cash pressure.

## Quick check
```yaml
- prompt: What permission demand immediately signals a dangerous unapproved loan app?
  type: multiple_choice
  options:
    - Requiring full access to your personal phone Contacts and Photo Gallery
    - Showing an itemized Key Fact Statement of fees
    - Requiring standard PAN/KYC verification
  correctAnswerIndex: 0
  explanation: Contacts and photo access are abused for extortion; regulated lenders forbid scraping contacts.
  conceptTag: loan-safety
- prompt: >-
    True or false: Legitimate Indian lenders provide a Key Fact Statement showing clear all-in annual interest
    before disbursement.
  type: true_false
  options:
    - 'True'
    - 'False'
  correctAnswerIndex: 0
  explanation: RBI digital lending rules mandate transparent Key Fact Statements naming the regulated entity.
  conceptTag: loan-safety
```

## Sources
- **RBI Advisory — Caution Against Unauthorized Digital Lending Apps** — Reserve Bank of India (RBI Educational Attribution, retrieved 2026-12-11): https://rbi.org.in/financialeducation/Home.aspx
