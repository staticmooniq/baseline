import { PrismaClient, QuestionType, SkillLevel } from "@prisma/client";

export async function seedPhase2(prisma: PrismaClient) {
  // 1. Extra glossary terms for Courses 3–6
  const extraTerms = [
    {
      slug: "eps",
      term: "EPS (Earnings Per Share)",
      plainLabel: "Profit per share",
      shortExplanation:
        "Takes a company's total yearly profit and divides it equally across every share.",
      exampleText:
        "If a business makes ₹1,000 crore profit and has 100 crore shares, profit per share is ₹10.",
      category: "Analysis",
      relatedLessonSlug: "reading-financial-statements",
    },
    {
      slug: "roe",
      term: "ROE (Return on Equity)",
      plainLabel: "How well it uses owner money",
      shortExplanation:
        "Shows how much profit a company earns each year for every ₹100 or $100 of owners' money inside the business.",
      exampleText:
        "An ROE of 18% means every ₹100 of shareholder capital generated ₹18 of profit that year.",
      category: "Analysis",
      relatedLessonSlug: "pe-eps-and-roe-explained",
    },
    {
      slug: "sma",
      term: "SMA (Simple Moving Average)",
      plainLabel: "Smooth average price",
      shortExplanation:
        "A rolling average of recent closing prices that smooths out daily zig-zags so the big trend is easier to see.",
      exampleText:
        "A 20-day smooth average shows the average closing price over the past 20 trading days.",
      category: "Analysis",
      relatedLessonSlug: "trend-lines-sma-ema",
    },
    {
      slug: "rsi",
      term: "RSI (Relative Strength Index)",
      plainLabel: "Hot or cold meter",
      shortExplanation:
        "Scores recent price jumps vs dips on a 0–100 scale to show if something moved fast recently.",
      exampleText:
        "Readings above 70 suggest rapid recent buying; readings below 30 suggest steep recent selling.",
      category: "Analysis",
      relatedLessonSlug: "momentum-rsi-macd-volume",
    },
    {
      slug: "position-sizing",
      term: "Position sizing",
      plainLabel: "How much to put in one trade",
      shortExplanation:
        "Deciding beforehand what fraction of your total portfolio goes into a single idea so one mistake cannot sink you.",
      exampleText:
        "Capping any single stock at 10% of your portfolio ensures a 20% dip only trims 2% overall.",
      category: "Strategy",
      relatedLessonSlug: "how-much-in-one-trade",
    },
    {
      slug: "rebalancing",
      term: "Rebalancing",
      plainLabel: "Gently resetting your mix",
      shortExplanation:
        "Trimming parts of your portfolio that grew larger than planned and adding to parts that fell behind, bringing you back to your target mix.",
      exampleText:
        "If stocks grew from 60% to 75% of your portfolio, rebalancing shifts a bit back to bonds or cash.",
      category: "Portfolios",
      relatedLessonSlug: "rebalancing-back-to-plan",
    },
    {
      slug: "sip",
      term: "SIP (Systematic Investment Plan)",
      plainLabel: "Steady monthly investing",
      shortExplanation:
        "Automatically investing a fixed comfortable amount every month regardless of whether prices feel high or low.",
      exampleText:
        "Putting ₹3,000 on the 5th of every month buys more units when prices dip and fewer when prices are pricey.",
      category: "Portfolios",
      relatedLessonSlug: "sips-and-taxes-made-simple",
    },
    {
      slug: "benchmark",
      term: "Benchmark",
      plainLabel: "Your measuring stick",
      shortExplanation:
        "A broad Indian market index like Nifty 50 or BSE Sensex used to check if your portfolio is keeping pace with the wider market.",
      exampleText:
        "If your stocks gained 6% while Nifty 50 gained 12%, you fell behind the measuring stick despite making money.",
      category: "Portfolios",
      relatedLessonSlug: "benchmarks-and-drawdowns",
    },
    {
      slug: "robo-advisor",
      term: "Robo-advisor",
      plainLabel: "Automated portfolio helper",
      shortExplanation:
        "Software that asks about your goals and comfort with bumps, then suggests and rebalances an index portfolio automatically.",
      exampleText:
        "You answer five questions and it maintains an 80% ETF / 20% bond mix without daily work.",
      category: "FinTech",
      relatedLessonSlug: "upi-and-robo-advisors",
    },
    {
      slug: "blockchain",
      term: "Blockchain",
      plainLabel: "Shared tamper-evident ledger",
      shortExplanation:
        "A digital record book copied across many computers so past entries cannot be quietly erased or faked.",
      exampleText:
        "Instead of one bank keeping the list of who owns what, thousands of nodes verify new blocks together.",
      category: "FinTech",
      relatedLessonSlug: "blockchain-and-ai-in-finance",
    },
  ];

  for (const t of extraTerms) {
    await prisma.glossaryTerm.upsert({
      where: { slug: t.slug },
      update: t,
      create: t,
    });
  }

  // 2. Phase 2 Badges
  const extraBadges = [
    {
      slug: "first-profit",
      title: "First profit closed",
      description: "Closed a simulated position with a net virtual gain.",
      iconName: "TrendingUp",
      category: "trading",
      criteriaJson: { profitableTrades: 1 },
    },
    {
      slug: "blueprint-builder",
      title: "Portfolio designer",
      description: "Created your first Ideal Portfolio Blueprint in Portfolio Studio.",
      iconName: "Compass",
      category: "studio",
      criteriaJson: { blueprintsCreated: 1 },
    },
    {
      slug: "well-spread",
      title: "Well spread out",
      description: "Built a simulated portfolio with a diversification score of 65 or higher.",
      iconName: "PieChart",
      category: "portfolio",
      criteriaJson: { diversificationScore: 65 },
    },
    {
      slug: "seven-day-streak",
      title: "7-day learner",
      description: "Kept a 7-day learning streak active.",
      iconName: "Flame",
      category: "learning",
      criteriaJson: { streakDays: 7 },
    },
  ];

  for (const b of extraBadges) {
    await prisma.badge.upsert({
      where: { slug: b.slug },
      update: b,
      create: b,
    });
  }

  // Helper functions
  async function upsertCourseWithModules(spec: {
    slug: string;
    title: string;
    subtitle: string;
    description: string;
    orderIndex: number;
    difficulty: SkillLevel;
    estimatedMinutes: number;
    modules: Array<{
      title: string;
      description: string;
      lessons: Array<{
        slug: string;
        title: string;
        summary: string;
        estimatedMinutes: number;
        xpReward: number;
        practiceInstrumentSymbol: string;
        practicePrompt: string;
        keyTakeaways: string[];
        sections: Array<{ heading: string; body: string }>;
      }>;
    }>;
    quiz: {
      title: string;
      description: string;
      questions: Array<{
        type: QuestionType;
        prompt: string;
        options: string[];
        correctAnswerIndex: number;
        explanation: string;
      }>;
    };
  }) {
    const course = await prisma.course.upsert({
      where: { slug: spec.slug },
      update: {
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        orderIndex: spec.orderIndex,
        difficulty: spec.difficulty,
        estimatedMinutes: spec.estimatedMinutes,
        status: "PUBLISHED",
        isOutlineOnly: false,
      },
      create: {
        slug: spec.slug,
        title: spec.title,
        subtitle: spec.subtitle,
        description: spec.description,
        orderIndex: spec.orderIndex,
        difficulty: spec.difficulty,
        estimatedMinutes: spec.estimatedMinutes,
        status: "PUBLISHED",
        isOutlineOnly: false,
      },
    });

    for (let mIdx = 0; mIdx < spec.modules.length; mIdx++) {
      const mSpec = spec.modules[mIdx]!;
      let mod = await prisma.module.findFirst({
        where: { courseId: course.id, orderIndex: mIdx + 1 },
      });
      if (!mod) {
        mod = await prisma.module.create({
          data: {
            courseId: course.id,
            orderIndex: mIdx + 1,
            title: mSpec.title,
            description: mSpec.description,
          },
        });
      } else {
        mod = await prisma.module.update({
          where: { id: mod.id },
          data: { title: mSpec.title, description: mSpec.description },
        });
      }

      for (let lIdx = 0; lIdx < mSpec.lessons.length; lIdx++) {
        const lSpec = mSpec.lessons[lIdx]!;
        await prisma.lesson.upsert({
          where: { slug: lSpec.slug },
          update: {
            moduleId: mod.id,
            title: lSpec.title,
            summary: lSpec.summary,
            contentJson: { sections: lSpec.sections },
            keyTakeaways: lSpec.keyTakeaways,
            practiceInstrumentSymbol: lSpec.practiceInstrumentSymbol,
            practiceScenarioJson: { prompt: lSpec.practicePrompt },
            estimatedMinutes: lSpec.estimatedMinutes,
            orderIndex: lIdx + 1,
            xpReward: lSpec.xpReward,
            status: "PUBLISHED",
          },
          create: {
            moduleId: mod.id,
            slug: lSpec.slug,
            title: lSpec.title,
            summary: lSpec.summary,
            contentJson: { sections: lSpec.sections },
            keyTakeaways: lSpec.keyTakeaways,
            practiceInstrumentSymbol: lSpec.practiceInstrumentSymbol,
            practiceScenarioJson: { prompt: lSpec.practicePrompt },
            estimatedMinutes: lSpec.estimatedMinutes,
            orderIndex: lIdx + 1,
            xpReward: lSpec.xpReward,
            status: "PUBLISHED",
          },
        });
      }
    }

    let quiz = await prisma.quiz.findFirst({
      where: { courseId: course.id, isCourseFinal: true },
    });
    if (!quiz) {
      quiz = await prisma.quiz.create({
        data: {
          courseId: course.id,
          title: spec.quiz.title,
          description: spec.quiz.description,
          passPercentage: 70,
          isCourseFinal: true,
        },
      });
    } else {
      await prisma.quiz.update({
        where: { id: quiz.id },
        data: { title: spec.quiz.title, description: spec.quiz.description },
      });
    }

    const qCount = await prisma.question.count({ where: { quizId: quiz.id } });
    if (qCount === 0) {
      for (let i = 0; i < spec.quiz.questions.length; i++) {
        const q = spec.quiz.questions[i]!;
        await prisma.question.create({
          data: {
            quizId: quiz.id,
            type: q.type,
            prompt: q.prompt,
            optionsJson: q.options,
            correctAnswerIndex: q.correctAnswerIndex,
            explanation: q.explanation,
            orderIndex: i + 1,
          },
        });
      }
    }
  }

  // --------------------------------------------------------------------------
  // COURSE 3: Analysis
  // --------------------------------------------------------------------------
  await upsertCourseWithModules({
    slug: "analysis",
    title: "Analysis: Reading company numbers and charts",
    subtitle:
      "Make sense of profit reports, P/E ratios, candlesticks, trends, and momentum indicators.",
    description:
      "Learn how to check whether a business is healthy on paper and how to read price charts without getting lost in squiggly lines.",
    orderIndex: 3,
    difficulty: SkillLevel.SOME_KNOWLEDGE,
    estimatedMinutes: 50,
    modules: [
      {
        title: "Reading a company's numbers",
        description:
          "Sales vs actual profit, cash flow, P/E, EPS, and ROE explained with everyday shops.",
        lessons: [
          {
            slug: "reading-financial-statements",
            title: "Sales vs real profit: reading a business report card",
            summary:
              "Why a busy shop with huge sales can still run out of cash — and the three numbers that matter.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "TCS.NS",
            practicePrompt: "Inspect TCS.NS stats and see how steady software margins look.",
            keyTakeaways: [
              "Revenue (sales) is all money coming in; profit is what actually remains after rent, salaries, and taxes.",
              "The balance sheet shows what a business owns vs what it owes in debt.",
              "Consistent positive cash flow tells you real money is reaching the bank, not just paper promises.",
            ],
            sections: [
              {
                heading: "The busy café puzzle",
                body: "Imagine a neighborhood café packed every morning, taking ₹10 lakh in sales each month. Sounds unstoppable — until you learn rent, coffee beans, and staff cost ₹10.5 lakh! High sales don't automatically mean a healthy business. Every quarter, public companies publish three simple report cards: what came in and went out (income statement), what they own vs owe (balance sheet), and real cash moving in (cash flow).",
              },
              {
                heading: "Profit per share (EPS)",
                body: "To compare small and giant companies fairly, divide total yearly profit by total shares. That gives profit per share (EPS). Watching whether profit per share grows steadily over 3–5 years tells you far more than one exciting headline.",
              },
            ],
          },
          {
            slug: "pe-eps-and-roe-explained",
            title: "Price compared to profit (P/E) and owner return (ROE)",
            summary:
              "How to check if a stock price feels expensive compared with the profit it earns.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "HDFCBANK.NS",
            practicePrompt:
              "Compare HDFCBANK.NS's price-to-profit ratio against IT leaders like TCS.NS and INFY.NS.",
            keyTakeaways: [
              "P/E (Price compared to profit) tells you how many years of today's profit match the current share price.",
              "A low P/E isn't always cheap if the business is shrinking; a higher P/E often reflects rapid expected growth.",
              "ROE (Return on Equity) shows how efficiently management turns owners' money into new profits.",
            ],
            sections: [
              {
                heading: "Buying a lemonade stand",
                body: "Suppose a stand makes ₹1,000 profit a year and the owner wants ₹10,000 to sell it to you. You are paying 10 years of current profit — a P/E ratio of 10. If another stand makes ₹1,000 today but is opening three new branches next year, buyers might happily pay ₹30,000 (a P/E of 30) because they expect profit to triple soon.",
              },
              {
                heading: "How well it uses owner money (ROE)",
                body: "Return on Equity (ROE) checks how much profit a company earns from the capital owners left inside the company. Consistently scoring 15%+ ROE without piling on risky debt is often a sign of a durable, well-run business.",
              },
            ],
          },
          {
            slug: "comparing-companies-fairly",
            title: "Why you never compare a bank's numbers to a chipmaker",
            summary:
              "Context matters: compare businesses inside the same industry before jumping to conclusions.",
            estimatedMinutes: 6,
            xpReward: 25,
            practiceInstrumentSymbol: "TCS.NS",
            practicePrompt: "Compare TCS.NS and INFY.NS side by side on the Trade quote view.",
            keyTakeaways: [
              "A ₹500 share isn't 'cheaper' than a ₹4,000 share — share count varies wildly between companies.",
              "Always compare valuation ratios against competitors in the same sector.",
              "Debt matters far less for healthy utilities than for seasonal startups.",
            ],
            sections: [
              {
                heading: "The pizza slice trap",
                body: "One beginner mistake is thinking a ₹100 stock is 'cheap' and a ₹4,000 stock is 'expensive'. That's like thinking a pizza cut into 16 small slices is cheaper than the exact same pizza cut into 4 large slices! Look at total company value and profit per share rather than raw sticker price.",
              },
            ],
          },
        ],
      },
      {
        title: "Reading charts and indicators",
        description:
          "Candlesticks, support/resistance, SMA, EMA, RSI, MACD, and volume made practical.",
        lessons: [
          {
            slug: "candlesticks-and-support-resistance",
            title: "Candlesticks, floors, and ceilings on a price chart",
            summary:
              "Decode green and red candle bars in 60 seconds and spot where buyers or sellers tend to step in.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "INFY.NS",
            practicePrompt:
              "Toggle between Candles and Line on INFY.NS and hover with the crosshair.",
            keyTakeaways: [
              "Each candlestick summarizes four numbers: open, high, low, and close for that time slice.",
              "A green candle means price finished higher than it opened; red means it finished lower.",
              "Support is a price zone where buyers repeatedly step in ('floor'); resistance is where sellers pause rallies ('ceiling').",
            ],
            sections: [
              {
                heading: "Reading one candle like a mini story",
                body: "A line chart only shows closing prices. A candlestick shows the full tug-of-war inside that day or hour. The solid rectangle ('body') stretches between where trading started and finished. The thin lines sticking out top and bottom ('wicks') mark the highest and lowest prices touched before the bell.",
              },
              {
                heading: "Floors and ceilings",
                body: "If a stock dips near ₹1,800 three times and bounces back up each time, traders notice buyers tend to show up around ₹1,800 — a rough price floor (support). Conversely, a level where rallies keep stalling acts like a temporary ceiling (resistance).",
              },
            ],
          },
          {
            slug: "trend-lines-sma-ema",
            title: "Trends, smooth averages (SMA), and fast trend lines (EMA)",
            summary:
              "How moving averages filter daily noise so you can tell an uptrend from a bumpy sideways drift.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "INFY.NS",
            practicePrompt:
              "Turn on 'Smooth average (SMA)' and 'Fast trend (EMA)' on INFY.NS's Trade chart.",
            keyTakeaways: [
              "An uptrend makes higher highs and higher lows over weeks; a downtrend slopes the opposite way.",
              "SMA (Simple Moving Average) averages the past N closes equally to show the calm underlying direction.",
              "EMA (Exponential Moving Average) reacts a bit quicker to recent price shifts.",
            ],
            sections: [
              {
                heading: "Looking past daily static",
                body: "Prices zig-zag every single day. Adding a 20-day Smooth Average (SMA 20) draws a gentle ribbon following the average recent price. When price sits calmly above a rising smooth average, momentum has been positive; when it slips below a falling average, sellers have had the upper hand.",
              },
            ],
          },
          {
            slug: "momentum-rsi-macd-volume",
            title: "Momentum meters (RSI, MACD) and trading activity (Volume)",
            summary:
              "Learn what speed and crowd activity tell you — and why no indicator predicts the future.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "TATAMOTORS.NS",
            practicePrompt:
              "Toggle RSI, MACD, and Volume on TATAMOTORS.NS in Trade and read their quick explainers.",
            keyTakeaways: [
              "RSI (0–100) measures whether recent moves stretched unusually fast up (>70) or down (<30).",
              "MACD tracks whether a fast average is pulling away from or converging back toward a slower average.",
              "Volume shows how many shares traded — big moves on heavy volume reflect broader participation.",
            ],
            sections: [
              {
                heading: "Speedometers, not crystal balls",
                body: "Think of RSI and MACD like a car's speedometer and tachometer: they describe how fast the market just moved, not a guarantee of where the road turns next. Always treat chart tools as clues to pair with solid business quality and clear risk limits.",
              },
            ],
          },
        ],
      },
    ],
    quiz: {
      title: "Analysis Mastery Check",
      description:
        "Test your skill reading company profit numbers, candlesticks, smooth averages, and momentum.",
      questions: [
        {
          type: "MULTIPLE_CHOICE",
          prompt: "What does a company's P/E ratio (price compared to profit) roughly tell you?",
          options: [
            "How many years of current yearly profit match today's share price",
            "How many employees work in the company",
            "The guaranteed dividend paid every month",
          ],
          correctAnswerIndex: 0,
          explanation: "P/E divides share price by yearly earnings per share (EPS).",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "On a candlestick bar, what do the thin lines sticking out top and bottom show?",
          options: [
            "Future predicted prices",
            "The highest and lowest prices reached during that time bar",
            "Brokerage fees charged",
          ],
          correctAnswerIndex: 1,
          explanation:
            "Candle wicks show the highest and lowest price points traded inside that bar.",
        },
        {
          type: "TRUE_FALSE",
          prompt:
            "True or False: A ₹200 share is automatically a better bargain than a ₹2,000 share.",
          options: ["True", "False"],
          correctAnswerIndex: 1,
          explanation:
            "False! Share price depends on how many slices the company was divided into — compare P/E and business earnings instead.",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "Why do beginners overlay a Smooth Average (SMA) on a price chart?",
          options: [
            "To hide losses from their portfolio",
            "To smooth out daily noise and spot the broader trend direction",
            "To execute orders faster",
          ],
          correctAnswerIndex: 1,
          explanation:
            "Moving averages smooth daily zig-zags so the broader price direction stands out.",
        },
      ],
    },
  });

  // --------------------------------------------------------------------------
  // COURSE 4: Strategy and Risk
  // --------------------------------------------------------------------------
  await upsertCourseWithModules({
    slug: "strategy-and-risk",
    title: "Strategy and Risk: Protecting your downside",
    subtitle: "Spreading bets, trade sizing, safety exits, risk vs reward, and staying calm.",
    description:
      "Surviving rough weeks is the #1 skill in markets. Learn simple rules that keep small mistakes small.",
    orderIndex: 4,
    difficulty: SkillLevel.SOME_KNOWLEDGE,
    estimatedMinutes: 45,
    modules: [
      {
        title: "Spreading your bets and sizing trades",
        description: "Asset allocation, position sizing, and setting safety exits.",
        lessons: [
          {
            slug: "spreading-your-bets-allocation",
            title: "Spreading your bets: why one basket is never enough",
            summary:
              "How mixing stocks, bonds, gold, and cash protects your progress when one area tumbles.",
            estimatedMinutes: 6,
            xpReward: 30,
            practiceInstrumentSymbol: "GILT5YBEES.NS",
            practicePrompt:
              "Look at how GILT5YBEES.NS and GOLDBEES.NS behave gently compared with single stocks.",
            keyTakeaways: [
              "Diversification means owning pieces that don't all fall for the same reason at the same time.",
              "Asset allocation (your split between stocks, bonds, gold, and cash) drives most of your ride's bumpiness.",
              "True diversification spreads across sectors and asset types, not five nearly identical tech stocks.",
            ],
            sections: [
              {
                heading: "Owning umbrellas and sunglasses",
                body: "If you own an umbrella shop AND an ice-cream stand, sunny weekends boost ice cream while rainy weeks boost umbrellas. Together, your income stays steadier across every season. Mixing growth shares with steady bond bundles and a small gold cushion works the exact same way.",
              },
            ],
          },
          {
            slug: "how-much-in-one-trade",
            title: "How much to put in one trade (Position sizing)",
            summary:
              "A simple math rule showing why risking 50% on one idea is dangerous — and how pros size positions.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "ITC.NS",
            practicePrompt:
              "Try sizing a calm 5–10% simulated position in Trade instead of putting all virtual cash in one ticker.",
            keyTakeaways: [
              "A 50% drop needs a 100% gain just to get back to even.",
              "Keeping single stocks around 5–15% each prevents one surprise from hurting your whole plan.",
              "Broad index ETFs can safely take larger shares because diversification is already built inside.",
            ],
            sections: [
              {
                heading: "Why losses sting harder than gains",
                body: "If ₹1,00,000 drops by 50%, you have ₹50,000 left. To climb from ₹50,000 back to ₹1,00,000, you don't need +50% — you need +100%! That simple asymmetry is why protecting against big losses comes first, before chasing big wins.",
              },
            ],
          },
          {
            slug: "safety-exits-and-take-profit",
            title: "Safety exits (stop-loss) and locking in targets (take profit)",
            summary:
              "How automated exit rules protect beginners from freezing during a sudden drop.",
            estimatedMinutes: 7,
            xpReward: 35,
            practiceInstrumentSymbol: "RELIANCE.NS",
            practicePrompt:
              "Try setting a Safety Exit (stop-loss) order on a holding inside Trade.",
            keyTakeaways: [
              "A Safety Exit (stop-loss) automatically triggers a sell if the price drops to a level you chose beforehand.",
              "A Take Profit order sells when your price rises to a target you set.",
              "Decide your exit BEFORE emotions run high.",
            ],
            sections: [
              {
                heading: "A seatbelt for individual trades",
                body: "When a stock you bought drops 5%, it's tempting to think 'I'll wait for it to bounce back.' Then it drops 25%, and now you feel stuck. Setting a Safety Exit beforehand acts like a seatbelt — stepping out calmly at a planned loss so your remaining cash lives to invest another day.",
              },
            ],
          },
        ],
      },
      {
        title: "Risk vs reward and trading psychology",
        description: "Why the mind makes investing harder than math — and how a journal fixes it.",
        lessons: [
          {
            slug: "risk-reward-asymmetry",
            title: "Risk vs reward: picking trades where the upside outweighs the downside",
            summary:
              "You don't need to be right every time if your winners are calmly bigger than your capped losers.",
            estimatedMinutes: 6,
            xpReward: 30,
            practiceInstrumentSymbol: "SUNPHARMA.NS",
            practicePrompt: "Plan both an entry price and a safety exit level on SUNPHARMA.NS.",
            keyTakeaways: [
              "Before buying, compare how much you could lose to your safety exit against your realistic upside.",
              "Aiming for at least 2 units of upside for every 1 unit of planned risk gives breathing room even when wrong half the time.",
            ],
            sections: [
              {
                heading: "Two-to-one thinking",
                body: "If you risk ₹1,000 (via a safety exit) to target a ₹2,500 upside, you can be wrong half the time and still finish ahead over many trades. Never risk ₹5,000 just hoping to scrape ₹500.",
              },
            ],
          },
          {
            slug: "avoiding-fomo-and-panic",
            title: "FOMO, panic selling, and why the crowd tricks our brains",
            summary:
              "Why humans naturally want to buy after huge rallies and sell at the very bottom — and how to pause.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "BTC-SIM",
            practicePrompt:
              "Observe fast price swings on BTC-SIM and practice writing your reason before clicking.",
            keyTakeaways: [
              "Fear of missing out (FOMO) lures people into buying right after a huge surge.",
              "Panic makes people sell at lows just when long-term prices become attractive.",
              "Waiting 10 minutes and writing down your reason breaks impulsive trades.",
            ],
            sections: [
              {
                heading: "Our caveman instincts in modern markets",
                body: "When everyone around us cheers a soaring stock, our brains scream 'Don't get left behind!' When headlines turn red, our brains yell 'Run!' Learning to pause and ask 'Does this fit my written plan?' separates calm learners from panicked crowds.",
              },
            ],
          },
          {
            slug: "why-journaling-trades-works",
            title: "Keeping a trade journal: turning every trade into free tuition",
            summary:
              "Writing why you entered and how confident you felt reveals patterns you'd otherwise forget.",
            estimatedMinutes: 6,
            xpReward: 25,
            practiceInstrumentSymbol: "ICICIBANK.NS",
            practicePrompt:
              "Fill in 'Why are you making this trade?' inside Trade, then view it in your Journal.",
            keyTakeaways: [
              "Hindsight lies: after a stock drops, we forget why we bought it.",
              "Recording your reason and confidence (1–5) lets you review decisions honestly later.",
            ],
            sections: [
              {
                heading: "Separating luck from skill",
                body: "Sometimes a reckless trade gets lucky, and a careful trade loses money. A Trade Journal helps you judge the quality of your reasoning rather than just the lucky or unlucky outcome.",
              },
            ],
          },
        ],
      },
    ],
    quiz: {
      title: "Strategy & Risk Check",
      description:
        "Verify your grasp of diversification, trade sizing, safety exits, and trading calm.",
      questions: [
        {
          type: "MULTIPLE_CHOICE",
          prompt:
            "If a ₹10,000 investment drops by 50% (to ₹5,000), what gain is needed to return to ₹10,000?",
          options: ["50%", "75%", "100%"],
          correctAnswerIndex: 2,
          explanation: "Growing ₹5,000 back to ₹10,000 requires doubling it — a +100% return!",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "What is the main purpose of a 'Safety exit' (stop-loss) order?",
          options: [
            "To guarantee a profit on every trade",
            "To automatically sell and cap your downside if price drops to a level you set",
            "To borrow extra cash from the broker",
          ],
          correctAnswerIndex: 1,
          explanation: "A safety exit automatically limits loss if a trade moves against you.",
        },
        {
          type: "TRUE_FALSE",
          prompt:
            "True or False: Putting 100% of your money across five different software companies gives you strong diversification.",
          options: ["True", "False"],
          correctAnswerIndex: 1,
          explanation:
            "False! All five sit in one industry and often fall together during tech downturns.",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "Why write down your reason before placing a trade?",
          options: [
            "It slows down impulsive FOMO trades and lets you learn from real decisions later",
            "Exchanges require an essay before accepting market orders",
            "It removes brokerage fees",
          ],
          correctAnswerIndex: 0,
          explanation: "Journaling turns every virtual trade into structured reflection.",
        },
      ],
    },
  });

  // --------------------------------------------------------------------------
  // COURSE 5: Portfolio Management
  // --------------------------------------------------------------------------
  await upsertCourseWithModules({
    slug: "portfolio-management",
    title: "Portfolio Management: Building something that lasts",
    subtitle: "Rebalancing, comparing benchmarks, drawdowns, risk-adjusted returns, and SIPs.",
    description:
      "Step back from single trades and manage the whole picture: keeping your portfolio healthy, balanced, and aligned with your goals.",
    orderIndex: 5,
    difficulty: SkillLevel.SOME_KNOWLEDGE,
    estimatedMinutes: 45,
    modules: [
      {
        title: "Measuring portfolio health",
        description: "Benchmarks, biggest drop from peak, and return for the risk taken.",
        lessons: [
          {
            slug: "benchmarks-and-drawdowns",
            title: "Benchmarks and biggest drops from peak (Max drawdown)",
            summary:
              "How to measure whether your hard work actually beat a simple index bundle — and how rough the worst dip felt.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt:
              "Compare your portfolio chart against Nifty 50 or BSE Sensex inside Portfolio.",
            keyTakeaways: [
              "A benchmark (like Nifty 50 or BSE Sensex) acts as your measuring stick.",
              "Biggest drop from your peak (max drawdown) tells you the worst valley you had to sit through.",
              "A smooth 10% portfolio can be far easier to stick with than a chaotic portfolio that swings -35% then +45%.",
            ],
            sections: [
              {
                heading: "Why raw profit isn't the whole scoreboard",
                body: "Suppose Portfolio A returned 12% while gliding steadily upward, and Portfolio B returned 13% after dropping 40% midway through the year. Most real humans panic and quit during that 40% crash! Tracking your benchmark and biggest drop from peak reveals the hidden cost of wild swings.",
              },
            ],
          },
          {
            slug: "risk-adjusted-return-sharpe",
            title: "Return for the risk you took (Sharpe ratio)",
            summary: "Rewarding steady, intelligent balance instead of lucky high-wire bets.",
            estimatedMinutes: 6,
            xpReward: 30,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt: "Check your Return for Risk score inside Portfolio Health Checks.",
            keyTakeaways: [
              "Return for risk compares extra gain above safe cash against how bumpy the journey was.",
              "Higher scores mean smoother growth for every unit of ups and downs you endured.",
            ],
            sections: [
              {
                heading: "Grading the ride, not just the destination",
                body: "If safe cash earns ~5%, any investing risk should earn noticeably more per unit of bumpiness. That's why our leaderboards and health checks value steady risk-adjusted returns rather than reckless all-in gambles.",
              },
            ],
          },
          {
            slug: "spotting-over-concentration",
            title: "Spotting silent over-concentration before it hurts",
            summary:
              "Even if you start balanced, one soaring winner can quietly take over 50% of your portfolio.",
            estimatedMinutes: 6,
            xpReward: 25,
            practiceInstrumentSymbol: "GOLDBEES.NS",
            practicePrompt: "Look at the asset & sector allocation rings in Portfolio.",
            keyTakeaways: [
              "Check both stock concentration (single holdings) and sector concentration (entire industries).",
              "Health alerts warn you when one asset or sector crosses safe thresholds.",
            ],
            sections: [
              {
                heading: "When one winner grows too big",
                body: "Say you put 15% into a fast-growing stock and it triples over two years. Great news — except now that single stock might sit at 40% of your net worth! One piece of bad news could erase years of patient work elsewhere.",
              },
            ],
          },
        ],
      },
      {
        title: "Staying on track over years",
        description: "Rebalancing, monthly SIPs, and basic awareness of investment taxes.",
        lessons: [
          {
            slug: "rebalancing-back-to-plan",
            title: "Rebalancing: gently steering back to your target mix",
            summary:
              "A calm yearly habit that automatically nudges you to trim highs and add to underweighted areas.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt:
              "Open Portfolio Studio to design a blueprint and apply it inside the Rebalancing Helper.",
            keyTakeaways: [
              "Rebalancing brings your current percentages back in line with your Ideal Portfolio Blueprint.",
              "You can rebalance by directing new monthly cash toward whichever piece fell behind its target.",
            ],
            sections: [
              {
                heading: "Sell high, buy low without guessing",
                body: "Suppose your blueprint targets 60% stock bundles, 25% bonds, and 15% gold/cash. After a booming year for stocks, your mix drifts to 75% stocks. Rebalancing trims a slice of stocks back to 60% and tops up bonds — forcing you to take partial gains while staying disciplined.",
              },
            ],
          },
          {
            slug: "sips-and-taxes-made-simple",
            title: "Monthly investing (SIPs) and basic tax awareness",
            summary:
              "How steady monthly habits beat market timing, plus the simple difference between short and long holding periods.",
            estimatedMinutes: 7,
            xpReward: 30,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt:
              "Try the Monthly Investing (SIP) simulator and Goal Planner inside Portfolio.",
            keyTakeaways: [
              "Investing a fixed monthly amount buys more units automatically when prices dip.",
              "In many countries, holding investments for more than a year often faces lower tax rates than rapid short-term flipping.",
              "Always check your country's current tax rules — never treat a simulator as tax advice.",
            ],
            sections: [
              {
                heading: "Why patience saves tax and stress",
                body: "Automated monthly investing (known in India as a SIP — Systematic Investment Plan) removes the stress of picking the 'perfect day' to start. Bonus: in most markets, holding assets patiently for over 12 months also avoids higher short-term trading taxes.",
              },
            ],
          },
          {
            slug: "building-your-ideal-blueprint",
            title: "Designing a portfolio around your real life",
            summary: "Put your goal, timeline, and bump-comfort together into a written blueprint.",
            estimatedMinutes: 6,
            xpReward: 30,
            practiceInstrumentSymbol: "GOLDBEES.NS",
            practicePrompt:
              "Launch 'My ideal portfolio' in Portfolio Studio to build and compare your personal blueprint.",
            keyTakeaways: [
              "Every investor's ideal mix is personal: a 19-year-old student saving for 10 years differs from someone saving for next year's tuition.",
              "Comparing your written blueprint with your real portfolio keeps every trade purposeful.",
            ],
            sections: [
              {
                heading: "Your compass for calm decisions",
                body: "When you define your ideal mix on paper first, you stop reacting to every noisy video or tip online. Head into Portfolio Studio next to craft your first blueprint!",
              },
            ],
          },
        ],
      },
    ],
    quiz: {
      title: "Portfolio Management Check",
      description:
        "Test your understanding of benchmarks, rebalancing, SIPs, and risk-adjusted returns.",
      questions: [
        {
          type: "MULTIPLE_CHOICE",
          prompt: "What does rebalancing your portfolio mean?",
          options: [
            "Selling everything to cash every Friday",
            "Gently adjusting holdings back toward your chosen target percentages",
            "Putting all money into whichever stock went up most yesterday",
          ],
          correctAnswerIndex: 1,
          explanation: "Rebalancing resets drifted weights back to your intended risk balance.",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "How does steady monthly investing (a SIP) help when market prices bounce?",
          options: [
            "Your fixed monthly amount automatically buys more units when prices dip and fewer when pricey",
            "It freezes prices for 12 months",
            "It eliminates all market risk completely",
          ],
          correctAnswerIndex: 0,
          explanation: "Rupee-cost averaging turns periodic dips into extra units at lower prices.",
        },
        {
          type: "TRUE_FALSE",
          prompt:
            "True or False: Comparing your return against a broad Indian index like Nifty 50 or BSE Sensex helps you check if extra effort paid off.",
          options: ["True", "False"],
          correctAnswerIndex: 0,
          explanation: "True! Benchmarks provide an honest market measuring stick.",
        },
      ],
    },
  });

  // --------------------------------------------------------------------------
  // COURSE 6: FinTech Today
  // --------------------------------------------------------------------------
  await upsertCourseWithModules({
    slug: "fintech-today",
    title: "FinTech Today: Modern tools and staying safe",
    subtitle:
      "UPI and digital rails, robo-advisors, AI in finance, blockchains, and investor rules.",
    description:
      "Understand the modern financial apps you use every day — and how regulations and common sense protect you online.",
    orderIndex: 6,
    difficulty: SkillLevel.BEGINNER,
    estimatedMinutes: 35,
    modules: [
      {
        title: "Modern payments and automated helpers",
        description: "How instant payments and robo-advisors work behind a simple screen.",
        lessons: [
          {
            slug: "upi-and-robo-advisors",
            title: "Instant digital payments (UPI) and automated helpers (robo-advisors)",
            summary:
              "Why sending ₹100 takes two seconds on your phone — and how automated portfolio apps stay low-cost.",
            estimatedMinutes: 6,
            xpReward: 25,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt:
              "Explore low-cost broad index ETFs used inside modern automated portfolios.",
            keyTakeaways: [
              "Instant payment rails like UPI connect banks directly under central-bank rules so transfers clear in seconds.",
              "Robo-advisors automate index allocation and rebalancing using rules, not magic stock-picking.",
              "Always check fees before trusting any automated app.",
            ],
            sections: [
              {
                heading: "From bank queues to two-second scans",
                body: "Before systems like India's UPI (Unified Payments Interface), sending money between two banks required sharing account numbers, branch codes, and waiting hours. UPI gave every bank one shared, regulated highway so a simple scan moves verified cash immediately.",
              },
              {
                heading: "What robo-advisors actually do",
                body: "Instead of charging huge fees for a human in a suit, robo-advisors use straightforward goal questionnaires (much like Portfolio Studio!) to place money into low-cost index ETFs and bonds and rebalance them automatically.",
              },
            ],
          },
          {
            slug: "blockchain-and-ai-in-finance",
            title: "Blockchains and AI in finance: hype vs reality",
            summary:
              "Where technology genuinely helps savers — and where 'AI bot promises' turn into scams.",
            estimatedMinutes: 6,
            xpReward: 25,
            practiceInstrumentSymbol: "BTC-SIM",
            practicePrompt:
              "Review BTC-SIM and compare its wild swings against traditional regulated stocks.",
            keyTakeaways: [
              "A blockchain is a shared ledger verified by a network rather than one central bank.",
              "AI tools help summarize filings and spot fraud, yet cannot reliably predict tomorrow's stock price.",
              "Never trust ads claiming 'an AI trading bot makes guaranteed daily profits'.",
            ],
            sections: [
              {
                heading: "Why nobody sells a real money-printing bot",
                body: "Think logically: if someone genuinely built an AI bot that printed guaranteed 20% profits every month with zero risk, why would they sell access to strangers on social media for ₹999? AI excels at organizing information and spotting patterns, not seeing the future.",
              },
            ],
          },
          {
            slug: "regulation-and-protecting-yourself",
            title: "Investor rules: how SEBI and RBI protect Indian savers",
            summary:
              "Who watches over Indian stock exchanges, mutual funds, and banks — plus a 3-point checklist to verify any app.",
            estimatedMinutes: 6,
            xpReward: 30,
            practiceInstrumentSymbol: "NIFTYBEES.NS",
            practicePrompt: "Review the educational disclaimer and safety rules across idkStock.",
            keyTakeaways: [
              "Indian regulators (SEBI for stock exchanges and mutual funds; RBI for banks and UPI) enforce honest disclosures and protect client money.",
              "Giving tailored real-money investment advice in India for pay requires SEBI registration.",
              "Never share passwords, UPI PINs, OTPs, or demat TPINs with anyone claiming to manage your account.",
            ],
            sections: [
              {
                heading: "Your 3-step safety checklist before ever using real money",
                body: "1) Check whether a broker or advisor holds active registration with SEBI (and avoid unregistered social-media 'tip' channels). 2) Never transfer money to personal UPI IDs or bank accounts promising fixed returns. 3) Keep learning in risk-free rupee simulations first until every order type makes complete sense.",
              },
            ],
          },
        ],
      },
    ],
    quiz: {
      title: "FinTech Today Check",
      description:
        "Verify your knowledge of instant payment rails, AI claims, blockchains, and investor protection.",
      questions: [
        {
          type: "TRUE_FALSE",
          prompt:
            "True or False: Legitimate AI trading tools can guarantee daily profits with zero risk.",
          options: ["True", "False"],
          correctAnswerIndex: 1,
          explanation:
            "False! Markets involve uncertainty; guaranteed profit claims are a classic scam warning sign.",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "What do Indian regulators like SEBI and RBI exist to do?",
          options: [
            "Set stock prices every morning",
            "Enforce fair market rules, honest company disclosures, and protect everyday investors",
            "Promise every investor makes money",
          ],
          correctAnswerIndex: 1,
          explanation:
            "Regulators oversee brokers, exchanges, and advisors to keep markets fair and transparent.",
        },
        {
          type: "MULTIPLE_CHOICE",
          prompt: "How do modern robo-advisors typically manage portfolios at low cost?",
          options: [
            "By guessing daily crypto pumps",
            "By matching your goals to low-cost index bundles and automating rebalancing",
            "By locking your cash for 30 years",
          ],
          correctAnswerIndex: 1,
          explanation:
            "Robo-advisors rely on rules-based allocation across diversified index funds.",
        },
      ],
    },
  });
}
