# Sources, Licences, and Attribution Registry

> **Zero Scraping · Original Explanations Only**
> Baseline never scrapes external websites at runtime and never reproduces copyrighted text, examples, imagery, or quiz questions.

Every lesson and glossary definition stored in `/content` and PostgreSQL carries mandatory structured attribution (`title`, `publisher`, `url`, `licence`, `retrievedOn`, and `adaptationNote` where applicable). The automated validator (`npm run content:validate`) and Admin approval workflow block publishing any lesson with missing sources or an unpermitted licence.

---

## 1. Permitted Licences Allowlist

Enforced in [`src/lib/content/validator.ts`](../src/lib/content/validator.ts):

- `Public Domain (US Government)` / `Public Domain`
- `CC BY 4.0` / `CC BY 3.0`
- `CC BY-SA 4.0` / `CC BY-SA 3.0` / `Wikimedia CC BY-SA 4.0`
- `RBI Educational Attribution`
- `SEBI Educational Attribution`
- `NSE / BSE Educational Attribution`

---

## 2. Primary Source Catalogue (Seeded Library)

| Source Title | Publisher | Licence | Share-Alike Obligation | Tracks Using Source |
| :--- | :--- | :--- | :--- | :--- |
| **Principles of Finance** (Chapters 1, 5, 7, 10) | OpenStax (Rice University) | `CC BY 4.0` | Attributed (`adaptationNote` where adapted; original beginner phrasing throughout) | `money-basics`, `banking-insurance`, `markets-101`, `reading-companies`, `smart-strategy-risk` |
| **Saving & Investing Basics / Compound Interest / Orders Glossary** | Investor.gov (U.S. SEC) | `Public Domain (US Government)` | None (public domain; credit preserved) | `money-basics`, `markets-101`, `smart-strategy-risk`, `building-portfolios`, `trading-practice` |
| **Financial Literacy & Depositor Education** (`Home`, `DICGC`, `UPI Collect Advisory`, `Digital Transactions`) | Reserve Bank of India (RBI) | `RBI Educational Attribution` | Attributed within RBI educational fair-use terms | `money-basics`, `banking-insurance`, `fintech-today`, `economy-explained` |
| **SEBI Investor Education & Market Awareness** | Securities and Exchange Board of India (SEBI) | `SEBI Educational Attribution` | Attributed within SEBI investor-awareness terms | `markets-101`, `scams-and-safety`, `careers-next-steps` |
| **NSE & BSE Public Investor Education** | NSE / BSE | `NSE / BSE Educational Attribution` | Attributed; market mechanics summarized originally | `markets-101` |
| **Open Encyclopedia Articles** (Candlesticks, Loss Aversion, Financial Crisis 2007–2008, Overconfidence, Insurance Basics, Sovereign Gold Bonds, IPO) | Wikipedia Contributors | `CC BY-SA 4.0` | **Yes — Share-Alike tracked** (`shareAlikeRequired: true` stored in `ContentSource` and surfaced on lesson footer & `/credits`) | `banking-insurance`, `markets-101`, `reading-charts`, `smart-strategy-risk` |

---

## 3. Share-Alike (`CC BY-SA 4.0`) Compliance Rules

Whenever a lesson or glossary entry cites a Wikimedia / Wikipedia `CC BY-SA 4.0` source:
1. `ContentSource.shareAlikeRequired` is stored as `true` in PostgreSQL.
2. The lesson footer renders `"Share-alike applies"` alongside the publisher link and licence tag.
3. The site-wide [`/credits`](/credits) page explicitly lists every `CC BY-SA 4.0` source with outbound links to the original page and licence terms.
4. Derived educational explanations of those specific concepts retain permissive educational share-alike notice in [`LessonSource.adaptationNote`](../prisma/schema.prisma).

---

## 4. Topic-Reference-Only Material (Never Copied)

Sources such as Zerodha Varsity, Investopedia, and non-commercial portals (e.g., Khan Academy) may be consulted strictly as **topic sequence references** to verify syllabus completeness. Their prose, numerical scenarios, diagrams, and quiz items are **never copied or lightly paraphrased**.

---

## 5. Time-Sensitive Numbers Policy

Rates, fee schedules, tax limits, or regulatory rules change periodically. Lessons avoid locking brittle figures as permanent facts and clearly pair illustrative Indian rupee (INR) or US dollar (USD) scenarios with `"Figures are illustrative examples"` or `"Check official RBI/SEBI/government circulars for current limits."`
