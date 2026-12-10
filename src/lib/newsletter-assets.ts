export type NewsletterCategory =
  | "ai_systems"
  | "world_crypto"
  | "huge_investment"
  | "withdrawals";

export type NewsletterStatus = "pending_approval" | "published";

export type NewsletterItem = {
  id: string;
  category: NewsletterCategory;
  headline: string;
  subtitle: string;
  summary: string;
  body: string;
  highlightLabel: string;
  highlightValue: string;
  images: string[];
  status: NewsletterStatus;
  autoDaily?: boolean;
  emailedTo?: string;
  emailedAdminAt?: string;
  emailSent?: boolean;
  createdAt: string;
  approvedAt?: string;
};

export type NewsletterDailyConfig = {
  dailyAutoEnabled: boolean;
  defaultCategory: NewsletterCategory;
  autoHugeAmount: number;
  lastDailyDate?: string;
};

export const NEWSLETTER_ASSET_LIBRARY: {
  url: string;
  label: string;
  category: NewsletterCategory | "all";
}[] = [
  {
    url: "/src/assets/images/newsletter_ai_trading_1796914868940.jpg",
    label: "AI Execution Desk & Quantitative Monitors",
    category: "ai_systems",
  },
  {
    url: "/src/assets/images/newsletter_crypto_world_1796914869011.jpg",
    label: "Global Crypto Institutional Treasury Briefing",
    category: "world_crypto",
  },
  {
    url: "/src/assets/images/newsletter_wealth_fund_1796914868657.jpg",
    label: "Private Bullion & Institutional Capital Vault",
    category: "huge_investment",
  },
  {
    url: "/src/assets/images/newsletter_payout_ledger_1796914868994.jpg",
    label: "Executive Multi-Rail Payout Settlement Desk",
    category: "withdrawals",
  },
  {
    url: "/src/assets/images/newsletter_market_brief_1796914869622.jpg",
    label: "Multi-Asset & Commodity Terminal Brief",
    category: "all",
  },
];

export const NEWSLETTER_CATEGORY_META: Record<
  NewsletterCategory,
  {
    label: string;
    shortLabel: string;
    kicker: string;
    defaultImages: string[];
  }
> = {
  ai_systems: {
    label: "AI Systems & Execution",
    shortLabel: "AI Systems",
    kicker: "VIET AI QUANTITATIVE DISPATCH",
    defaultImages: [
      "/src/assets/images/newsletter_ai_trading_1796914868940.jpg",
      "/src/assets/images/newsletter_market_brief_1796914869622.jpg",
      "/src/assets/images/newsletter_crypto_world_1796914869011.jpg",
    ],
  },
  world_crypto: {
    label: "World Crypto News",
    shortLabel: "World Crypto",
    kicker: "VIET AI GLOBAL DIGITAL ASSETS",
    defaultImages: [
      "/src/assets/images/newsletter_crypto_world_1796914869011.jpg",
      "/src/assets/images/newsletter_ai_trading_1796914868940.jpg",
      "/src/assets/images/newsletter_market_brief_1796914869622.jpg",
    ],
  },
  huge_investment: {
    label: "Huge Investment Spotlight",
    shortLabel: "Huge Investment",
    kicker: "VIET AI INSTITUTIONAL ALLOCATION",
    defaultImages: [
      "/src/assets/images/newsletter_wealth_fund_1796914868657.jpg",
      "/src/assets/images/newsletter_market_brief_1796914869622.jpg",
      "/src/assets/images/newsletter_ai_trading_1796914868940.jpg",
    ],
  },
  withdrawals: {
    label: "Withdrawals & Payouts",
    shortLabel: "Withdrawals",
    kicker: "VIET AI TREASURY SETTLEMENTS",
    defaultImages: [
      "/src/assets/images/newsletter_payout_ledger_1796914868994.jpg",
      "/src/assets/images/newsletter_wealth_fund_1796914868657.jpg",
      "/src/assets/images/newsletter_crypto_world_1796914869011.jpg",
    ],
  },
};

export function formatNewsletterMoney(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 2500000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function buildBrandedNewsletterDraft(input: {
  category: NewsletterCategory;
  headline?: string;
  subtitle?: string;
  summary?: string;
  body?: string;
  hugeAmount?: number;
  highlightLabel?: string;
  highlightValue?: string;
  images?: string[];
  autoDaily?: boolean;
}): Omit<NewsletterItem, "id" | "createdAt" | "status"> {
  const meta = NEWSLETTER_CATEGORY_META[input.category];
  const dateLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const hugeAmt = formatNewsletterMoney(input.hugeAmount ?? 2500000);

  const presets: Record<
    NewsletterCategory,
    {
      headline: string;
      subtitle: string;
      summary: string;
      body: string;
      highlightLabel: string;
      highlightValue: string;
    }
  > = {
    ai_systems: {
      headline: `VIET AI Neural Engine v4.8 Expands Cross-Venue Liquidity Capture`,
      subtitle: `Daily Quantitative Intelligence Dispatch · ${dateLabel}`,
      summary:
        "Our multi-horizon algorithmic execution cluster completed latency compression upgrades across BTC, ETH, gold, and FX liquidity venues, lifting net risk-adjusted fill efficiency.",
      body: [
        "VIET AI automated trading bots completed overnight calibration across 14 institutional liquidity pools, tightening slippage tolerance during London and New York session overlaps.",
        "Adaptive volatility filters now dynamically rebalance position sizing between Quantum Alpha, Arbitrage Core, and Momentum Neural modules when macro catalysts spike.",
        "Members running active AI Trading Bots and Copy Trading allocations benefit immediately from upgraded routing tables without manual configuration changes.",
      ].join("\n\n"),
      highlightLabel: "24h Execution Uptime",
      highlightValue: "99.98%",
    },
    world_crypto: {
      headline: `Global Crypto Institutional Inflows Accelerate Across Spot & Custody Rails`,
      subtitle: `World Crypto Macro Brief · ${dateLabel}`,
      summary:
        "Sovereign wealth desks, regulated ETF liquidity providers, and multi-chain treasury desks expanded Bitcoin and Ethereum settlement volumes across Asian and European trading windows.",
      body: [
        "Cross-exchange Bitcoin liquidity depth strengthened significantly over the past 24 hours as institutional allocators absorbed spot supply ahead of quarterly derivative expiries.",
        "Ethereum validator staking queues and Layer-2 settlement throughput reached fresh highs while stablecoin on-chain velocity signaled active capital rotation into AI-managed portfolios and cloud hashrate contracts.",
        "VIET AI risk desks maintain balanced exposure across top crypto pairs, monitored copy-trading strategists, and gold-backed hedging instruments.",
      ].join("\n\n"),
      highlightLabel: "Global Liquidity Flow",
      highlightValue: "+$4.8B / 24h",
    },
    huge_investment: {
      headline: `New ${hugeAmt} Institutional Mandate Deployed Into VIET AI Multi-Engine Yield`,
      subtitle: `Private Allocation & High-Yield Mandate · ${dateLabel}`,
      summary: `A major ${hugeAmt} multi-tranche institutional allocation has been routed across VIET AI Quantum Bots, audited Gold Extraction lines, and Premier Investment Portfolios.`,
      body: [
        `Today's landmark ${hugeAmt} allocation underscores accelerating demand from private family offices and high-conviction accounts seeking diversified daily yield across digital and physical bullion markets.`,
        "Capital was partitioned across 40% algorithmic AI spot-arbitrage bots, 35% audited gold refinery contracts, and 25% verified copy-trading desks to preserve asymmetric upside while capping drawdown.",
        "All members can access identical institutional execution tiers directly from their VIET AI dashboard across AI Bots, Cloud Mining, Gold Mining, and Managed Investment Plans.",
      ].join("\n\n"),
      highlightLabel: "Mandate Capital Allocated",
      highlightValue: hugeAmt,
    },
    withdrawals: {
      headline: `Daily Treasury Payout Settlement Batch Completed Across Crypto & Bank Rails`,
      subtitle: `VIET AI Withdrawals & Liquidity Report · ${dateLabel}`,
      summary:
        "All verified member withdrawal batches—including USDT TRC20/ERC20, Bitcoin, Ethereum, and institutional wire transfers—cleared on schedule with full ledger verification.",
      body: [
        "VIET AI treasury operations settled today's scheduled member profit withdrawals and matured principal redemptions across both Crypto Vault and bank payout corridors.",
        "Members who complete identity verification (KYC) and maintain active lock terms enjoy priority settlement routing with transparent fee previews prior to every confirmation.",
        "Need to request a withdrawal from your realized profits or Crypto Vault? Visit Withdraw or Crypto Vault directly from your account sidebar.",
      ].join("\n\n"),
      highlightLabel: "Today's Settled Payouts",
      highlightValue: formatNewsletterMoney(
        Math.max(480000, Math.round((input.hugeAmount ?? 1420000) * 0.62)),
      ),
    },
  };

  const preset = presets[input.category];
  const chosenImages =
    input.images && input.images.length > 0 ? input.images : meta.defaultImages;

  return {
    category: input.category,
    headline: input.headline?.trim() || preset.headline,
    subtitle: input.subtitle?.trim() || preset.subtitle,
    summary: input.summary?.trim() || preset.summary,
    body: input.body?.trim() || preset.body,
    highlightLabel: input.highlightLabel?.trim() || preset.highlightLabel,
    highlightValue: input.highlightValue?.trim() || preset.highlightValue,
    images: chosenImages,
    autoDaily: input.autoDaily,
  };
}
