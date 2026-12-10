import crypto from "crypto";
import Decimal from "decimal.js";
import { prisma } from "@/lib/db";
import { BRAND, SupportedCurrency } from "@/lib/brand";
import { getMarketDataProvider } from "@/lib/market/provider";
import {
  calcPercentChange,
  convertMinorCurrency,
  formatMoney,
  multiplyPriceByQuantity,
} from "@/lib/money";
import {
  AssetBucketKey,
  computePortfolioHealth,
  computeRebalancePlan,
} from "@/lib/analytics/portfolio-health";

export interface TutorContext {
  lessonSlug?: string;
  symbol?: string;
  portfolioId?: string;
  blueprintId?: string;
  mode?: "qna" | "quiz" | "review";
  ipHash?: string;
}

export interface TutorReply {
  answer: string;
  disclaimer: string;
  suggestedQuestions: string[];
  engineUsed: "RULE_BASED" | "LLM";
  matchedTerm?: {
    term: string;
    plainLabel: string;
  };
}

export interface TutorProvider {
  reply(userId: string, message: string, context?: TutorContext): Promise<TutorReply>;
}

export const ADVICE_GUARD_PATTERNS = [
  /should i (buy|sell|invest|short|hold)/i,
  /which stock (should|to) (buy|pick)/i,
  /(will|going to) .* (go up|go down|crash|moon|double)/i,
  /predict/i,
  /target price/i,
  /guaranteed return/i,
  /tell me what to (buy|sell)/i,
];

export class RuleBasedTutorProvider implements TutorProvider {
  async reply(userId: string, message: string, context?: TutorContext): Promise<TutorReply> {
    const clean = message.trim();
    const lower = clean.toLowerCase();

    if (ADVICE_GUARD_PATTERNS.some((re) => re.test(clean))) {
      return {
        answer:
          "I can't tell you what to buy or sell, or predict where a price will go. What I can do is review your portfolio's balance, explain any term, or compare your trades against risk principles.",
        disclaimer: BRAND.disclaimer,
        suggestedQuestions: [
          "Review my portfolio health",
          "Review my recent trades",
          "Compare my ideal blueprint",
        ],
        engineUsed: "RULE_BASED",
      };
    }

    if (context?.mode === "quiz" || /\b(quiz me|test me|practice question)\b/i.test(lower)) {
      const questions = await prisma.question.findMany({ take: 20, include: { quiz: true } });
      if (questions.length > 0) {
        const picked = questions[Math.floor(Date.now() / 1000) % questions.length]!;
        const opts = Array.isArray(picked.optionsJson) ? (picked.optionsJson as string[]) : [];
        const formattedOpts = opts.map((o, i) => `${i + 1}. ${o}`).join("\n");
        const answerLabel = opts[picked.correctAnswerIndex] ?? "";
        return {
          answer: `Quick check from "${picked.quiz.title}":\n\n${picked.prompt}\n${formattedOpts}\n\nThe right answer is "${answerLabel}" — ${picked.explanation}`,
          disclaimer: BRAND.disclaimer,
          suggestedQuestions: [
            "Review my portfolio health",
            "What is compounding?",
            "Give me another question",
          ],
          engineUsed: "RULE_BASED",
        };
      }
    }

    if (
      context?.mode === "review" ||
      /\b(review my portfolio|portfolio health|how is my portfolio|my trades|review my trades|overtrading|safety exit)\b/i.test(
        lower
      )
    ) {
      const portfolio = await prisma.portfolio.findFirst({
        where: context?.portfolioId
          ? { id: context.portfolioId, userId }
          : { userId, isDefault: true },
        include: {
          holdings: { include: { instrument: true } },
          trades: {
            where: { executedAt: { gte: new Date(Date.now() - 7 * 24 * 3600 * 1000) } },
            orderBy: { executedAt: "desc" },
            include: { instrument: true },
          },
          orders: { where: { status: "WAITING", orderType: "STOP_LOSS" } },
        },
      });

      if (portfolio) {
        const provider = getMarketDataProvider();
        const portCurrency = portfolio.currency as SupportedCurrency;
        let investedMinor = BigInt(0);
        const holdingVals = [];

        for (const h of portfolio.holdings) {
          const q = await provider.getQuote(
            h.instrument.symbol,
            h.instrument.latestPriceMinor,
            h.instrument.previousCloseMinor
          );
          const unitPort = convertMinorCurrency(
            q.priceMinor,
            h.instrument.currency as SupportedCurrency,
            portCurrency
          );
          const val = multiplyPriceByQuantity(unitPort, new Decimal(h.quantity.toString()));
          investedMinor += val;
          holdingVals.push({
            symbol: h.instrument.symbol,
            name: h.instrument.name,
            assetType: h.instrument.assetType,
            sector: h.instrument.sector,
            marketValueMinor: val,
            dayChangePercent: q.changePercent,
          });
        }

        const totalMinor = portfolio.cashBalanceMinor + investedMinor;
        const retPct = calcPercentChange(totalMinor, portfolio.startingCashMinor);
        const health = computePortfolioHealth({
          holdings: holdingVals,
          cashMinor: portfolio.cashBalanceMinor,
          totalValueMinor: totalMinor,
          totalReturnPercent: retPct,
          recentWeeklyTradesCount: portfolio.trades.length,
          hasSafetyExitsCount: portfolio.orders.length,
        });

        const topNote = health.insights[0];
        const warningText =
          health.warnings.length > 0
            ? `\n\nThings to watch: ${health.warnings.join(" ")}`
            : "\n\nNo heavy concentration warnings right now.";

        return {
          answer: `Here is a quick check on "${portfolio.name}" (${formatMoney(totalMinor, portCurrency)} total):\n- Ups and downs (volatility): ${health.volatilityLabel} (${health.volatilityPercent}%)\n- How spread out you are: ${health.diversificationLabel} (${health.diversificationScore}/100)\n- Weekly trades: ${portfolio.trades.length} · Active safety exits: ${portfolio.orders.length}\n\n${topNote ? `${topNote.title}: ${topNote.detail}` : ""}${warningText}`,
          disclaimer: BRAND.disclaimer,
          suggestedQuestions: [
            "Compare my ideal blueprint",
            "What is a safety exit?",
            "Explain Sharpe ratio simply",
          ],
          engineUsed: "RULE_BASED",
        };
      }
    }

    if (context?.blueprintId || /\b(blueprint|ideal portfolio|gap|compare)\b/i.test(lower)) {
      const blueprint = await prisma.portfolioBlueprint.findFirst({
        where: context?.blueprintId ? { id: context.blueprintId, userId } : { userId },
        orderBy: { updatedAt: "desc" },
      });
      const portfolio = await prisma.portfolio.findFirst({
        where: context?.portfolioId
          ? { id: context.portfolioId, userId }
          : { userId, isDefault: true },
        include: { holdings: { include: { instrument: true } } },
      });

      if (blueprint && portfolio) {
        const provider = getMarketDataProvider();
        const portCurrency = portfolio.currency as SupportedCurrency;
        let investedMinor = BigInt(0);
        const holdingVals = [];

        for (const h of portfolio.holdings) {
          const q = await provider.getQuote(
            h.instrument.symbol,
            h.instrument.latestPriceMinor,
            h.instrument.previousCloseMinor
          );
          const unitPort = convertMinorCurrency(
            q.priceMinor,
            h.instrument.currency as SupportedCurrency,
            portCurrency
          );
          const val = multiplyPriceByQuantity(unitPort, new Decimal(h.quantity.toString()));
          investedMinor += val;
          holdingVals.push({
            symbol: h.instrument.symbol,
            name: h.instrument.name,
            assetType: h.instrument.assetType,
            sector: h.instrument.sector,
            marketValueMinor: val,
            dayChangePercent: q.changePercent,
          });
        }

        const totalMinor = portfolio.cashBalanceMinor + investedMinor;
        const mix = blueprint.targetMixJson as Partial<Record<AssetBucketKey, number>>;
        const plan = computeRebalancePlan({
          holdings: holdingVals,
          cashMinor: portfolio.cashBalanceMinor,
          totalValueMinor: totalMinor,
          targetMix: mix,
          currency: portCurrency,
        });

        const summary =
          plan.gapSummaries.length > 0
            ? plan.gapSummaries
                .slice(0, 3)
                .map((g) => `- ${g}`)
                .join("\n")
            : "Your current portfolio sits very close to your blueprint mix!";

        return {
          answer: `Comparing "${blueprint.name}" with "${portfolio.name}":\n${summary}\n\nYou can use the Rebalancing Helper inside Portfolio to see the exact virtual buy or trim amounts needed to match this target.`,
          disclaimer: BRAND.disclaimer,
          suggestedQuestions: ["Review my portfolio health", "What is rebalancing?", "Quiz me"],
          engineUsed: "RULE_BASED",
        };
      }
    }

    if (context?.lessonSlug) {
      const lesson = await prisma.lesson.findUnique({ where: { slug: context.lessonSlug } });
      if (
        lesson &&
        (lower.includes("this lesson") || lower.includes("summarize") || lower.includes("takeaway"))
      ) {
        const takeaways = lesson.keyTakeaways
          .slice(0, 3)
          .map((t) => `- ${t}`)
          .join("\n");
        return {
          answer: `Plain summary of "${lesson.title}":\n${lesson.summary}\n\nKey takeaways:\n${takeaways}`,
          disclaimer: BRAND.disclaimer,
          suggestedQuestions: [
            "Quiz me on this topic",
            "Review my portfolio health",
            "Explain risk vs return",
          ],
          engineUsed: "RULE_BASED",
        };
      }
    }

    if (
      context?.symbol &&
      (lower.includes("looking at") ||
        lower.includes("what is this") ||
        lower.includes(context.symbol.toLowerCase()))
    ) {
      const inst = await prisma.instrument.findUnique({
        where: { symbol: context.symbol.toUpperCase() },
      });
      if (inst) {
        return {
          answer: `${inst.name} (${inst.symbol}) trades on ${inst.exchange} in ${inst.currency}. ${inst.plainExplainer}`,
          disclaimer: BRAND.disclaimer,
          suggestedQuestions: [
            "What does buy/sell now mean?",
            "What is a safety exit?",
            "Review my portfolio health",
          ],
          engineUsed: "RULE_BASED",
        };
      }
    }

    const terms = await prisma.glossaryTerm.findMany();
    let bestTerm = null as (typeof terms)[number] | null;
    let bestScore = 0;

    for (const term of terms) {
      let score = 0;
      const tName = term.term.toLowerCase();
      const tPlain = term.plainLabel.toLowerCase();
      if (lower.includes(tName)) score += 5;
      if (lower.includes(tPlain)) score += 4;
      for (const word of lower.split(/\W+/).filter((w) => w.length >= 3)) {
        if (tName.includes(word) || tPlain.includes(word)) score += 2;
        if (term.shortExplanation.toLowerCase().includes(word)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        bestTerm = term;
      }
    }

    if (bestTerm && bestScore >= 2) {
      return {
        answer: `${bestTerm.plainLabel} (${bestTerm.term}): ${bestTerm.shortExplanation}\n\nReal-life example: ${bestTerm.exampleText}`,
        disclaimer: BRAND.disclaimer,
        matchedTerm: { term: bestTerm.term, plainLabel: bestTerm.plainLabel },
        suggestedQuestions: [
          "Review my portfolio health",
          "Quiz me on what I learned",
          "What is compounding?",
        ],
        engineUsed: "RULE_BASED",
      };
    }

    const lessons = await prisma.lesson.findMany({ where: { status: "PUBLISHED" }, take: 40 });
    const words = lower.split(/\W+/).filter((w) => w.length >= 3);
    const matchedLesson = lessons.find((l) =>
      words.some((w) => l.title.toLowerCase().includes(w) || l.summary.toLowerCase().includes(w))
    );

    if (matchedLesson) {
      return {
        answer: `We cover this in "${matchedLesson.title}": ${matchedLesson.summary}\n\nKey takeaway: ${matchedLesson.keyTakeaways[0] ?? "Start small and stay steady."}`,
        disclaimer: BRAND.disclaimer,
        suggestedQuestions: [
          "Review my portfolio health",
          "Quiz me on this topic",
          "Explain safety exits",
        ],
        engineUsed: "RULE_BASED",
      };
    }

    return {
      answer:
        "Good question. I can explain any finance term in plain words, review your portfolio health, check your recent trades against risk rules, or compare your ideal blueprint. What would you like to explore?",
      disclaimer: BRAND.disclaimer,
      suggestedQuestions: [
        "Review my portfolio health",
        "What is inflation?",
        "What does buy/sell at my price mean?",
        "Quiz me",
      ],
      engineUsed: "RULE_BASED",
    };
  }
}

/**
 * Optional free-tier LLM adapter (Gemini / Groq) with strict caps, kill switch,
 * DB response caching, guardrails, and silent fallback to RuleBasedTutorProvider.
 */
export class GuardedLlmTutorProvider implements TutorProvider {
  private readonly fallback = new RuleBasedTutorProvider();

  private isLlmActive(): boolean {
    if (process.env.TUTOR_LLM_ENABLED !== "true") return false;
    if (process.env.TUTOR_LLM_KILL_SWITCH === "true") return false;
    if (!process.env.TUTOR_LLM_API_KEY) return false;
    return true;
  }

  async reply(userId: string, message: string, context?: TutorContext): Promise<TutorReply> {
    const clean = message.trim().slice(0, 500);
    if (!userId || !this.isLlmActive() || ADVICE_GUARD_PATTERNS.some((re) => re.test(clean))) {
      return this.fallback.reply(userId, clean, context);
    }

    const contextKey = `${context?.lessonSlug ?? ""}|${context?.symbol ?? ""}`;
    const qHash = crypto
      .createHash("sha256")
      .update(`${clean.toLowerCase()}::${contextKey}`)
      .digest("hex");

    // 1. Check DB cache for common questions (zero external API cost)
    const cached = await prisma.tutorCache
      .findUnique({ where: { questionHash: qHash } })
      .catch(() => null);
    if (cached) {
      await prisma.tutorCache
        .update({ where: { id: cached.id }, data: { hits: { increment: 1 } } })
        .catch(() => undefined);
      return {
        answer: cached.answerText,
        disclaimer: BRAND.disclaimer,
        suggestedQuestions: ["Review my portfolio health", "Quiz me", "What is diversification?"],
        engineUsed: "LLM",
      };
    }

    // 2. Enforce per-user, per-IP, and global daily caps
    const dateKey = new Date().toISOString().slice(0, 10);
    const userCap = Number(process.env.TUTOR_DAILY_USER_CAP ?? "15");
    const globalCap = Number(process.env.TUTOR_DAILY_GLOBAL_CAP ?? "500");
    const ipHash = context?.ipHash ?? "unknown";

    try {
      const [userUsage, ipCountAgg, globalAgg] = await Promise.all([
        prisma.tutorUsage.findUnique({
          where: { userId_dateKey_engineUsed: { userId, dateKey, engineUsed: "LLM" } },
        }),
        prisma.tutorUsage.aggregate({
          where: { ipHash, dateKey, engineUsed: "LLM" },
          _sum: { requestCount: true },
        }),
        prisma.tutorUsage.aggregate({
          where: { dateKey, engineUsed: "LLM" },
          _sum: { requestCount: true },
        }),
      ]);

      if (
        (userUsage?.requestCount ?? 0) >= userCap ||
        (ipCountAgg._sum.requestCount ?? 0) >= Math.max(userCap * 2, 25) ||
        (globalAgg._sum.requestCount ?? 0) >= globalCap
      ) {
        return this.fallback.reply(userId, clean, context);
      }

      const systemPrompt =
        "You are a calm, beginner-friendly FinTech study guide for ages 16-30. Answer in plain English with short sentences and an everyday example. NEVER tell the user to buy, sell, or hold a specific asset and NEVER predict prices. Keep answer under 120 words.";
      const contextText = contextKey !== "|" ? `Context: ${contextKey}. ` : "";
      const providerName = (process.env.TUTOR_LLM_PROVIDER ?? "gemini").toLowerCase();
      const apiKey = process.env.TUTOR_LLM_API_KEY!;

      let answerText: string | null = null;

      if (providerName === "groq") {
        const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model: "llama-3.1-8b-instant",
            max_tokens: 260,
            messages: [
              { role: "system", content: systemPrompt },
              { role: "user", content: `${contextText}${clean}` },
            ],
          }),
          signal: AbortSignal.timeout(6000),
        });
        const data = (await res.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        answerText = data.choices?.[0]?.message?.content?.trim() ?? null;
      } else {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [{ parts: [{ text: `${contextText}${clean}` }] }],
              generationConfig: { maxOutputTokens: 260 },
            }),
            signal: AbortSignal.timeout(6000),
          }
        );
        const data = (await res.json()) as {
          candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
        };
        answerText = data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ?? null;
      }

      if (
        !answerText ||
        /\b(you should buy|you should sell|guaranteed profit)\b/i.test(answerText)
      ) {
        return this.fallback.reply(userId, clean, context);
      }

      await prisma.$transaction([
        prisma.tutorUsage.upsert({
          where: { userId_dateKey_engineUsed: { userId, dateKey, engineUsed: "LLM" } },
          update: { requestCount: { increment: 1 }, tokenEstimate: { increment: 250 } },
          create: {
            userId,
            ipHash,
            dateKey,
            engineUsed: "LLM",
            requestCount: 1,
            tokenEstimate: 250,
          },
        }),
        prisma.tutorCache.upsert({
          where: { questionHash: qHash },
          update: { answerText },
          create: { questionHash: qHash, contextKey, answerText },
        }),
      ]);

      return {
        answer: answerText,
        disclaimer: BRAND.disclaimer,
        suggestedQuestions: ["Review my portfolio health", "Quiz me", "Explain safety exits"],
        engineUsed: "LLM",
      };
    } catch {
      // Silent fallback on any network, quota, or provider failure
      return this.fallback.reply(userId, clean, context);
    }
  }
}

export function getTutorProvider(): TutorProvider {
  if (
    process.env.TUTOR_LLM_ENABLED === "true" &&
    process.env.TUTOR_LLM_KILL_SWITCH !== "true" &&
    process.env.TUTOR_LLM_API_KEY
  ) {
    return new GuardedLlmTutorProvider();
  }
  return new RuleBasedTutorProvider();
}
