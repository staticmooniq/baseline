# idkStock — Live Demo Walkthrough Script (~5 Minutes)

> Target audience: Investors, commerce/finance faculty, and engineering reviewers.  
> Setup requirement: Zero third-party API keys (`MARKET_DATA_PROVIDER=mock`, `TUTOR_LLM_ENABLED=false`). Start PostgreSQL, run `npm run db:seed && npm run content:import`, run `npm run dev` (or `npm run start`), and open `http://localhost:3000`.

---

## 0:00–0:45 — Landing Page & Zero-Jargon Design Direction
1. Open `/` in dark mode (`#0b0c0e` canvas, Cobalt accent `#3b82f6`). Highlight the subtle signature SVG chart drawing across the hero and the sticky top scroll-progress hairline.
2. Scroll smoothly down:
   - Point out the **3-step Core Loop** vertical timeline spine lighting up in sequence as you scroll.
   - Scroll slowly through **"See why time matters more than guessing the market"** — watch the 20-year compounding curve vs. idle-cash inflation comparison scrub in real time (`₹10,000 -> ₹67,275` vs. `₹3,118`).
   - Toggle **Light mode** briefly in the top header to demonstrate equal alabaster polish, then toggle back to Dark mode.

## 0:45–1:40 — Onboarding, Learning Engine & Context-Aware Tutor
1. Click **Sign in** and enter seeded learner credentials (`learner@idkstock.demo` / `LearnSafe123!`) — or walk a quick new user through `/auth/signup` -> `/onboarding` (plain-language risk profile, INR `₹10,00,000` start).
2. Open **Learn** -> *Foundations* -> *What money really does*:
   - Point out the sticky **Lesson + Reading Scroll Progress Bar** (`% read`) and the real-life **Movie Ticket** explanation preceding the word *inflation*.
   - Move the **Interactive Inflation Slider**, scroll down to **Lesson discussion**, and show peer Q&A + **Report** button.
3. Click **Ask Study Guide** to open the frosted drawer:
   - Ask *"Should I buy RELIANCE.NS today?"* -> point out the calm non-advice guardrail + disclaimer (`"Educational simulation only. Not investment advice."`).
   - Tap *"Review my portfolio health"* -> show real portfolio numbers summarized in plain English at `$0/month` rule-based cost.

## 1:40–2:35 — Paper Trading Simulator & Quiz-Based Unlock Gates
1. Open **Trade**:
   - Point out the live ticking sidebar, `"What does this mean?"` indicator helpers (`Smooth average price`, `Hot or cold meter`), and candlestick/line chart.
   - Click **Short** (`Bet on drop`) or **2x · Practice margin** -> show the educational lock gate (*"Pass the Strategy and Risk final quiz (70%+) to unlock shorting"* with a direct link to the course).
   - Search `NIFTY-OPT-SIM` -> demonstrate server-and-client gated advanced trackers.
   - Switch back to `NIFTYBEES.NS`, select **Safety exit** (`Stop-loss`) or **Buy/sell now**, add a quick reason + confidence slider (`3/5`) for the **Trade Journal**, and place a simulated order.

## 2:35–3:30 — Portfolio Health & Portfolio Studio ("Ideal vs Mine" + Payment Stub)
1. Open **Portfolio**: show animated allocation ring, **Nifty 50 / BSE Sensex** benchmark chart, plain-language health checks (*"Biggest drop from your peak"*, *"Spread across different things"*), **Rebalancing helper**, and **Monthly investing (SIP)** calculator.
2. Open **Studio**:
   - Step through **My ideal portfolio** (drag-to-allocate sliders, `"how would you feel if ₹1,00,000 became ₹80,000?"`) and show **Compare with mine** side-by-side gap breakdown.
   - Click **Build it for me** (*"Skip the guesswork. We'll build it for you."*) -> **Review request** (`"Price shown at launch"`) -> **Pay and request**.
   - Show the required frosted payment stub modal: `"Payments are under development. We're working on it and this will be live soon."` + **"Notify me when it's live"** saved under **My requests** (`Waiting for payment`).

## 3:30–4:30 — Historical Crash Scenarios, Leaderboards & Admin Operations
1. Open **Challenges**: start or step through **2008 Global Market Shock (India Replay)** (`12` frozen INR checkpoints) and show **Weekly challenge** ranked by return for the risk taken (`Risk-adjusted score`).
2. Open **Community**: show Global / Friends / College standings (`Ananya Verma`, `Rohan Kulkarni`) and opt-in **Public learners** follow toggle.
3. Sign out and sign in as admin (`admin@idkstock.demo` / `AdminIdkStock123!`), open **Admin**:
   - Show live KPIs (`Signups`, `Notify me`, `Open reports`), filter the **Portfolio Request Inbox**, review the **Review & CMS** track-by-track draft approval queue and **About & reports**.
