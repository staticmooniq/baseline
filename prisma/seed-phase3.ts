import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { BRAND } from "../src/lib/brand";

export async function seedPhase3(prisma: PrismaClient) {
  // 1. Mark curated tickers for optional real market adapter
  await prisma.instrument.updateMany({
    where: {
      symbol: {
        in: ["RELIANCE.NS", "TCS.NS", "HDFCBANK.NS", "INFY.NS", "AAPL", "MSFT", "NVDA", "SPY"],
      },
    },
    data: { isCuratedReal: true },
  });

  // 2. Wire unlock gates to courses & their final quizzes
  const unlockMap = [
    { slug: "strategy-and-risk", feature: "SHORTING" as const },
    { slug: "portfolio-management", feature: "LEVERAGE" as const },
    { slug: "analysis", feature: "OPTIONS_STYLE" as const },
  ];

  for (const item of unlockMap) {
    const course = await prisma.course.findUnique({ where: { slug: item.slug } });
    if (course) {
      await prisma.course.update({
        where: { id: course.id },
        data: { unlockFeature: item.feature },
      });
      await prisma.quiz.updateMany({
        where: { courseId: course.id, isCourseFinal: true },
        data: { unlockFeature: item.feature },
      });
    }
  }

  // 3. Seed options-style gated instruments
  const gatedInstruments = [
    {
      symbol: "NIFTY-OPT-SIM",
      name: "Nifty Options-Style Practice Tracker",
      exchange: "SIM" as const,
      assetType: "ETF" as const,
      sector: "Options-Style Practice",
      currency: "INR" as const,
      description:
        "Educational options-style call payoff simulator illustrating amplified upside and full premium risk.",
      plainExplainer:
        "Unlocked after Analysis: lets you practise how options-style contracts move faster than the underlying index — and why sizing small matters.",
      unlockFeature: "OPTIONS_STYLE" as const,
      latestPriceMinor: BigInt(18500),
      previousCloseMinor: BigInt(17900),
    },
    {
      symbol: "SPY-CALL-SIM",
      name: "S&P 500 Options-Style Practice Tracker",
      exchange: "SIM" as const,
      assetType: "ETF" as const,
      sector: "Options-Style Practice",
      currency: "USD" as const,
      description:
        "Educational US options-style payoff tracker showing how time and volatility move contract prices.",
      plainExplainer:
        "Unlocked after Analysis: demonstrates leveraged upside and time-decay risk inside a safe simulation.",
      unlockFeature: "OPTIONS_STYLE" as const,
      latestPriceMinor: BigInt(1450),
      previousCloseMinor: BigInt(1410),
    },
  ];

  for (const gi of gatedInstruments) {
    await prisma.instrument.upsert({
      where: { symbol: gi.symbol },
      update: {
        ...gi,
        dayHighMinor: (gi.latestPriceMinor * BigInt(103)) / BigInt(100),
        dayLowMinor: (gi.latestPriceMinor * BigInt(97)) / BigInt(100),
      },
      create: {
        ...gi,
        dayHighMinor: (gi.latestPriceMinor * BigInt(103)) / BigInt(100),
        dayLowMinor: (gi.latestPriceMinor * BigInt(97)) / BigInt(100),
        volume: BigInt(125_000),
      },
    });
  }

  // 4. Seed Active Weekly Challenge
  const now = new Date();
  const weekStart = new Date(now.getTime() - 2 * 24 * 3600 * 1000);
  const weekEnd = new Date(now.getTime() + 5 * 24 * 3600 * 1000);

  const weeklyChallenge = await prisma.challenge.upsert({
    where: { slug: "calm-growth-weekly" },
    update: {
      startsAt: weekStart,
      endsAt: weekEnd,
      status: "ACTIVE",
    },
    create: {
      slug: "calm-growth-weekly",
      title: "Calm Growth Weekly Challenge",
      description:
        "Grow a fresh ₹10,00,000 sandbox without wild swings. Ranked by return for the risk you took — not lucky all-in bets.",
      startsAt: weekStart,
      endsAt: weekEnd,
      currency: "INR",
      startingCashMinor: BRAND.defaultStartingCash.INR,
      status: "ACTIVE",
    },
  });

  // 5. Seed 3 Frozen Historical Scenarios
  const scenarios = [
    {
      slug: "2008-financial-crash",
      title: "2008 Global Crash",
      subtitle: "Sept 2008 – May 2009",
      description:
        "Experience a steep 40% stock downturn across 12 simulated checkpoints and see how cash, steady bonds, and gold cushioned portfolios.",
      periodLabel: "2008 – 2009",
      currency: "USD" as const,
      startingCashMinor: BRAND.defaultStartingCash.USD,
      frozenDataJson: {
        steps: [
          { label: "Sep 2008 W1", prices: { SPY: 125.0, BND: 76.2, GLD: 82.0, AAPL: 21.5 } },
          { label: "Sep 2008 W3", prices: { SPY: 118.4, BND: 76.8, GLD: 85.4, AAPL: 18.9 } },
          { label: "Oct 2008 W2", prices: { SPY: 94.6, BND: 74.5, GLD: 81.2, AAPL: 14.2 } },
          { label: "Nov 2008 W2", prices: { SPY: 86.2, BND: 75.9, GLD: 74.8, AAPL: 13.1 } },
          { label: "Dec 2008 W3", prices: { SPY: 88.9, BND: 78.4, GLD: 83.6, AAPL: 12.6 } },
          { label: "Jan 2009 W3", prices: { SPY: 83.1, BND: 77.8, GLD: 88.5, AAPL: 12.9 } },
          { label: "Feb 2009 W3", prices: { SPY: 75.4, BND: 77.1, GLD: 94.2, AAPL: 13.4 } },
          { label: "Mar 2009 W1", prices: { SPY: 68.9, BND: 76.5, GLD: 91.0, AAPL: 12.4 } },
          { label: "Mar 2009 W4", prices: { SPY: 81.5, BND: 77.9, GLD: 91.8, AAPL: 15.2 } },
          { label: "Apr 2009 W3", prices: { SPY: 86.4, BND: 78.2, GLD: 87.9, AAPL: 17.8 } },
          { label: "May 2009 W2", prices: { SPY: 90.8, BND: 78.6, GLD: 91.4, AAPL: 19.1 } },
          { label: "Jun 2009 W1", prices: { SPY: 94.2, BND: 78.1, GLD: 95.3, AAPL: 20.6 } },
        ],
      },
    },
    {
      slug: "2020-covid-drop-recovery",
      title: "2020 COVID Drop & Recovery",
      subtitle: "Feb 2020 – Aug 2020",
      description:
        "Live through the fastest 30% drop in modern history followed by a sharp V-shaped rebound — test staying calm vs panic selling.",
      periodLabel: "Feb – Aug 2020",
      currency: "USD" as const,
      startingCashMinor: BRAND.defaultStartingCash.USD,
      frozenDataJson: {
        steps: [
          { label: "Feb 2020 W2", prices: { SPY: 336.0, BND: 85.4, GLD: 148.0, MSFT: 184.0 } },
          { label: "Feb 2020 W4", prices: { SPY: 296.0, BND: 86.9, GLD: 149.2, MSFT: 162.0 } },
          { label: "Mar 2020 W2", prices: { SPY: 269.0, BND: 83.2, GLD: 143.5, MSFT: 151.0 } },
          { label: "Mar 2020 W4", prices: { SPY: 228.5, BND: 82.8, GLD: 146.1, MSFT: 137.0 } },
          { label: "Apr 2020 W2", prices: { SPY: 274.2, BND: 86.5, GLD: 161.4, MSFT: 165.0 } },
          { label: "May 2020 W2", prices: { SPY: 288.6, BND: 87.2, GLD: 163.8, MSFT: 183.0 } },
          { label: "Jun 2020 W2", prices: { SPY: 304.8, BND: 87.9, GLD: 162.5, MSFT: 194.0 } },
          { label: "Jul 2020 W2", prices: { SPY: 318.5, BND: 88.6, GLD: 170.2, MSFT: 208.0 } },
          { label: "Aug 2020 W2", prices: { SPY: 337.2, BND: 88.9, GLD: 182.4, MSFT: 213.0 } },
          { label: "Aug 2020 W4", prices: { SPY: 348.5, BND: 88.5, GLD: 184.1, MSFT: 226.0 } },
        ],
      },
    },
    {
      slug: "steady-bull-run",
      title: "Multi-Year Bull Run",
      subtitle: "2023 – 2024 Expansion",
      description:
        "Practise riding a steady upward market without overtrading or selling winners too early.",
      periodLabel: "2023 – 2024",
      currency: "INR" as const,
      startingCashMinor: BRAND.defaultStartingCash.INR,
      frozenDataJson: {
        steps: [
          {
            label: "Q1 2023",
            prices: {
              "NIFTYBEES.NS": 196.0,
              "GOLDBEES.NS": 49.5,
              "TCS.NS": 3240.0,
              "HDFCBANK.NS": 1605.0,
            },
          },
          {
            label: "Q2 2023",
            prices: {
              "NIFTYBEES.NS": 208.5,
              "GOLDBEES.NS": 51.2,
              "TCS.NS": 3310.0,
              "HDFCBANK.NS": 1655.0,
            },
          },
          {
            label: "Q3 2023",
            prices: {
              "NIFTYBEES.NS": 217.2,
              "GOLDBEES.NS": 50.8,
              "TCS.NS": 3520.0,
              "HDFCBANK.NS": 1540.0,
            },
          },
          {
            label: "Q4 2023",
            prices: {
              "NIFTYBEES.NS": 236.4,
              "GOLDBEES.NS": 54.1,
              "TCS.NS": 3790.0,
              "HDFCBANK.NS": 1695.0,
            },
          },
          {
            label: "Q1 2024",
            prices: {
              "NIFTYBEES.NS": 244.8,
              "GOLDBEES.NS": 57.6,
              "TCS.NS": 3910.0,
              "HDFCBANK.NS": 1455.0,
            },
          },
          {
            label: "Q2 2024",
            prices: {
              "NIFTYBEES.NS": 258.1,
              "GOLDBEES.NS": 61.2,
              "TCS.NS": 3985.0,
              "HDFCBANK.NS": 1680.0,
            },
          },
          {
            label: "Q3 2024",
            prices: {
              "NIFTYBEES.NS": 272.4,
              "GOLDBEES.NS": 63.4,
              "TCS.NS": 4260.0,
              "HDFCBANK.NS": 1735.0,
            },
          },
          {
            label: "Q4 2024",
            prices: {
              "NIFTYBEES.NS": 268.4,
              "GOLDBEES.NS": 62.85,
              "TCS.NS": 4125.0,
              "HDFCBANK.NS": 1742.25,
            },
          },
        ],
      },
    },
  ];

  for (const s of scenarios) {
    await prisma.scenario.upsert({
      where: { slug: s.slug },
      update: s,
      create: s,
    });
  }

  // 6. Seed public community peers, leaderboard snapshots & starter lesson discussion
  const peerPass = await bcrypt.hash("PeerDemo123!", 11);
  const peers = [
    {
      email: "ananya.peer@baseline.demo",
      name: "Ananya Verma",
      collegeOrGroup: "Delhi Commerce Lab",
      bio: "Learning broad ETF allocation and calm long-term saving.",
      score: "1.82",
      ret: "9.40",
      dd: "3.10",
    },
    {
      email: "rohan.peer@baseline.demo",
      name: "Rohan Kulkarni",
      collegeOrGroup: "Mumbai Commerce Lab",
      bio: "Testing steady monthly SIP habits and gold buffers.",
      score: "1.54",
      ret: "7.80",
      dd: "4.20",
    },
  ];

  const learner = await prisma.user.findUnique({ where: { email: "learner@baseline.demo" } });
  if (learner) {
    await prisma.profile.update({
      where: { userId: learner.id },
      data: {
        collegeOrGroup: "Mumbai Commerce Lab",
        isPublicProfile: true,
        bio: "Building finance fundamentals from zero.",
      },
    });
  }

  for (let i = 0; i < peers.length; i++) {
    const p = peers[i]!;
    const peerUser = await prisma.user.upsert({
      where: { email: p.email },
      update: {},
      create: {
        email: p.email,
        name: p.name,
        passwordHash: peerPass,
        role: "LEARNER",
        profile: {
          create: {
            skillLevel: "BEGINNER",
            preferredCurrency: "INR",
            onboardingCompleted: true,
            tourCompleted: true,
            xp: 180 - i * 30,
            currentStreak: 5 - i,
            isPublicProfile: true,
            collegeOrGroup: p.collegeOrGroup,
            bio: p.bio,
          },
        },
        portfolios: {
          create: {
            name: "Balanced Study Portfolio",
            styleLabel: "Balanced",
            currency: "INR",
            startingCashMinor: BRAND.defaultStartingCash.INR,
            cashBalanceMinor: BRAND.defaultStartingCash.INR,
            isDefault: true,
          },
        },
      },
    });

    // Seed leaderboard snapshot + challenge entry if missing
    const existingSnap = await prisma.leaderboardSnapshot.findFirst({
      where: { userId: peerUser.id, periodKey: "current" },
    });
    if (!existingSnap) {
      await prisma.leaderboardSnapshot.create({
        data: {
          scope: "GLOBAL",
          groupName: p.collegeOrGroup,
          periodKey: "current",
          userId: peerUser.id,
          rank: i + 1,
          riskAdjustedScore: p.score,
          totalReturnPercent: p.ret,
          maxDrawdownPercent: p.dd,
        },
      });
    }

    const existingChallengePort = await prisma.portfolio.findFirst({
      where: { userId: peerUser.id, challengeId: weeklyChallenge.id },
    });
    if (!existingChallengePort) {
      const chPort = await prisma.portfolio.create({
        data: {
          userId: peerUser.id,
          name: `${weeklyChallenge.title} Sandbox`,
          styleLabel: "Challenge",
          currency: "INR",
          startingCashMinor: weeklyChallenge.startingCashMinor,
          cashBalanceMinor: weeklyChallenge.startingCashMinor,
          isChallengeSandbox: true,
          challengeId: weeklyChallenge.id,
        },
      });
      await prisma.challengeEntry.create({
        data: {
          challengeId: weeklyChallenge.id,
          userId: peerUser.id,
          portfolioId: chPort.id,
          returnPercent: p.ret,
          riskAdjustedScore: p.score,
          maxDrawdownPercent: p.dd,
          rank: i + 1,
        },
      });
    }
  }

  // Starter discussion thread on Lesson 1
  const firstLesson = await prisma.lesson.findUnique({ where: { slug: "what-money-really-does" } });
  const peerOne = await prisma.user.findUnique({ where: { email: "ananya.peer@baseline.demo" } });
  if (firstLesson && peerOne) {
    const count = await prisma.thread.count({ where: { lessonId: firstLesson.id } });
    if (count === 0) {
      const th = await prisma.thread.create({
        data: {
          lessonId: firstLesson.id,
          authorId: peerOne.id,
          title: "What emergency buffer size feels comfortable before investing?",
          body: "After trying the inflation slider, keeping 4 months of everyday expenses in a savings account and investing the rest felt realistic to me. Curious how others balance this.",
          isPinned: true,
        },
      });
      if (learner) {
        await prisma.comment.create({
          data: {
            threadId: th.id,
            authorId: learner.id,
            body: "Agreed — knowing my urgent cash is untouched makes watching market ups and downs much calmer.",
          },
        });
      }
    }
  }
}
