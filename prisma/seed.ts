import {
  PrismaClient,
  AssetType,
  Currency,
  Exchange,
  QuestionType,
  SkillLevel,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import { BRAND } from "../src/lib/brand";
import { seedPhase2 } from "./seed-phase2";
import { seedPhase3 } from "./seed-phase3";

const prisma = new PrismaClient();

async function seedGlossary() {
  const terms = [
    {
      slug: "inflation",
      term: "Inflation",
      plainLabel: "Rising cost of everyday things",
      shortExplanation:
        "Inflation means everyday prices slowly go up over time, so the same cash buys slightly less than it used to.",
      exampleText:
        "If a plate of snacks cost ₹40 ten years ago and costs ₹75 today, that price rise is inflation.",
      category: "Foundations",
      relatedLessonSlug: "what-money-really-does",
    },
    {
      slug: "compounding",
      term: "Compounding",
      plainLabel: "Growth on top of growth",
      shortExplanation:
        "When the gains your money earns stay invested and begin earning gains of their own.",
      exampleText:
        "Put ₹10,000 in at 10% a year: Year 1 adds ₹1,000 (₹11,000 total). Year 2 earns 10% on ₹11,000, adding ₹1,100.",
      category: "Foundations",
      relatedLessonSlug: "simple-vs-compound-interest",
    },
    {
      slug: "interest",
      term: "Interest",
      plainLabel: "Rent paid for using money",
      shortExplanation:
        "A percentage fee paid to you when you lend or deposit money, or paid by you when you borrow.",
      exampleText:
        "A bank pays you 4% a year to hold your savings, because it uses those deposits to make loans.",
      category: "Foundations",
      relatedLessonSlug: "simple-vs-compound-interest",
    },
    {
      slug: "liquidity",
      term: "Liquidity",
      plainLabel: "How fast you can turn it into cash",
      shortExplanation:
        "Money in a savings account is very easy to spend today; a house takes months to sell.",
      exampleText:
        "Big company shares on NSE or BSE can usually be sold in seconds during market hours.",
      category: "Foundations",
      relatedLessonSlug: "banks-savings-and-safety",
    },
    {
      slug: "risk-vs-return",
      term: "Risk vs return",
      plainLabel: "The trade-off between safety and growth",
      shortExplanation:
        "Safer places for money usually grow slowly; faster-growing investments bounce up and down more along the way.",
      exampleText:
        "A savings account stays calm at ~3–4%, while company shares may return more over 10 years but drop 20% in a bad year.",
      category: "Foundations",
      relatedLessonSlug: "risk-versus-return",
    },
    {
      slug: "stock",
      term: "Stock / Share",
      plainLabel: "A tiny piece of ownership in a company",
      shortExplanation:
        "When you buy a share, you become a part-owner of that business and share in its long-term success or setbacks.",
      exampleText:
        "If a bakery splits ownership into 1,000 equal pieces and you buy 10, you own 1% of the bakery.",
      category: "Markets",
      relatedLessonSlug: "stocks-owning-a-piece",
    },
    {
      slug: "dividend",
      term: "Dividend",
      plainLabel: "Profit shared with owners",
      shortExplanation:
        "A slice of a company's cash profits paid directly to people who own its shares.",
      exampleText:
        "If a mature company earns steady profit and pays ₹15 per share twice a year, holding 100 shares pays you ₹3,000.",
      category: "Markets",
      relatedLessonSlug: "stocks-owning-a-piece",
    },
    {
      slug: "bond",
      term: "Bond",
      plainLabel: "A loan you give to a government or company",
      shortExplanation:
        "Instead of owning a piece of a company, you lend it money for a fixed period and receive steady interest payments.",
      exampleText:
        "Buying a 5-year government bond means lending money to the government in exchange for predictable yearly interest.",
      category: "Markets",
      relatedLessonSlug: "bonds-etfs-and-mutual-funds",
    },
    {
      slug: "etf",
      term: "ETF (Exchange-Traded Fund)",
      plainLabel: "A ready-made bundle traded like a stock",
      shortExplanation:
        "One single investment that holds dozens or hundreds of companies or bonds inside it, traded live on an exchange.",
      exampleText:
        "Buying one unit of NIFTYBEES.NS spreads your money across India's 50 largest companies at once.",
      category: "Markets",
      relatedLessonSlug: "bonds-etfs-and-mutual-funds",
    },
    {
      slug: "mutual-fund",
      term: "Mutual fund",
      plainLabel: "A pooled basket managed for many savers",
      shortExplanation:
        "Many people pool money together, and a fund tracks an index or uses a manager to pick investments inside one basket.",
      exampleText:
        "Putting ₹2,000 monthly into a broad index fund automatically buys tiny slices of the market's biggest companies.",
      category: "Markets",
      relatedLessonSlug: "bonds-etfs-and-mutual-funds",
    },
    {
      slug: "commodity",
      term: "Commodity",
      plainLabel: "Physical raw materials like gold or oil",
      shortExplanation:
        "Everyday raw goods—such as gold, silver, oil, or wheat—whose prices move with global supply and demand.",
      exampleText:
        "Gold ETFs let beginners own exposure to gold prices without storing physical bars in a locker.",
      category: "Markets",
      relatedLessonSlug: "commodities-forex-and-crypto",
    },
    {
      slug: "order-book",
      term: "Order book",
      plainLabel: "The live line of buyers and sellers",
      shortExplanation:
        "A real-time scoreboard on an exchange listing what prices buyers are offering and what prices sellers are asking for.",
      exampleText:
        "Buyers might offer ₹99.80 while sellers ask ₹100.00. When someone agrees to meet at ₹100.00, a trade happens.",
      category: "Trading",
      relatedLessonSlug: "order-books-and-order-types",
    },
    {
      slug: "market-order",
      term: "Market order",
      plainLabel: "Buy/sell now",
      shortExplanation:
        "Buys or sells right away at the best available price on the exchange right this second.",
      exampleText:
        "Great when you care most about getting into a popular stock quickly during market hours.",
      category: "Trading",
      relatedLessonSlug: "order-books-and-order-types",
    },
    {
      slug: "limit-order",
      term: "Limit order",
      plainLabel: "Buy/sell at my price",
      shortExplanation:
        "Sets the exact maximum price you will pay (when buying) or minimum price you will accept (when selling).",
      exampleText:
        "A stock sits at ₹505, and you set a buy limit at ₹495. Your order waits patiently until the price dips to ₹495 or lower.",
      category: "Trading",
      relatedLessonSlug: "order-books-and-order-types",
    },
    {
      slug: "stop-loss",
      term: "Stop-loss",
      plainLabel: "Safety exit",
      shortExplanation:
        "An automatic instruction to sell if a stock drops to a level you chose, helping cap a loss before it gets worse.",
      exampleText:
        "You buy at ₹100 and set a safety exit at ₹90, limiting your downside to around 10%.",
      category: "Trading",
      relatedLessonSlug: "order-books-and-order-types",
    },
    {
      slug: "brokerage-fee",
      term: "Brokerage fee",
      plainLabel: "Tiny trading cost",
      shortExplanation:
        "A small fee charged per completed trade to cover the service of routing and settling your order.",
      exampleText:
        "This simulator charges a tiny 0.05% fee so you learn not to overtrade for tiny 0.1% moves.",
      category: "Trading",
      relatedLessonSlug: "market-hours-and-costs",
    },
    {
      slug: "slippage",
      term: "Slippage",
      plainLabel: "Small price shift",
      shortExplanation:
        "The tiny gap between the price shown on screen and the final fill price when your instant order executes.",
      exampleText:
        "If a stock shows $100.00 and your Buy now order fills at $100.05, that $0.05 difference is slippage.",
      category: "Trading",
      relatedLessonSlug: "market-hours-and-costs",
    },
    {
      slug: "diversification",
      term: "Diversification",
      plainLabel: "Spread across different things",
      shortExplanation:
        "Putting your money across different companies, industries, and asset types so one bad event does not sink everything.",
      exampleText:
        "Holding tech shares, a bank, gold, and bonds means a tough week for tech won't wipe out your whole portfolio.",
      category: "Portfolios",
    },
    {
      slug: "volatility",
      term: "Volatility",
      plainLabel: "Ups and downs",
      shortExplanation: "How sharply an investment bounces up and down from day to day.",
      exampleText:
        "A government bond barely moves each week (low ups and downs), while a fast-growing tech stock or crypto swings widely.",
      category: "Portfolios",
    },
    {
      slug: "max-drawdown",
      term: "Max drawdown",
      plainLabel: "Biggest drop from your peak",
      shortExplanation:
        "The largest fall your portfolio experienced from its highest point down to a low point before recovering.",
      exampleText:
        "If your portfolio grew to ₹1,20,000 and later dipped to ₹96,000, your biggest drop from peak was 20%.",
      category: "Portfolios",
    },
    {
      slug: "sharpe-ratio",
      term: "Sharpe ratio",
      plainLabel: "Return for the risk you took",
      shortExplanation:
        "Measures whether your gains rewarded you fairly for the bumpy ride you endured, compared with safe cash.",
      exampleText:
        "Two portfolios both gained 12%: the smoother, calmer one gets a higher return-for-risk score.",
      category: "Portfolios",
    },
    {
      slug: "pe-ratio",
      term: "P/E ratio",
      plainLabel: "Price compared to profit",
      shortExplanation:
        "Compares a company's share price to the yearly profit it makes per share. Higher often means investors expect faster future growth.",
      exampleText: "A share at ₹300 making ₹15 profit per share has a price-to-profit ratio of 20.",
      category: "Analysis",
    },
  ];

  for (const t of terms) {
    await prisma.glossaryTerm.upsert({
      where: { slug: t.slug },
      update: t,
      create: t,
    });
  }
}

async function seedCurriculum() {
  // --------------------------------------------------------------------------
  // COURSE 1: Foundations (Fully Seeded: 2 Modules x 3 Lessons = 6 Lessons)
  // --------------------------------------------------------------------------
  const course1 = await prisma.course.upsert({
    where: { slug: "foundations" },
    update: {
      title: "Foundations: Money, growth, and everyday risk",
      subtitle:
        "Start from zero. Learn how inflation, compounding, banks, and risk shape your money.",
      description:
        "No formulas thrown at you first. Every lesson begins with an everyday example so you build natural intuition before seeing any finance terms.",
      orderIndex: 1,
      difficulty: SkillLevel.BEGINNER,
      estimatedMinutes: 40,
      status: "PUBLISHED",
      isOutlineOnly: false,
    },
    create: {
      slug: "foundations",
      title: "Foundations: Money, growth, and everyday risk",
      subtitle:
        "Start from zero. Learn how inflation, compounding, banks, and risk shape your money.",
      description:
        "No formulas thrown at you first. Every lesson begins with an everyday example so you build natural intuition before seeing any finance terms.",
      orderIndex: 1,
      difficulty: SkillLevel.BEGINNER,
      estimatedMinutes: 40,
      status: "PUBLISHED",
      isOutlineOnly: false,
    },
  });

  // Clear and re-create modules/lessons cleanly on seed idempotency?
  // Better: upsert by deterministic IDs or findFirst so user progress isn't wiped on re-seed!
  async function ensureModule(
    courseId: string,
    orderIndex: number,
    title: string,
    description: string
  ) {
    const existing = await prisma.module.findFirst({ where: { courseId, orderIndex } });
    if (existing) {
      return prisma.module.update({
        where: { id: existing.id },
        data: { title, description },
      });
    }
    return prisma.module.create({ data: { courseId, orderIndex, title, description } });
  }

  const c1m1 = await ensureModule(
    course1.id,
    1,
    "How money grows (or quietly shrinks)",
    "Understand why cash loses buying power over time and how growth on top of growth flips the math in your favor."
  );

  const c1m2 = await ensureModule(
    course1.id,
    2,
    "Risk, reward, and why patience wins",
    "See why higher rewards come with bumpier paths, and how time and clear goals protect you."
  );

  const c1Lessons = [
    {
      moduleId: c1m1.id,
      slug: "what-money-really-does",
      title: "What money really does — and why sitting cash shrinks",
      summary:
        "Money is only useful for what it can buy. Discover how everyday price rises quietly shrink cash left idle in a drawer.",
      orderIndex: 1,
      estimatedMinutes: 6,
      xpReward: 25,
      interactiveWidgetType: "inflation-simulator",
      interactiveWidgetConfig: { defaultAmount: 10000, defaultInflationRate: 6, defaultYears: 10 },
      practiceInstrumentSymbol: "NIFTYBEES.NS",
      practiceScenarioJson: {
        prompt:
          "Explore an index bundle that historically aims to beat everyday price rises over long periods.",
      },
      keyTakeaways: [
        "₹1,000 today will buy fewer groceries in 10 years if everyday prices keep climbing.",
        "This gradual rise in prices is called inflation — the main reason people invest instead of hiding cash at home.",
        "Holding cash feels completely safe day to day, but loses silent purchasing power year after year.",
      ],
      contentJson: {
        sections: [
          {
            heading: "The movie ticket test",
            body: "Think back ten years. A movie ticket, a bus ride, or a snack cost noticeably less than it does today. Nothing went wrong with the ₹100 note in your wallet — the paper looks identical. Yet it buys less stuff. That slow creep in prices is what finance calls inflation (the rising cost of everyday things).",
          },
          {
            heading: "Why 'doing nothing' still makes a choice",
            body: "If prices rise by 6% a year and your money sits in cash earning 0%, you lose roughly 6% of what that money can buy every year. Keeping an emergency buffer in cash is smart, because you need quick access. Keeping all your long-term savings in zero-growth cash quietly leaves you behind.",
          },
          {
            heading: "Try the interactive slider below",
            body: "Move the years and yearly price rise below to see what today's money buys later.",
          },
        ],
      },
    },
    {
      moduleId: c1m1.id,
      slug: "simple-vs-compound-interest",
      title: "Interest and compounding: growth on top of growth",
      summary:
        "Learn why earning returns on your past returns turns small steady habits into surprisingly big numbers over time.",
      orderIndex: 2,
      estimatedMinutes: 7,
      xpReward: 30,
      interactiveWidgetType: "compounding-calculator",
      interactiveWidgetConfig: {
        defaultPrincipal: 10000,
        defaultMonthly: 2000,
        defaultRate: 10,
        defaultYears: 15,
      },
      practiceInstrumentSymbol: "NIFTYBEES.NS",
      practiceScenarioJson: {
        prompt:
          "Look at India's broad market fund (NIFTYBEES.NS) used by long-term learners to study multi-year compounding.",
      },
      keyTakeaways: [
        "Interest is like rent paid for using money — banks pay it on deposits, borrowers pay it on loans.",
        "Simple growth pays only on your starting money; compounding pays on your starting money PLUS all previous gains.",
        "Starting 5 years earlier often beats saving twice as much later because compounding accelerates near the end.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Rolling a snowball down a hill",
            body: "Imagine rolling a tiny fist-sized snowball down a snowy slope. On the first roll, only a thin layer sticks. After twenty rolls, the ball is much wider, so every new turn picks up a huge layer of snow at once. That snowball effect is compounding (growth on top of growth).",
          },
          {
            heading: "Simple interest vs compound interest",
            body: "Suppose you put ₹10,000 somewhere earning 10% a year. With simple interest, you earn ₹1,000 every year — steady, flat, ₹20,000 after 10 years. With compounding, Year 1 earns ₹1,000 (now ₹11,000). Year 2 earns 10% on ₹11,000 (₹1,100!). By Year 10, your ₹10,000 grows to ₹25,937 without adding a single extra rupee.",
          },
        ],
      },
    },
    {
      moduleId: c1m1.id,
      slug: "banks-savings-and-safety",
      title: "How banks work — savings accounts, deposits, and easy access",
      summary:
        "See what happens behind the scenes when you deposit money in a bank, and how to balance instant access with growth.",
      orderIndex: 3,
      estimatedMinutes: 6,
      xpReward: 25,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "GILT5YBEES.NS",
      practiceScenarioJson: {
        prompt:
          "Compare steady Indian government-bond funds (GILT5YBEES.NS) with cash deposits to see how calm income investments behave.",
      },
      keyTakeaways: [
        "Banks pool deposits from savers and lend them to homeowners and businesses, paying savers a smaller share of that interest.",
        "Keeping 3–6 months of essentials in an instant savings account gives you liquidity (fast access to cash in emergencies).",
        "Fixed deposits lock your money for slightly higher interest, usually still close to inflation.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Where does bank interest come from?",
            body: "A bank isn't just a giant vault keeping your notes in a box with your name on it. It takes deposits from millions of people, keeps a safe reserve, and lends the rest to people buying homes or expanding shops. Borrowers might pay 9% interest; the bank pays you 3–6% and uses the gap to run branches, pay staff, and stay healthy.",
          },
          {
            heading: "Savings vs locked deposits vs markets",
            body: "Your everyday savings account gives top liquidity (how fast you can turn something into spendable cash) — you can swipe a card or send UPI in two seconds. That convenience is why savings interest is low. Once your emergency cushion is safe in the bank, extra money meant for 5+ years can work harder elsewhere.",
          },
        ],
      },
    },
    {
      moduleId: c1m2.id,
      slug: "risk-versus-return",
      title: "The core deal: risk vs return",
      summary:
        "Why higher long-term rewards always ask for patience during short-term bumps — and how to spot a fake promise.",
      orderIndex: 1,
      estimatedMinutes: 7,
      xpReward: 30,
      interactiveWidgetType: "risk-return-spectrum",
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "GOLDBEES.NS",
      practiceScenarioJson: {
        prompt: "Compare calm gold ETFs against fast-moving single stocks on the trading screen.",
      },
      keyTakeaways: [
        "Higher expected growth almost always brings bigger ups and downs (volatility) along the journey.",
        "If anyone promises high returns with zero risk, walk away — that combination does not exist in honest finance.",
        "Risk isn't a number to fear; it's a trade-off you match to your comfort and timeline.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Two roads up the same mountain",
            body: "Picture two ways to climb a hill. Path A is a flat, paved ramp: slow, predictable, zero surprises. Path B climbs faster, with steep climbs and occasional dips where you step down before climbing higher. That trade-off is risk vs return.",
          },
          {
            heading: "How to spot a dangerous claim",
            body: "In real markets, safety and high growth pull in opposite directions. Cash and government bonds stay calm but grow slowly. Company shares can grow your wealth strongly over 10 years, yet drop 15–30% during bad news. Remembering this single rule protects you from scams promising 'guaranteed 5% every month'.",
          },
        ],
      },
    },
    {
      moduleId: c1m2.id,
      slug: "time-is-your-superpower",
      title: "Why time smooths out a bumpy ride",
      summary:
        "Short-term market drops feel scary over 2 weeks, yet look like small speed bumps over 10 years.",
      orderIndex: 2,
      estimatedMinutes: 6,
      xpReward: 25,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "NIFTYBEES.NS",
      practiceScenarioJson: {
        prompt:
          "Switch the chart timeframe between 1D and 5Y on NIFTYBEES.NS to see how time smooths noise.",
      },
      keyTakeaways: [
        "Looking at prices every hour makes normal ups and downs feel dramatic.",
        "Zooming out to 5-year charts shows how steady businesses grow despite scary headlines.",
        "Never invest money you need next month into things that swing sharply this week.",
      ],
      contentJson: {
        sections: [
          {
            heading: "The yo-yo on an escalator",
            body: "Imagine someone walking up an escalator while playing with a yo-yo. If you stare only at the yo-yo, it darts up and down wildly every second. If you watch the person over two minutes, they are clearly moving upward. Markets work the same way: daily news is the yo-yo, long-term business earnings are the escalator.",
          },
          {
            heading: "Try zooming out on a real chart",
            body: "Click 'Try it yourself' below to open a market bundle chart and switch from the 1-day view to the 5-year view. Notice how differently your brain reacts!",
          },
        ],
      },
    },
    {
      moduleId: c1m2.id,
      slug: "goals-before-picking",
      title: "Before you invest: matching money to your timeline",
      summary:
        "A smart plan starts with when you need the money, not which stock is trending today.",
      orderIndex: 3,
      estimatedMinutes: 6,
      xpReward: 25,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "HDFCBANK.NS",
      practiceScenarioJson: {
        prompt:
          "Practise placing a calm small virtual position while leaving most of your cash as an emergency cushion.",
      },
      keyTakeaways: [
        "Money needed within 1–2 years (tuition, phone, trip) belongs in safe cash or short deposits, not volatile stocks.",
        "Money meant for 5+ years can comfortably sit in diversified growth investments.",
        "Writing down your goal keeps you calm when prices dip temporarily.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Three buckets for every beginner",
            body: "Bucket 1 is Today & Emergencies: cash you might need tomorrow stays in your bank. Bucket 2 is Near Goals (1–3 years): steady, low-swing options like short bonds or deposits. Bucket 3 is Long-Term Growth (5+ years): company shares and broad market bundles where bumps have time to heal.",
          },
          {
            heading: "Ready to test your Foundations knowledge?",
            body: "Finish this lesson and take the quick Foundations quiz right below to earn your badge and unlock your next insights.",
          },
        ],
      },
    },
  ];

  for (const l of c1Lessons) {
    await prisma.lesson.upsert({
      where: { slug: l.slug },
      update: {
        moduleId: l.moduleId,
        title: l.title,
        summary: l.summary,
        contentJson: l.contentJson,
        interactiveWidgetType: l.interactiveWidgetType,
        interactiveWidgetConfig: l.interactiveWidgetConfig ?? undefined,
        keyTakeaways: l.keyTakeaways,
        practiceInstrumentSymbol: l.practiceInstrumentSymbol,
        practiceScenarioJson: l.practiceScenarioJson,
        estimatedMinutes: l.estimatedMinutes,
        orderIndex: l.orderIndex,
        xpReward: l.xpReward,
        status: "PUBLISHED",
      },
      create: {
        moduleId: l.moduleId,
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        contentJson: l.contentJson,
        interactiveWidgetType: l.interactiveWidgetType,
        interactiveWidgetConfig: l.interactiveWidgetConfig ?? undefined,
        keyTakeaways: l.keyTakeaways,
        practiceInstrumentSymbol: l.practiceInstrumentSymbol,
        practiceScenarioJson: l.practiceScenarioJson,
        estimatedMinutes: l.estimatedMinutes,
        orderIndex: l.orderIndex,
        xpReward: l.xpReward,
        status: "PUBLISHED",
      },
    });
  }

  // Seed Course 1 Quiz (idempotent via title + courseId lookup)
  async function ensureQuiz(
    courseId: string,
    moduleId: string | null,
    title: string,
    description: string,
    isCourseFinal: boolean,
    questions: Array<{
      type: QuestionType;
      prompt: string;
      options: string[];
      correctAnswerIndex: number;
      explanation: string;
    }>
  ) {
    let quiz = await prisma.quiz.findFirst({ where: { courseId, title } });
    if (!quiz) {
      quiz = await prisma.quiz.create({
        data: { courseId, moduleId, title, description, passPercentage: 70, isCourseFinal },
      });
    } else {
      await prisma.quiz.update({
        where: { id: quiz.id },
        data: { description, isCourseFinal },
      });
    }
    const existingQCount = await prisma.question.count({ where: { quizId: quiz.id } });
    if (existingQCount === 0) {
      for (let i = 0; i < questions.length; i++) {
        const q = questions[i]!;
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

  await ensureQuiz(
    course1.id,
    null,
    "Foundations Final Check",
    "Check your understanding of inflation, compounding, liquidity, and risk vs return. Pass with 70% or higher.",
    true,
    [
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "If everyday prices rise by 6% a year and your cash sits earning 0%, what happens after several years?",
        options: [
          "The cash keeps the exact same buying power forever",
          "The cash buys noticeably less than it used to",
          "The cash automatically doubles every 6 years",
        ],
        correctAnswerIndex: 1,
        explanation:
          "Inflation means everyday goods slowly cost more, so idle cash loses purchasing power over time.",
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt: "What makes compounding (growth on top of growth) so powerful?",
        options: [
          "You only earn returns on the first deposit you ever made",
          "Your past gains stay invested and start earning gains of their own",
          "Banks give away free cash every Monday",
        ],
        correctAnswerIndex: 1,
        explanation:
          "Compounding snowballs because returns earn returns too, accelerating growth over longer timelines.",
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "True or False: Someone offering a '100% guaranteed 4% monthly profit with zero risk' is realistic in normal investing.",
        options: ["True", "False"],
        correctAnswerIndex: 1,
        explanation:
          "False! Higher potential return always comes with risk and ups and downs. Guaranteed high returns with zero risk is a classic red flag.",
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Where is the safest place for money you know you will need next month for school fees?",
        options: [
          "A calm savings account where you can access it anytime",
          "A fast-swinging stock that could drop 15% next week",
          "A locked 10-year bond you cannot withdraw early",
        ],
        correctAnswerIndex: 0,
        explanation:
          "Money needed soon belongs in liquid, steady cash so a short-term market dip never catches you short.",
      },
    ]
  );

  // --------------------------------------------------------------------------
  // COURSE 2: Markets 101 (Fully Seeded: 2 Modules x 3 Lessons = 6 Lessons)
  // --------------------------------------------------------------------------
  const course2 = await prisma.course.upsert({
    where: { slug: "markets-101" },
    update: {
      title: "Markets 101: What people trade and how exchanges work",
      subtitle: "Demystify stocks, bonds, ETFs, order books, market hours, and your first order.",
      description:
        "Learn every major asset type in plain words and walk inside a live stock exchange before placing simulated orders.",
      orderIndex: 2,
      difficulty: SkillLevel.BEGINNER,
      estimatedMinutes: 45,
      status: "PUBLISHED",
      isOutlineOnly: false,
    },
    create: {
      slug: "markets-101",
      title: "Markets 101: What people trade and how exchanges work",
      subtitle: "Demystify stocks, bonds, ETFs, order books, market hours, and your first order.",
      description:
        "Learn every major asset type in plain words and walk inside a live stock exchange before placing simulated orders.",
      orderIndex: 2,
      difficulty: SkillLevel.BEGINNER,
      estimatedMinutes: 45,
      status: "PUBLISHED",
      isOutlineOnly: false,
    },
  });

  const c2m1 = await ensureModule(
    course2.id,
    1,
    "The main things you can own",
    "Stocks, bonds, ETFs, mutual funds, gold, currencies, and crypto basics — explained without jargon."
  );

  const c2m2 = await ensureModule(
    course2.id,
    2,
    "Inside a stock exchange",
    "How prices are matched, how to choose Buy now vs Buy at my price, and why hours and fees matter."
  );

  const c2Lessons = [
    {
      moduleId: c2m1.id,
      slug: "stocks-owning-a-piece",
      title: "Stocks: owning a small piece of a real business",
      summary:
        "A stock ticker isn't a lottery ticket — it is fractional ownership in a real company selling products every day.",
      orderIndex: 1,
      estimatedMinutes: 7,
      xpReward: 30,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "RELIANCE.NS",
      practiceScenarioJson: {
        prompt:
          "Inspect an Indian company quote (RELIANCE.NS or TCS.NS) and practice buying 1 simulated share.",
      },
      keyTakeaways: [
        "Buying 1 share makes you a tiny co-owner of that business.",
        "Companies share profits through dividends (cash payouts) or by growing the business value over time.",
        "Stock prices move daily based on news and expectations, not just today's sales.",
      ],
      contentJson: {
        sections: [
          {
            heading: "The neighborhood pizza shop",
            body: "Suppose your friend opens a thriving pizza shop and wants money to open a second branch. Instead of taking a bank loan, they split ownership of the shop into 1,000 equal certificates called shares (or stocks). If you buy 10 shares, you own 1% of the pizza business. When the shop earns steady profit or expands to five cities, your 1% slice becomes more valuable.",
          },
          {
            heading: "Two ways owners can gain",
            body: "First, if the shop earns extra profit it doesn't need, it may hand out cash to owners once or twice a year — that's a dividend. Second, if other people see the pizza brand growing rapidly, they may offer more money to buy your 1% slice from you. That's share price growth.",
          },
        ],
      },
    },
    {
      moduleId: c2m1.id,
      slug: "bonds-etfs-and-mutual-funds",
      title: "Bonds, ETFs, and mutual funds: steady loans and ready-made bundles",
      summary:
        "Learn why most smart beginners start with ready-made bundles rather than trying to guess one winning company.",
      orderIndex: 2,
      estimatedMinutes: 8,
      xpReward: 30,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "NIFTYBEES.NS",
      practiceScenarioJson: {
        prompt:
          "Compare NIFTYBEES.NS (top 50 Indian companies) or JUNIORBEES.NS (next 50 leaders) on the trade screen.",
      },
      keyTakeaways: [
        "A bond is a loan you give to a government or company in return for predictable interest.",
        "An ETF (Exchange-Traded Fund) is a basket of dozens or hundreds of investments you can buy with one click.",
        "Mutual funds also pool money into baskets, usually priced once at the end of each day.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Lending vs owning (Bonds vs Stocks)",
            body: "When you buy a stock, you're a part-owner — if the company booms, you win big; if it struggles, your share falls. When you buy a bond, you are a lender. You lend ₹10,000 to a company or government for a set time, and they promise steady interest back. Bonds usually bounce much less than stocks.",
          },
          {
            heading: "Buying the whole fruit basket (ETFs & Mutual Funds)",
            body: "Picking one winning tree out of 500 is hard. An ETF (a ready-made bundle traded like a stock) or a mutual fund lets you buy the whole basket in one transaction. For example, NIFTYBEES.NS holds India's top 50 large companies, and JUNIORBEES.NS holds India's next 50 emerging leaders. If one company has a bad year, the other 49 help cushion you.",
          },
        ],
      },
    },
    {
      moduleId: c2m1.id,
      slug: "commodities-forex-and-crypto",
      title: "Gold, currencies, and crypto basics: what sets them apart",
      summary:
        "See how physical resources, global currencies, and digital coins behave differently from businesses that earn profits.",
      orderIndex: 3,
      estimatedMinutes: 7,
      xpReward: 25,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "GOLDBEES.NS",
      practiceScenarioJson: {
        prompt: "Check how Gold ETFs (GOLDBEES.NS) move differently from stock index ETFs.",
      },
      keyTakeaways: [
        "Commodities like gold don't generate profits or pay dividends, so their value depends on supply, demand, and fear.",
        "Forex (currency trading) compares one country's money against another and moves mostly on interest rates and trade.",
        "Crypto assets run 24/7 on blockchains and experience much sharper ups and downs than traditional stocks.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Businesses produce; commodities sit and store value",
            body: "A strong tech company or supermarket earns revenue and profits every single day. An ounce of gold or barrel of oil sits unchanged — it only goes up if someone is willing to pay more for it later. Many investors keep a small 5–10% slice in gold because gold often holds steady when stock markets feel nervous.",
          },
          {
            heading: "Currencies and crypto basics",
            body: "Every time you see Rupee exchange rates move against other global currencies, that reflects foreign exchange (forex), overseen in India under RBI FEMA rules. Meanwhile, crypto trackers like Bitcoin operate 24 hours a day with no closing bell and huge daily swings — regulated in India strictly under VDA tax and anti-fraud rules. Treat them purely as educational volatility examples.",
          },
        ],
      },
    },
    {
      moduleId: c2m2.id,
      slug: "how-exchanges-work",
      title: "How exchanges work: a calm, organized marketplace",
      summary:
        "Discover what NSE and BSE actually do in India — matching millions of everyday buyers and sellers safely.",
      orderIndex: 1,
      estimatedMinutes: 6,
      xpReward: 25,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "TCS.NS",
      practiceScenarioJson: {
        prompt:
          "Look up TCS.NS on NSE and check the live exchange status badge on the trading screen.",
      },
      keyTakeaways: [
        "An exchange doesn't own the shares — it runs the trusted rules and matching engine between buyers and sellers.",
        "India's two primary regulated stock exchanges are NSE (National Stock Exchange) and BSE (Bombay Stock Exchange), overseen by SEBI.",
        "Every trade needs both a willing buyer and a willing seller at the same price.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Like a regulated farmers' market, in milliseconds",
            body: "Imagine trying to sell your bike by knocking on random doors — exhausting! Instead, you go to an organized marketplace where everyone looking to buy or sell meets under clear SEBI rules. NSE (National Stock Exchange) and BSE (Bombay Stock Exchange) are India's giant digital marketplaces for shares and ETFs.",
          },
          {
            heading: "Why prices change every second",
            body: "The exchange doesn't decide that TCS is worth ₹4,125 today. Millions of buyers and sellers continuously update what they are willing to pay or accept. Whenever a buyer and seller agree on a price, that latest agreed price becomes the quote you see on your screen.",
          },
        ],
      },
    },
    {
      moduleId: c2m2.id,
      slug: "order-books-and-order-types",
      title: "Order books and order types: now vs at your price",
      summary:
        "Understand how buyer offers and seller asks meet, and when to pick Buy/sell now vs Buy/sell at my price.",
      orderIndex: 2,
      estimatedMinutes: 8,
      xpReward: 35,
      interactiveWidgetType: "order-book-visualizer",
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "TCS.NS",
      practiceScenarioJson: {
        prompt:
          "Try placing a 'Buy at my price' (limit) order slightly below TCS.NS's current price so you can see it wait in Order History.",
      },
      keyTakeaways: [
        "The order book lines up the highest prices buyers offer (bids) against the lowest prices sellers accept (asks).",
        "Buy/sell now (market order) finishes immediately at the current market price.",
        "Buy/sell at my price (limit order) waits until the market reaches your chosen price — protecting you from overpaying.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Inside the live queue",
            body: "Look at the interactive Order Book below. On one side, buyers post offers like 'I'll buy 10 shares at ₹4,120'. On the other side, sellers post asks like 'I'll sell 10 shares at ₹4,125'. The tiny gap between ₹4,120 and ₹4,125 is called the spread.",
          },
          {
            heading: "Picking your order type",
            body: "If you choose Buy now (market order), you step up and accept the seller's ₹4,125 right away — fast and reliable. If you choose Buy at my price (limit order) and enter ₹4,100, your order sits calmly in line until sellers are ready to accept ₹4,100 or lower. You control the price, at the trade-off of waiting.",
          },
        ],
      },
    },
    {
      moduleId: c2m2.id,
      slug: "market-hours-and-costs",
      title: "Market hours, tiny fees, and price shifts",
      summary:
        "Why stock markets have opening bells, what happens to orders placed at night, and why frequent trading eats returns.",
      orderIndex: 3,
      estimatedMinutes: 6,
      xpReward: 30,
      interactiveWidgetType: null,
      interactiveWidgetConfig: null,
      practiceInstrumentSymbol: "INFY.NS",
      practiceScenarioJson: {
        prompt:
          "Notice the Market Status badge on the Trade screen and check the tiny simulated brokerage fee preview before confirming.",
      },
      keyTakeaways: [
        "NSE and BSE trade Monday–Friday, 9:15 AM to 3:30 PM IST (Indian Standard Time).",
        "Orders sent when an exchange is closed wait safely in 'Waiting' status until the next market open (unless practicing after-hours).",
        "Every trade carries a small brokerage fee and tiny price shift (slippage), so trading constantly quietly shrinks gains.",
      ],
      contentJson: {
        sections: [
          {
            heading: "Why markets sleep at night",
            body: "Concentrating buyers and sellers into clear weekday hours ensures there are plenty of people trading at once — keeping prices fair and steady. When an exchange is closed on evenings or weekends, regular orders stay in 'Waiting' status until the opening bell.",
          },
          {
            heading: "Tiny costs add up",
            body: "Every completed trade includes a tiny trading cost (brokerage fee) and, for instant orders, a slight price shift (slippage). Buying once and holding calmly costs pennies; jumping in and out twenty times a week pays fees twenty times. In our simulator, you see exact fees transparently before placing any trade.",
          },
        ],
      },
    },
  ];

  for (const l of c2Lessons) {
    await prisma.lesson.upsert({
      where: { slug: l.slug },
      update: {
        moduleId: l.moduleId,
        title: l.title,
        summary: l.summary,
        contentJson: l.contentJson,
        interactiveWidgetType: l.interactiveWidgetType,
        interactiveWidgetConfig: l.interactiveWidgetConfig ?? undefined,
        keyTakeaways: l.keyTakeaways,
        practiceInstrumentSymbol: l.practiceInstrumentSymbol,
        practiceScenarioJson: l.practiceScenarioJson,
        estimatedMinutes: l.estimatedMinutes,
        orderIndex: l.orderIndex,
        xpReward: l.xpReward,
        status: "PUBLISHED",
      },
      create: {
        moduleId: l.moduleId,
        slug: l.slug,
        title: l.title,
        summary: l.summary,
        contentJson: l.contentJson,
        interactiveWidgetType: l.interactiveWidgetType,
        interactiveWidgetConfig: l.interactiveWidgetConfig ?? undefined,
        keyTakeaways: l.keyTakeaways,
        practiceInstrumentSymbol: l.practiceInstrumentSymbol,
        practiceScenarioJson: l.practiceScenarioJson,
        estimatedMinutes: l.estimatedMinutes,
        orderIndex: l.orderIndex,
        xpReward: l.xpReward,
        status: "PUBLISHED",
      },
    });
  }

  await ensureQuiz(
    course2.id,
    null,
    "Markets 101 Final Check",
    "Test what you learned about stocks, bonds, ETFs, order books, market hours, and trading costs.",
    true,
    [
      {
        type: "MULTIPLE_CHOICE",
        prompt: "What does buying one unit of an ETF like NIFTYBEES.NS give you?",
        options: [
          "A loan certificate from one local bank",
          "A single ready-made bundle spreading your money across many top companies",
          "Guaranteed protection from ever going down in price",
        ],
        correctAnswerIndex: 1,
        explanation:
          "ETFs bundle dozens or hundreds of companies inside one tradable ticker, giving instant diversification.",
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "Which order type lets you set the maximum price you are willing to pay when buying?",
        options: [
          "Buy/sell now (Market order)",
          "Buy/sell at my price (Limit order)",
          "Market hours order",
        ],
        correctAnswerIndex: 1,
        explanation:
          "A limit order ('Buy/sell at my price') only executes at your chosen price or better.",
      },
      {
        type: "TRUE_FALSE",
        prompt:
          "True or False: Buying and selling twenty times a day is usually better for beginners because fees are always zero.",
        options: ["True", "False"],
        correctAnswerIndex: 1,
        explanation:
          "False! Real and simulated trades include brokerage fees and slight price shifts (slippage), so frequent overtrading erodes returns.",
      },
      {
        type: "MULTIPLE_CHOICE",
        prompt:
          "In the simulator, what happens if you place a regular stock order while the exchange is closed?",
        options: [
          "It waits calmly in 'Waiting' status until trading opens",
          "Your cash disappears permanently",
          "The exchange opens immediately just for your order",
        ],
        correctAnswerIndex: 0,
        explanation:
          "Standard orders placed outside market hours enter Waiting status until the next market open (unless practicing after-hours).",
      },
    ]
  );

  // --------------------------------------------------------------------------
  // COURSES 3–6 OUTLINES (Full syllabus roadmap visible; content in Phase 2)
  // --------------------------------------------------------------------------
  const outlineCourses = [
    {
      slug: "analysis",
      title: "Analysis: Reading company numbers and charts",
      subtitle:
        "Make sense of profit reports, P/E ratios, candlesticks, trends, and momentum indicators.",
      description:
        "Learn how to read simple company financial health metrics alongside price charts and common technical indicators.",
      orderIndex: 3,
      difficulty: SkillLevel.SOME_KNOWLEDGE,
      estimatedMinutes: 50,
      modules: [
        {
          title: "Reading a company's numbers",
          description:
            "Income statements, profit per share (EPS), price-to-profit (P/E), and owner return (ROE).",
        },
        {
          title: "Reading charts without guesswork",
          description:
            "Candlesticks, support and resistance, moving averages (SMA/EMA), RSI, MACD, and volume.",
        },
      ],
    },
    {
      slug: "strategy-and-risk",
      title: "Strategy and Risk: Protecting your downside",
      subtitle: "How much to put in one trade, safety exits, risk-to-reward, and staying calm.",
      description:
        "Master position sizing, diversification, stop-loss safety exits, and avoiding emotional mistakes.",
      orderIndex: 4,
      difficulty: SkillLevel.SOME_KNOWLEDGE,
      estimatedMinutes: 45,
      modules: [
        {
          title: "Spreading bets and trade sizing",
          description: "Asset allocation, how much goes into one idea, and setting safety exits.",
        },
        {
          title: "Trading psychology and discipline",
          description:
            "Risk vs reward ratios, avoiding fear-of-missing-out, and learning from your journal.",
        },
      ],
    },
    {
      slug: "portfolio-management",
      title: "Portfolio Management: Building something that lasts",
      subtitle:
        "Rebalancing, comparing against benchmarks, drawdowns, and steady monthly investing (SIPs).",
      description:
        "Bring everything together by designing, measuring, and gently rebalancing a resilient long-term portfolio.",
      orderIndex: 5,
      difficulty: SkillLevel.SOME_KNOWLEDGE,
      estimatedMinutes: 45,
      modules: [
        {
          title: "Measuring portfolio health",
          description:
            "Benchmarks, biggest drop from peak (max drawdown), and return for the risk taken.",
        },
        {
          title: "Staying on track over years",
          description:
            "Rebalancing back to target mix, steady monthly investing (SIPs), and generic tax awareness.",
        },
      ],
    },
    {
      slug: "fintech-today",
      title: "FinTech Today: Modern tools and staying safe",
      subtitle:
        "Digital payments, UPI, robo-advisors, AI in finance, blockchain, and investor rules.",
      description:
        "Explore the technology behind modern money apps and how regulations protect everyday savers.",
      orderIndex: 6,
      difficulty: SkillLevel.BEGINNER,
      estimatedMinutes: 35,
      modules: [
        {
          title: "Modern payments and automated investing",
          description: "How UPI and instant rails work, plus what robo-advisors actually do.",
        },
        {
          title: "AI, blockchains, and market safety rules",
          description:
            "Where AI helps vs misleads, blockchain fundamentals, and why regulation exists.",
        },
      ],
    },
  ];

  for (const oc of outlineCourses) {
    const course = await prisma.course.upsert({
      where: { slug: oc.slug },
      update: {
        title: oc.title,
        subtitle: oc.subtitle,
        description: oc.description,
        orderIndex: oc.orderIndex,
        difficulty: oc.difficulty,
        estimatedMinutes: oc.estimatedMinutes,
        status: "PUBLISHED",
        isOutlineOnly: true,
      },
      create: {
        slug: oc.slug,
        title: oc.title,
        subtitle: oc.subtitle,
        description: oc.description,
        orderIndex: oc.orderIndex,
        difficulty: oc.difficulty,
        estimatedMinutes: oc.estimatedMinutes,
        status: "PUBLISHED",
        isOutlineOnly: true,
      },
    });
    for (let i = 0; i < oc.modules.length; i++) {
      const m = oc.modules[i]!;
      await ensureModule(course.id, i + 1, m.title, m.description);
    }
  }
}

async function seedInstruments() {
  const items: Array<{
    symbol: string;
    name: string;
    exchange: Exchange;
    assetType: AssetType;
    sector: string;
    currency: Currency;
    description: string;
    plainExplainer: string;
    isBenchmark?: boolean;
    latestPriceMinor: bigint;
    previousCloseMinor: bigint;
    peRatio: string | null;
    news: Array<{ headline: string; summary: string; sourceName: string; sentiment: string }>;
  }> = [
    {
      symbol: "RELIANCE.NS",
      name: "Reliance Industries",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Energy & Telecom",
      currency: "INR",
      description:
        "Large Indian conglomerate spanning telecom, retail stores, and energy refining.",
      plainExplainer:
        "You are looking at one of India's biggest businesses, earning revenue across mobile telecom (Jio), retail stores, and energy.",
      latestPriceMinor: BigInt(294050),
      previousCloseMinor: BigInt(291800),
      peRatio: "27.40",
      news: [
        {
          headline: "Retail and telecom segments lead steady quarterly subscriber growth",
          summary:
            "Consumer retail footfall and digital data usage continued expanding across major cities.",
          sourceName: "Market Digest (Simulated)",
          sentiment: "positive",
        },
        {
          headline: "Clean energy facility expansion stays on multi-year timeline",
          summary:
            "Capital spending remains focused on solar manufacturing and battery storage capacity.",
          sourceName: "India Business Desk (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "TCS.NS",
      name: "Tata Consultancy Services",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Technology",
      currency: "INR",
      description: "Global IT consulting and software services leader headquartered in Mumbai.",
      plainExplainer:
        "TCS builds and maintains software and cloud systems for major banks, airlines, and retailers worldwide.",
      latestPriceMinor: BigInt(412500),
      previousCloseMinor: BigInt(414200),
      peRatio: "30.80",
      news: [
        {
          headline: "European banking clients extend multi-year cloud migration deals",
          summary:
            "Long-term software outsourcing contracts add visibility to steady recurring revenue.",
          sourceName: "Tech Ledger (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "HDFCBANK.NS",
      name: "HDFC Bank",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Banking & Finance",
      currency: "INR",
      description: "India's largest private-sector bank serving households and businesses.",
      plainExplainer:
        "HDFC Bank takes savings deposits and earns interest on home, car, and business loans.",
      latestPriceMinor: BigInt(174225),
      previousCloseMinor: BigInt(172900),
      peRatio: "19.20",
      news: [
        {
          headline: "Deposit growth paces ahead as branch network deepens in tier-2 towns",
          summary: "Retail savings inflows help keep funding costs steady.",
          sourceName: "Banking Pulse (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "INFY.NS",
      name: "Infosys",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Technology",
      currency: "INR",
      description: "Global digital consulting and enterprise technology services firm.",
      plainExplainer:
        "Infosys helps large global companies modernize websites, apps, and automated data workflows.",
      latestPriceMinor: BigInt(188540),
      previousCloseMinor: BigInt(187100),
      peRatio: "28.10",
      news: [
        {
          headline: "Enterprise automation projects show steady demand across global clients",
          summary: "Clients focus spending on workflow efficiency and cost savings.",
          sourceName: "Market Digest (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "ITC.NS",
      name: "ITC Limited",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Consumer Goods",
      currency: "INR",
      description:
        "Diversified Indian consumer staples, packaged foods, hotels, and paper company.",
      plainExplainer:
        "Known for everyday grocery staples, snacks, notebooks, and hotels — a classic slower-moving consumer business.",
      latestPriceMinor: BigInt(47860),
      previousCloseMinor: BigInt(47620),
      peRatio: "27.90",
      news: [
        {
          headline: "Packaged food brands expand rural distribution reach",
          summary: "Everyday snack and staple categories posted resilient volumes.",
          sourceName: "Consumer Wire (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "NIFTYBEES.NS",
      name: "Nippon India Nifty 50 ETF",
      exchange: "NSE",
      assetType: "ETF",
      sector: "Broad Market Bundle",
      currency: "INR",
      description: "Index ETF tracking India's 50 largest listed companies in one single unit.",
      plainExplainer:
        "Buying one unit of NIFTYBEES spreads your money across India's 50 largest companies automatically.",
      latestPriceMinor: BigInt(26840),
      previousCloseMinor: BigInt(26690),
      peRatio: null,
      news: [
        {
          headline: "Broad Indian large-cap bundle holds steady amid mixed global cues",
          summary:
            "Diversified weights across banking, IT, and energy cushion single-stock swings.",
          sourceName: "Index Watch (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "GOLDBEES.NS",
      name: "Nippon India Gold ETF",
      exchange: "NSE",
      assetType: "COMMODITY",
      sector: "Precious Metals",
      currency: "INR",
      description: "Exchange-traded fund tracking domestic physical gold prices.",
      plainExplainer:
        "GOLDBEES mirrors the price of physical gold in small affordable units — often used as a calm portfolio cushion.",
      latestPriceMinor: BigInt(6285),
      previousCloseMinor: BigInt(6250),
      peRatio: null,
      news: [
        {
          headline: "Gold holds steady as savers seek diversified protection",
          summary:
            "Central bank reserves and festive demand keep steady interest in precious metals.",
          sourceName: "Metals Brief (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "ICICIBANK.NS",
      name: "ICICI Bank",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Banking",
      currency: "INR",
      description:
        "Leading Indian retail and corporate bank with strong digital UPI & lending growth.",
      plainExplainer:
        "ICICI Bank takes deposits across India and lends carefully to households and businesses.",
      latestPriceMinor: BigInt(129540),
      previousCloseMinor: BigInt(128400),
      peRatio: "18.80",
      news: [
        {
          headline: "Retail banking and digital loan originations stay resilient",
          summary: "Steady asset quality supports healthy net interest income.",
          sourceName: "Banking Pulse (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "TATAMOTORS.NS",
      name: "Tata Motors",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Automotive & EV",
      currency: "INR",
      description: "Major Indian car, commercial truck, and passenger electric-vehicle maker.",
      plainExplainer:
        "Tata Motors builds commercial fleets, SUVs, and India's popular Nexon & Tiago EV range.",
      latestPriceMinor: BigInt(92580),
      previousCloseMinor: BigInt(93400),
      peRatio: "11.40",
      news: [
        {
          headline: "Passenger EV bookings expand across tier-1 and tier-2 Indian cities",
          summary: "Auto sales move noticeably with monthly showroom demand and commodity costs.",
          sourceName: "Auto Brief (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "SUNPHARMA.NS",
      name: "Sun Pharmaceutical",
      exchange: "NSE",
      assetType: "STOCK",
      sector: "Healthcare",
      currency: "INR",
      description: "India's largest pharmaceutical company producing specialty medicines.",
      plainExplainer:
        "People need essential medicines in all seasons, making healthcare businesses steadier during downturns.",
      latestPriceMinor: BigInt(181050),
      previousCloseMinor: BigInt(179800),
      peRatio: "34.20",
      news: [
        {
          headline: "Specialty medicine sales show steady defensive growth",
          summary: "Healthcare revenues tend to fluctuate less than cyclical manufacturing.",
          sourceName: "Pharma Watch (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "JUNIORBEES.NS",
      name: "Nippon India Nifty Next 50 ETF",
      exchange: "NSE",
      assetType: "ETF",
      sector: "Broad Market Bundle",
      currency: "INR",
      description: "Index ETF tracking India's next 50 largest rising companies ranked 51–100.",
      plainExplainer:
        "JUNIORBEES owns the 50 rising Indian firms just below Nifty 50 — often higher growth and wider swings.",
      latestPriceMinor: BigInt(74850),
      previousCloseMinor: BigInt(74320),
      peRatio: null,
      news: [
        {
          headline: "Next-50 basket broadens exposure beyond banking-heavy blue chips",
          summary: "Spreads investment across emerging industrial, consumer, and fintech leaders.",
          sourceName: "Index Watch (Simulated)",
          sentiment: "positive",
        },
      ],
    },
    {
      symbol: "GILT5YBEES.NS",
      name: "Nippon India 5-Year Gilt ETF",
      exchange: "NSE",
      assetType: "BOND",
      sector: "Government Bonds",
      currency: "INR",
      description:
        "Indian central government 5-year bond ETF designed for steady income stability.",
      plainExplainer:
        "GILT5YBEES lends money to the Government of India over 5-year bonds — keeping a calmer anchor in your portfolio.",
      latestPriceMinor: BigInt(5840),
      previousCloseMinor: BigInt(5835),
      peRatio: null,
      news: [
        {
          headline: "Government bond yields stay anchored ahead of RBI policy review",
          summary:
            "Sovereign gilt instruments prioritize predictable interest and principal safety.",
          sourceName: "Fixed Income Brief (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "LIQUIDBEES.NS",
      name: "Nippon India Liquid ETF",
      exchange: "NSE",
      assetType: "BOND",
      sector: "Liquid Debt",
      currency: "INR",
      description: "Overnight Indian treasury & money-market ETF behaving like calm parking cash.",
      plainExplainer:
        "LIQUIDBEES invests in ultra-short overnight government bills — used to park cash temporarily while planning entries.",
      latestPriceMinor: BigInt(100005),
      previousCloseMinor: BigInt(100000),
      peRatio: null,
      news: [
        {
          headline: "Overnight call money rates keep liquid ETFs near flat daily movement",
          summary:
            "Minimal price volatility demonstrates how short-maturity cash substitutes work.",
          sourceName: "Fixed Income Brief (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "BTC-SIM",
      name: "Bitcoin Educational Tracker",
      exchange: "SIM",
      assetType: "CRYPTO_BASICS",
      sector: "Digital Assets",
      currency: "INR",
      description:
        "Simulated 24/7 educational tracker demonstrating high-volatility digital asset swings in rupees.",
      plainExplainer:
        "A 24/7 educational simulation in INR so you can observe how digital assets swing far wider than NSE blue chips.",
      latestPriceMinor: BigInt(791280000),
      previousCloseMinor: BigInt(779520000),
      peRatio: null,
      news: [
        {
          headline: "24/7 simulated digital asset tracker highlights wide intraday swings",
          summary:
            "Unlike NSE hours, digital assets trade round the clock without circuit breakers.",
          sourceName: "Crypto Basics Lab (Simulated)",
          sentiment: "neutral",
        },
      ],
    },
    {
      symbol: "^NSEI",
      name: "Nifty 50 Index",
      exchange: "INDEX",
      assetType: "INDEX",
      sector: "Benchmark",
      currency: "INR",
      description: "India's flagship 50-company NSE benchmark index.",
      plainExplainer: "Scoreboard tracking India's 50 largest listed NSE companies.",
      isBenchmark: true,
      latestPriceMinor: BigInt(2461000),
      previousCloseMinor: BigInt(2452000),
      peRatio: "22.50",
      news: [],
    },
    {
      symbol: "^BSESN",
      name: "BSE Sensex Index",
      exchange: "INDEX",
      assetType: "INDEX",
      sector: "Benchmark",
      currency: "INR",
      description: "India's classic 30-company BSE market benchmark index.",
      plainExplainer: "Scoreboard tracking 30 well-established Indian companies on BSE.",
      isBenchmark: true,
      latestPriceMinor: BigInt(8142000),
      previousCloseMinor: BigInt(8115000),
      peRatio: "23.10",
      news: [],
    },
  ];

  // Clean up unheld non-Indian legacy symbols if upgrading an older database
  await prisma.instrument.deleteMany({
    where: {
      symbol: {
        in: ["AAPL", "MSFT", "NVDA", "GOOGL", "SPY", "BND", "GLD", "^GSPC", "SPY-CALL-SIM"],
      },
      holdings: { none: {} },
      orders: { none: {} },
      trades: { none: {} },
    },
  });

  for (const item of items) {
    const inst = await prisma.instrument.upsert({
      where: { symbol: item.symbol },
      update: {
        name: item.name,
        exchange: item.exchange,
        assetType: item.assetType,
        sector: item.sector,
        currency: item.currency,
        description: item.description,
        plainExplainer: item.plainExplainer,
        isBenchmark: Boolean(item.isBenchmark),
        latestPriceMinor: item.latestPriceMinor,
        previousCloseMinor: item.previousCloseMinor,
        dayHighMinor: (item.latestPriceMinor * BigInt(1012)) / BigInt(1000),
        dayLowMinor: (item.latestPriceMinor * BigInt(988)) / BigInt(1000),
        peRatio: item.peRatio,
      },
      create: {
        symbol: item.symbol,
        name: item.name,
        exchange: item.exchange,
        assetType: item.assetType,
        sector: item.sector,
        currency: item.currency,
        description: item.description,
        plainExplainer: item.plainExplainer,
        isBenchmark: Boolean(item.isBenchmark),
        latestPriceMinor: item.latestPriceMinor,
        previousCloseMinor: item.previousCloseMinor,
        dayHighMinor: (item.latestPriceMinor * BigInt(1012)) / BigInt(1000),
        dayLowMinor: (item.latestPriceMinor * BigInt(988)) / BigInt(1000),
        volume: BigInt(950_000),
        peRatio: item.peRatio,
      },
    });

    const existingNews = await prisma.newsItem.count({ where: { instrumentId: inst.id } });
    if (existingNews === 0 && item.news.length > 0) {
      for (let i = 0; i < item.news.length; i++) {
        const n = item.news[i]!;
        await prisma.newsItem.create({
          data: {
            instrumentId: inst.id,
            headline: n.headline,
            summary: n.summary,
            sourceName: n.sourceName,
            sentiment: n.sentiment,
            publishedAt: new Date(Date.now() - (i + 1) * 4 * 3600 * 1000),
          },
        });
      }
    }
  }
}

async function seedBadgesAndUsers() {
  const badges = [
    {
      slug: "first-lesson",
      title: "First step",
      description: "Finished your first learning lesson.",
      iconName: "BookOpen",
      category: "learning",
      criteriaJson: { lessonsCompleted: 1 },
    },
    {
      slug: "course-grad",
      title: "Foundations graduate",
      description: "Passed a full course quiz with 70% or higher.",
      iconName: "Award",
      category: "learning",
      criteriaJson: { quizzesPassed: 1 },
    },
    {
      slug: "first-trade",
      title: "First simulated trade",
      description: "Placed and completed your first virtual trade.",
      iconName: "TrendingUp",
      category: "trading",
      criteriaJson: { tradesCompleted: 1 },
    },
  ];

  for (const b of badges) {
    await prisma.badge.upsert({
      where: { slug: b.slug },
      update: b,
      create: b,
    });
  }

  // Seed documented demo learner + demo admin
  const learnerHash = await bcrypt.hash("LearnSafe123!", 11);
  const adminHash = await bcrypt.hash("AdminIdkStock123!", 11);

  const learner = await prisma.user.upsert({
    where: { email: "learner@idkstock.demo" },
    update: {},
    create: {
      email: "learner@idkstock.demo",
      name: "Aarav Mehta",
      passwordHash: learnerHash,
      role: "LEARNER",
      profile: {
        create: {
          experienceLevel: "never_invested",
          goals: ["grow_wealth", "learn_basics"],
          riskComfort: "balanced",
          weeklyTimeMinutes: 45,
          skillLevel: "BEGINNER",
          preferredCurrency: "INR",
          onboardingCompleted: true,
          tourCompleted: false,
          xp: 55,
          currentStreak: 2,
          longestStreak: 2,
          lastActiveDate: new Date(),
          recommendedCourseIds: ["foundations", "markets-101"],
        },
      },
      portfolios: {
        create: {
          name: "My first portfolio",
          styleLabel: "Balanced",
          currency: "INR",
          startingCashMinor: BRAND.defaultStartingCash.INR,
          cashBalanceMinor: BRAND.defaultStartingCash.INR,
          isDefault: true,
        },
      },
      watchlists: {
        create: {
          name: "Starter watchlist",
          isDefault: true,
        },
      },
    },
  });

  // Add default watchlist items if empty
  const wl = await prisma.watchlist.findFirst({ where: { userId: learner.id, isDefault: true } });
  if (wl) {
    const count = await prisma.watchlistItem.count({ where: { watchlistId: wl.id } });
    if (count === 0) {
      const starters = await prisma.instrument.findMany({
        where: {
          symbol: {
            in: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "NIFTYBEES.NS", "GOLDBEES.NS"],
          },
        },
      });
      for (const inst of starters) {
        await prisma.watchlistItem.create({
          data: { watchlistId: wl.id, instrumentId: inst.id },
        });
      }
    }
  }

  await prisma.user.upsert({
    where: { email: "admin@idkstock.demo" },
    update: { passwordHash: adminHash, name: "idkStock Admin" },
    create: {
      email: "admin@idkstock.demo",
      name: "idkStock Admin",
      passwordHash: adminHash,
      role: "ADMIN",
      profile: {
        create: {
          experienceLevel: "some_experience",
          goals: ["learn_basics"],
          riskComfort: "balanced",
          weeklyTimeMinutes: 60,
          skillLevel: "SOME_KNOWLEDGE",
          preferredCurrency: "INR",
          onboardingCompleted: true,
          tourCompleted: true,
        },
      },
      portfolios: {
        create: {
          name: "Admin Sandbox",
          styleLabel: "Balanced",
          currency: "INR",
          startingCashMinor: BRAND.defaultStartingCash.INR,
          cashBalanceMinor: BRAND.defaultStartingCash.INR,
          isDefault: true,
        },
      },
    },
  });
}

async function main() {
  await seedGlossary();
  await seedCurriculum();
  await seedInstruments();
  await seedBadgesAndUsers();
  await seedPhase2(prisma);
  await seedPhase3(prisma);
  console.log("Seed completed successfully.");
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
