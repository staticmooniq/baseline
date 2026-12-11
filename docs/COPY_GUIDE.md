# Copy & Plain-Language Guide

> Audience: A smart 16-year-old with zero finance or tech background. Secondary: commerce and finance students wanting a clear, hands-on lab.

---

## 1. Voice & Writing Rules

1. **Plain first, technical second**: Always lead with everyday language. Introduce the formal finance term gently in parentheses or inside a `"What does this mean?"` tooltip.
2. **Explain before naming**: In lessons, give a real-life example in simple words *before* using the formal term.
3. **Sentence case everywhere**: Write `"Place order"`, `"How your portfolio looks"`, `"My ideal portfolio"`. Never shout in ALL CAPS or over-capitalize headings.
4. **Short, direct sentences**: Cut filler phrases like *"Unlock the power of"*, *"Revolutionize your journey"*, *"Seamless experience"*, *"Cutting-edge"*, *"Empower your wealth"*.
5. **Friendly, actionable states**: Every error, empty, loading, and success message tells the user what happened and what to do next.
6. **Zero emojis**: Never use emojis as icons, bullets, or decoration. Use crisp Lucide icons sparingly.
7. **Zero false promises**: Never imply real money, guaranteed returns, or personalized financial advice.

---

## 2. Banned Tech & Developer Words

Never display these words in user-facing UI, errors, tooltips, or emails/notifications:

| Never show this | Show this instead |
| :--- | :--- |
| `API` / `endpoint` / `server error (500)` | `"Something went wrong on our side. Try again in a moment."` |
| `Session expired (401)` / `JWT` / `token` | `"You were signed out for your safety. Sign back in to continue."` |
| `Rate limit` / `429` | `"Slow down for a moment — try again in a few seconds."` |
| `Cache` / `stale cache` / `sync failed` | `"Using slightly older market prices right now."` |
| `Invalid input` / `Validation failed` / `null` / `NaN` | Specific, friendly instruction (e.g., `"Enter a quantity above zero."`, `"Pick a valid price."`) |
| `Database` / `Prisma` / `timeout` | `"We couldn't save that just now. Please try again."` |
| `Idempotency` / `payload` | Never mentioned to users; handled silently behind the scenes. |

---

## 3. Preferred Plain Labels & Finance Glossary

| Plain Label (Shown First) | Formal Term (Secondary / Tooltip) | Plain-Language Tooltip Summary |
| :--- | :--- | :--- |
| **Buy/sell now** | Market order | Buys or sells right away at the best price available right now. |
| **Buy/sell at my price** / **Price you want** | Limit order | Only buys or sells if the price reaches the exact limit you pick. |
| **Safety exit** | Stop-loss | Automatically closes your trade if the price drops to a level you set, to cap your loss. |
| **Take profit** | Take-profit order | Automatically locks in your gain when the price rises to your target. |
| **Biggest drop from your peak** | Max drawdown | The largest fall your portfolio had from its highest point to a low point. |
| **Ups and downs** | Volatility | How bumpy the ride is — how sharply a price swings up and down. |
| **Return for the risk you took** | Sharpe ratio | Shows whether your gains came from smart balance or from taking huge risks. |
| **Spread across different things** | Diversification | Not putting all your eggs in one basket, so one bad day doesn't hurt everything. |
| **Tiny trading cost** | Brokerage fee | The small simulated fee charged when a trade goes through, just like real brokers charge. |
| **Small price shift** | Slippage | The slight difference between the price you saw and the final fill price when trading fast. |
| **Price compared to profit** | P/E ratio | How many years of current company profit it would take to match the share price. |
| **Profit per share** | EPS | Total company profit divided among all its shares. |
| **How well it uses owner money** | ROE | How much profit a company makes using the money invested by its owners. |
| **Smooth average price** | SMA | Averages recent prices to make the overall trend direction calmer and easier to spot. |
| **Hot or cold meter** | RSI | Scores recent price surges vs drops from 0 to 100. |
| **Gently resetting your mix** | Rebalancing | Adjusting holdings back toward your planned target percentages. |
| **Steady monthly investing** | SIP | Putting a fixed amount in every month regardless of short-term dips or highs. |
| **Your measuring stick** | Benchmark | A broad Indian market index like Nifty 50 or BSE Sensex to check progress against. |
| **Bundle of investments** | ETF / Mutual fund | One item you can buy that quietly spreads your money across dozens or hundreds of companies. |
| **Loan to a company or government** | Bond | You lend money for a set time and receive steady interest payments back. |
| **Growing on top of growth** | Compounding | When your past gains also start earning their own gains over time. |
| **Rising cost of everyday things** | Inflation | Why the same ₹100 or \$100 buys a little less next year than it does today. |
| **Borrowing to boost size** *(Locked)* | Leverage | Trading a larger amount than the cash you put in — gains and losses both multiply. |
| **Betting on a price drop** *(Locked)* | Short selling | Selling a borrowed share first to buy it back cheaper later — risky if prices climb. |

---

## 4. Exact Required Copy Strings

- **Global Educational Disclaimer** (Onboarding, Trading, Portfolio Analytics, Portfolio Studio, Tutor responses):
  > `Educational simulation only. Not investment advice.`
- **Portfolio Studio CTA**:
  - Headline: `Skip the guesswork. We'll build it for you.`
  - Supporting line: `Tell us what you want. Our team designs a portfolio around you.`
- **Portfolio Studio Price Placeholder**:
  > `Price shown at launch`
- **Portfolio Studio Payment Stub Modal**:
  > `Payments are under development. We're working on it and this will be live soon.`
  - Primary dismiss button: `Got it`
  - Optional toggle: `Notify me when it's live`

---

## 5. Microcopy Examples (Good vs Bad)

- **Empty portfolio**:
  - *Bad*: `No holdings found in database.`
  - *Good*: `Your portfolio is all cash right now. Pick a company or fund in Trade to make your first simulated investment.`
- **Market closed waiting order**:
  - *Bad*: `Order queued: EXCHANGE_CLOSED (NSE).`
  - *Good*: `The NSE market is closed right now. Your order is waiting and will go through when trading opens, or you can switch to practice hours to test it now.`
- **Insufficient balance**:
  - *Bad*: `ERR_INSUFFICIENT_MARGIN: cashBalanceMinor < requiredTotal.`
  - *Good*: `You need ₹2,400 more in virtual cash for this order. Try a smaller quantity or check your open waiting orders.`
- **Price moved slightly**:
  - *Bad*: `Slippage tolerance exceeded.`
  - *Good*: `That price moved a little while you were reviewing. Want to continue at the updated price?`
