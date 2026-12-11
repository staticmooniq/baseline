import { prisma } from "@/lib/db";

const DEFAULT_ABOUT = {
  id: "default",
  headline: "Built by a student, for beginners.",
  subheading:
    "Conceived and developed by Vismay, a BCom FinTech and AI student at Loyola College of Social Sciences.",
  developerName: "Vismay",
  affiliation: "BCom FinTech and AI student, Loyola College of Social Sciences",
  originStory:
    "Learning how money and markets actually work shouldn't require decoding dense textbooks or losing real savings on mistakes. When I started studying commerce and financial technology, almost every platform either threw heavy jargon at newcomers or pushed risky short-term trading. I wanted one calm workspace where complete beginners can learn step by step in plain English, test decisions safely with virtual money, and design their own portfolio thoughtfully. Every lesson is researched from open, reputable sources and held back in review until carefully verified.",
  isStoryApproved: false,
  builtNote:
    "Designed and developed by Vismay with AI-assisted tooling, with all educational content reviewed before publishing.",
  promiseItemsJson: [
    "100% educational simulation only — never investment advice",
    "No real money, no real broker links, zero hidden paid walls",
    "Lessons attributed to open or official sources and verified before publishing",
    "Mistakes flagged by learners are fixed transparently in our public Corrections log",
  ],
  socialLinksJson: {
    website: "",
    github: "",
    linkedin: "",
  },
};

export async function ensureAboutContent() {
  let row = await prisma.aboutContent.findUnique({ where: { id: "default" } });
  if (!row) {
    row = await prisma.aboutContent.create({ data: DEFAULT_ABOUT });
  }
  return row;
}
