import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { BRAND } from "../src/lib/brand";

export async function seedPhase3(prisma: PrismaClient) {
  // 1. Mark curated NSE tickers for optional real market adapter
  await prisma.instrument.updateMany({
    where: {
      symbol: {
        in: [
          "RELIANCE.NS",
          "TCS.NS",
          "HDFCBANK.NS",
          "INFY.NS",
          "ICICIBANK.NS",
          "ITC.NS",
          "NIFTYBEES.NS",
          "GOLDBEES.NS",
        ],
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
      symbol: "BANKNIFTY-OPT-SIM",
      name: "Nifty Bank Options-Style Practice Tracker",
      exchange: "SIM" as const,
      assetType: "ETF" as const,
      sector: "Options-Style Practice",
      currency: "INR" as const,
      description:
        "Educational Indian banking-index options-style payoff tracker showing how time and volatility move contract prices.",
      plainExplainer:
        "Unlocked after Analysis: demonstrates leveraged upside and time-decay risk inside a safe rupee simulation.",
      unlockFeature: "OPTIONS_STYLE" as const,
      latestPriceMinor: BigInt(24500),
      previousCloseMinor: BigInt(23900),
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
      title: "2008 Global Market Shock (India Replay)",
      subtitle: "Sept 2008 – May 2009",
      description:
        "Experience a steep 40% Indian market downturn in INR across 12 checkpoints and see how cash, gilt bonds, and gold cushioned portfolios.",
      periodLabel: "2008 – 2009",
      currency: "INR" as const,
      startingCashMinor: BRAND.defaultStartingCash.INR,
      frozenDataJson: {
        steps: [
          {
            label: "Sep 2008 W1",
            prices: {
              "NIFTYBEES.NS": 442.0,
              "GILT5YBEES.NS": 31.2,
              "GOLDBEES.NS": 13.4,
              "RELIANCE.NS": 510.0,
            },
          },
          {
            label: "Sep 2008 W3",
            prices: {
              "NIFTYBEES.NS": 408.0,
              "GILT5YBEES.NS": 31.5,
              "GOLDBEES.NS": 13.9,
              "RELIANCE.NS": 465.0,
            },
          },
          {
            label: "Oct 2008 W2",
            prices: {
              "NIFTYBEES.NS": 325.0,
              "GILT5YBEES.NS": 30.8,
              "GOLDBEES.NS": 13.2,
              "RELIANCE.NS": 352.0,
            },
          },
          {
            label: "Nov 2008 W2",
            prices: {
              "NIFTYBEES.NS": 292.0,
              "GILT5YBEES.NS": 31.4,
              "GOLDBEES.NS": 12.6,
              "RELIANCE.NS": 310.0,
            },
          },
          {
            label: "Dec 2008 W3",
            prices: {
              "NIFTYBEES.NS": 304.0,
              "GILT5YBEES.NS": 32.6,
              "GOLDBEES.NS": 13.7,
              "RELIANCE.NS": 328.0,
            },
          },
          {
            label: "Jan 2009 W3",
            prices: {
              "NIFTYBEES.NS": 286.0,
              "GILT5YBEES.NS": 32.4,
              "GOLDBEES.NS": 14.3,
              "RELIANCE.NS": 312.0,
            },
          },
          {
            label: "Feb 2009 W3",
            prices: {
              "NIFTYBEES.NS": 274.0,
              "GILT5YBEES.NS": 32.1,
              "GOLDBEES.NS": 15.1,
              "RELIANCE.NS": 318.0,
            },
          },
          {
            label: "Mar 2009 W1",
            prices: {
              "NIFTYBEES.NS": 258.0,
              "GILT5YBEES.NS": 31.9,
              "GOLDBEES.NS": 14.8,
              "RELIANCE.NS": 296.0,
            },
          },
          {
            label: "Mar 2009 W4",
            prices: {
              "NIFTYBEES.NS": 302.0,
              "GILT5YBEES.NS": 32.3,
              "GOLDBEES.NS": 14.9,
              "RELIANCE.NS": 368.0,
            },
          },
          {
            label: "Apr 2009 W3",
            prices: {
              "NIFTYBEES.NS": 338.0,
              "GILT5YBEES.NS": 32.5,
              "GOLDBEES.NS": 14.4,
              "RELIANCE.NS": 420.0,
            },
          },
          {
            label: "May 2009 W2",
            prices: {
              "NIFTYBEES.NS": 374.0,
              "GILT5YBEES.NS": 32.8,
              "GOLDBEES.NS": 14.8,
              "RELIANCE.NS": 462.0,
            },
          },
          {
            label: "Jun 2009 W1",
            prices: {
              "NIFTYBEES.NS": 425.0,
              "GILT5YBEES.NS": 32.7,
              "GOLDBEES.NS": 15.2,
              "RELIANCE.NS": 505.0,
            },
          },
        ],
      },
    },
    {
      slug: "2020-covid-drop-recovery",
      title: "2020 COVID Drop & Recovery (India Replay)",
      subtitle: "Feb 2020 – Aug 2020",
      description:
        "Live through the fastest 35% Nifty crash in modern Indian market history followed by a sharp rebound — test staying calm vs panic selling.",
      periodLabel: "Feb – Aug 2020",
      currency: "INR" as const,
      startingCashMinor: BRAND.defaultStartingCash.INR,
      frozenDataJson: {
        steps: [
          {
            label: "Feb 2020 W2",
            prices: {
              "NIFTYBEES.NS": 131.0,
              "GILT5YBEES.NS": 44.2,
              "GOLDBEES.NS": 36.1,
              "TCS.NS": 2180.0,
            },
          },
          {
            label: "Feb 2020 W4",
            prices: {
              "NIFTYBEES.NS": 119.5,
              "GILT5YBEES.NS": 44.6,
              "GOLDBEES.NS": 37.0,
              "TCS.NS": 1995.0,
            },
          },
          {
            label: "Mar 2020 W2",
            prices: {
              "NIFTYBEES.NS": 103.0,
              "GILT5YBEES.NS": 43.9,
              "GOLDBEES.NS": 36.2,
              "TCS.NS": 1820.0,
            },
          },
          {
            label: "Mar 2020 W4",
            prices: {
              "NIFTYBEES.NS": 86.5,
              "GILT5YBEES.NS": 44.1,
              "GOLDBEES.NS": 36.8,
              "TCS.NS": 1650.0,
            },
          },
          {
            label: "Apr 2020 W2",
            prices: {
              "NIFTYBEES.NS": 99.8,
              "GILT5YBEES.NS": 45.2,
              "GOLDBEES.NS": 39.4,
              "TCS.NS": 1840.0,
            },
          },
          {
            label: "May 2020 W2",
            prices: {
              "NIFTYBEES.NS": 102.4,
              "GILT5YBEES.NS": 45.8,
              "GOLDBEES.NS": 40.6,
              "TCS.NS": 1965.0,
            },
          },
          {
            label: "Jun 2020 W2",
            prices: {
              "NIFTYBEES.NS": 110.2,
              "GILT5YBEES.NS": 46.1,
              "GOLDBEES.NS": 41.2,
              "TCS.NS": 2045.0,
            },
          },
          {
            label: "Jul 2020 W2",
            prices: {
              "NIFTYBEES.NS": 116.5,
              "GILT5YBEES.NS": 46.5,
              "GOLDBEES.NS": 42.9,
              "TCS.NS": 2210.0,
            },
          },
          {
            label: "Aug 2020 W2",
            prices: {
              "NIFTYBEES.NS": 122.4,
              "GILT5YBEES.NS": 46.7,
              "GOLDBEES.NS": 45.8,
              "TCS.NS": 2265.0,
            },
          },
          {
            label: "Aug 2020 W4",
            prices: {
              "NIFTYBEES.NS": 126.1,
              "GILT5YBEES.NS": 46.6,
              "GOLDBEES.NS": 44.5,
              "TCS.NS": 2310.0,
            },
          },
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
      email: "ananya.peer@idkstock.demo",
      name: "Ananya Verma",
      collegeOrGroup: "Delhi Commerce Lab",
      bio: "Learning broad ETF allocation and calm long-term saving.",
      score: "1.82",
      ret: "9.40",
      dd: "3.10",
    },
    {
      email: "rohan.peer@idkstock.demo",
      name: "Rohan Kulkarni",
      collegeOrGroup: "Mumbai Commerce Lab",
      bio: "Testing steady monthly SIP habits and gold buffers.",
      score: "1.54",
      ret: "7.80",
      dd: "4.20",
    },
  ];

  const learner = await prisma.user.findUnique({ where: { email: "learner@idkstock.demo" } });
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
  const peerOne = await prisma.user.findUnique({ where: { email: "ananya.peer@idkstock.demo" } });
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
