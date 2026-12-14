import {
  EDITORIAL_IMAGES,
  editorialImageForCategory,
  type MarketFeedSnapshot,
  type MarketQuote,
  type NewsStory,
} from "./financial-feed.types";

export type NewsletterCategory =
  | "ai_systems"
  | "world_crypto"
  | "huge_investment"
  | "withdrawals";

export type NewsletterStatus = "pending_approval" | "published";

export type NewsletterServiceKey =
  | "aiBots"
  | "copyTrading"
  | "investmentPlans"
  | "mining"
  | "goldMining"
  | "signals";

export type NewsletterGuidePick = {
  id?: string;
  name: string;
  subtitle: string;
  metricA: string;
  metricB: string;
  description?: string;
};

export type NewsletterInvestingGuide = {
  serviceKey: NewsletterServiceKey;
  serviceLabel: string;
  servicePath: string;
  depositPath: string;
  actionLabel: string;
  depositUrl?: string;
  serviceUrl?: string;
  picks: NewsletterGuidePick[];
  steps: string[];
};

export type NewsletterSection = {
  heading: string;
  body: string;
  image?: string;
  caption?: string;
};

export type NewsletterMarketCard = {
  symbol: string;
  name: string;
  price: string;
  change24h: number;
  strengthPct: number;
};

export type NewsletterNewsStory = {
  title: string;
  summary: string;
  url: string;
  source: string;
  image?: string;
  tag?: string;
};

export type NewsletterFeaturedStory = {
  headline: string;
  summary: string;
  url: string;
  source: string;
  image: string;
  ctaLabel?: string;
};

export type NewsletterInsightsBlock = {
  factualContext: string;
  bullishThemes: string[];
  riskWatch: string[];
  emergingThemes?: string;
};

export type NewsletterMarketOverview = {
  globalCryptoCap?: string;
  globalCryptoChange?: number;
  btcDominance?: string;
  sentimentNote: string;
  cards: NewsletterMarketCard[];
};

export type NewsletterItem = {
  id: string;
  category: NewsletterCategory;
  serviceType?: NewsletterServiceKey;
  investingGuide?: NewsletterInvestingGuide;
  editionNumber?: string;
  headline: string;
  subtitle: string;
  summary: string;
  body: string;
  sections?: NewsletterSection[];
  marketOverview?: NewsletterMarketOverview;
  featuredStory?: NewsletterFeaturedStory;
  cryptoNews?: NewsletterNewsStory[];
  stockNews?: NewsletterNewsStory[];
  investingInsights?: NewsletterInsightsBlock;
  economyNews?: NewsletterNewsStory[];
  readTime?: string;
  highlightLabel: string;
  highlightValue: string;
  images: string[];
  status: NewsletterStatus;
  autoDaily?: boolean;
  scheduledFor?: string;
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

export type NewsletterAsset = {
  url: string;
  label: string;
  caption: string;
  category: NewsletterCategory | "all";
};

const EDITORIAL_POOL = {
  featuredMarkets: EDITORIAL_IMAGES.featuredMarkets,
  cryptoBtc: EDITORIAL_IMAGES.cryptoBtc,
  stocksEquities: EDITORIAL_IMAGES.stocksEquities,
  economyFed: EDITORIAL_IMAGES.economyFed,
  investingTech: EDITORIAL_IMAGES.investingTech,
} as const;

const LEGACY_URL_MAP: Record<string, string> = {
  "/src/assets/images/newsletter_ai_trading_1796914868940.jpg": EDITORIAL_POOL.investingTech,
  "/src/assets/images/newsletter_crypto_world_1796914869011.jpg": EDITORIAL_POOL.cryptoBtc,
  "/src/assets/images/newsletter_wealth_fund_1796914868657.jpg": EDITORIAL_POOL.featuredMarkets,
  "/src/assets/images/newsletter_payout_ledger_1796914868994.jpg": EDITORIAL_POOL.economyFed,
  "/src/assets/images/newsletter_market_brief_1796914869622.jpg": EDITORIAL_POOL.stocksEquities,
  "/newsletter/ai-trading.jpg": EDITORIAL_POOL.investingTech,
  "/newsletter/ai-bots.jpg": EDITORIAL_POOL.investingTech,
  "/newsletter/home-datacenter.jpg": EDITORIAL_POOL.investingTech,
  "/newsletter/signals-app.jpg": EDITORIAL_POOL.investingTech,
  "/newsletter/crypto-world.jpg": EDITORIAL_POOL.cryptoBtc,
  "/newsletter/home-markets.jpg": EDITORIAL_POOL.stocksEquities,
  "/newsletter/hero-trading.jpg": EDITORIAL_POOL.featuredMarkets,
  "/newsletter/copy-traders.jpg": EDITORIAL_POOL.stocksEquities,
  "/newsletter/wealth-fund.jpg": EDITORIAL_POOL.featuredMarkets,
  "/newsletter/gold-mining.jpg": EDITORIAL_POOL.economyFed,
  "/newsletter/mining-farm.jpg": EDITORIAL_POOL.cryptoBtc,
  "/newsletter/home-hero-nyc.jpg": EDITORIAL_POOL.economyFed,
  "/newsletter/payout-ledger.jpg": EDITORIAL_POOL.economyFed,
  "/newsletter/security.jpg": EDITORIAL_POOL.economyFed,
  "/newsletter/home-analysts.jpg": EDITORIAL_POOL.featuredMarkets,
  "/newsletter/market-brief.jpg": EDITORIAL_POOL.stocksEquities,
};

export function normalizeNewsletterImageUrl(url: string): string {
  const trimmed = (url || "").trim();
  if (!trimmed) return EDITORIAL_POOL.featuredMarkets;
  if (LEGACY_URL_MAP[trimmed]) return LEGACY_URL_MAP[trimmed]!;
  if (
    trimmed.includes("images.unsplash.com/") ||
    trimmed.includes("plus.unsplash.com/")
  ) {
    if (trimmed.includes("164506") || trimmed.includes("163976") || trimmed.includes("158956")) {
      return EDITORIAL_POOL.cryptoBtc;
    }
    if (trimmed.includes("159028") || trimmed.includes("161197")) {
      return EDITORIAL_POOL.stocksEquities;
    }
    if (trimmed.includes("148640") || trimmed.includes("156398") || trimmed.includes("167242")) {
      return EDITORIAL_POOL.economyFed;
    }
    return EDITORIAL_POOL.investingTech;
  }
  return trimmed;
}

export const NEWSLETTER_ASSET_LIBRARY: NewsletterAsset[] = [
  {
    url: EDITORIAL_POOL.featuredMarkets,
    label: "Global Market Desk",
    caption: "Institutional financial briefing desk tracking equities, digital assets, and sovereign yields.",
    category: "all",
  },
  {
    url: EDITORIAL_POOL.cryptoBtc,
    label: "Digital Asset Markets",
    caption: "Bitcoin, Ethereum, and global digital-asset liquidity flow coverage.",
    category: "world_crypto",
  },
  {
    url: EDITORIAL_POOL.stocksEquities,
    label: "Public Equities & Indices",
    caption: "S&P 500, Nasdaq, and major corporate earnings telemetry.",
    category: "huge_investment",
  },
  {
    url: EDITORIAL_POOL.economyFed,
    label: "Central Banks & Macro",
    caption: "Federal Reserve policy, Treasury yields, and global capital settlements.",
    category: "withdrawals",
  },
  {
    url: EDITORIAL_POOL.investingTech,
    label: "AI & Quantitative Tech",
    caption: "Semiconductor capex, enterprise AI infrastructure, and algorithmic markets.",
    category: "ai_systems",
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
    label: "Market & AI Briefing",
    shortLabel: "Market & AI",
    kicker: "VIET AI DAILY MARKET BRIEFING",
    defaultImages: [
      EDITORIAL_POOL.featuredMarkets,
      EDITORIAL_POOL.investingTech,
      EDITORIAL_POOL.stocksEquities,
    ],
  },
  world_crypto: {
    label: "Crypto & Digital Assets",
    shortLabel: "Crypto Brief",
    kicker: "VIET AI DIGITAL ASSET BRIEF",
    defaultImages: [
      EDITORIAL_POOL.cryptoBtc,
      EDITORIAL_POOL.featuredMarkets,
      EDITORIAL_POOL.stocksEquities,
    ],
  },
  huge_investment: {
    label: "Equities & Capital Markets",
    shortLabel: "Capital Markets",
    kicker: "VIET AI EQUITIES & CAPITAL BRIEF",
    defaultImages: [
      EDITORIAL_POOL.stocksEquities,
      EDITORIAL_POOL.featuredMarkets,
      EDITORIAL_POOL.investingTech,
    ],
  },
  withdrawals: {
    label: "Macro, Economy & Treasury",
    shortLabel: "Economy & Treasury",
    kicker: "VIET AI MACRO & TREASURY REPORT",
    defaultImages: [
      EDITORIAL_POOL.economyFed,
      EDITORIAL_POOL.featuredMarkets,
      EDITORIAL_POOL.cryptoBtc,
    ],
  },
};

export const NEWSLETTER_SERVICE_ORDER: NewsletterServiceKey[] = [
  "aiBots",
  "copyTrading",
  "investmentPlans",
  "mining",
  "goldMining",
  "signals",
];

export const NEWSLETTER_SERVICE_META: Record<
  NewsletterServiceKey,
  {
    label: string;
    shortLabel: string;
    kicker: string;
    category: NewsletterCategory;
    servicePath: string;
    actionLabel: string;
    pickNoun: string;
    overviewIntro: string;
    fallbackPick: NewsletterGuidePick;
  }
> = {
  aiBots: {
    label: "AI Trading Bots",
    shortLabel: "AI Bots",
    kicker: "VIET AI AUTOMATED TRADING GUIDE",
    category: "ai_systems",
    servicePath: "/ai-bots",
    actionLabel: "Choose Recommended AI Bot",
    pickNoun: "AI Bot",
    overviewIntro:
      "Deploy algorithmic execution bots directly from your VIET AI account after funding your wallet—built for continuous market monitoring without manual chart watching.",
    fallbackPick: {
      name: "Quantum Alpha",
      subtitle: "Low Risk · 30 Days Cycle",
      metricA: "+12% Target ROI",
      metricB: "Min $100",
      description: "AI-driven momentum bot for major digital asset pairs.",
    },
  },
  copyTrading: {
    label: "Copy Trading",
    shortLabel: "Copy Trading",
    kicker: "VIET AI COPY TRADING GUIDE",
    category: "huge_investment",
    servicePath: "/copy-trading",
    actionLabel: "Mirror Top Copy Trader",
    pickNoun: "Copy Trader",
    overviewIntro:
      "Mirror vetted lead traders proportionally inside your account: fund your balance once and let experienced specialists execute entries and risk controls.",
    fallbackPick: {
      name: "Viktor Petrov",
      subtitle: "HFT Expert · 6 Months Track",
      metricA: "183% ROI",
      metricB: "76% Win Rate",
      description: "Systematic high-frequency specialist with transparent P&L history.",
    },
  },
  investmentPlans: {
    label: "Investment Plans",
    shortLabel: "Investment Plans",
    kicker: "VIET AI PORTFOLIO ALLOCATION GUIDE",
    category: "huge_investment",
    servicePath: "/investment-plans",
    actionLabel: "Open Investment Plans",
    pickNoun: "Portfolio Plan",
    overviewIntro:
      "Structured multi-asset investment tiers designed for scheduled accrual cycles, disciplined lock horizons, and automated portfolio balancing.",
    fallbackPick: {
      name: "Pro Portfolio",
      subtitle: "45 Days Term · Priority Access",
      metricA: "18% Cycle ROI",
      metricB: "Min $1,000",
      description: "Balanced allocation blending AI execution and institutional signals.",
    },
  },
  mining: {
    label: "Cloud Mining",
    shortLabel: "Cloud Mining",
    kicker: "VIET AI CLOUD MINING GUIDE",
    category: "world_crypto",
    servicePath: "/mining",
    actionLabel: "Activate Cloud Mining Rig",
    pickNoun: "Mining Contract",
    overviewIntro:
      "Reserve dedicated ASIC or GPU cluster hashrate through your VIET AI wallet without purchasing hardware, cooling equipment, or managing hosting.",
    fallbackPick: {
      name: "Bitcoin ASIC Hash",
      subtitle: "BTC · 110 TH/s · 90 Days",
      metricA: "2.1% Daily ROI",
      metricB: "$1,000 / Unit",
      description: "Hosted Antminer S19 XP allocation with daily credited rewards.",
    },
  },
  goldMining: {
    label: "Gold Mining",
    shortLabel: "Gold Mining",
    kicker: "VIET AI GOLD VAULT MINING GUIDE",
    category: "withdrawals",
    servicePath: "/gold-mining",
    actionLabel: "Explore Gold Mining Contracts",
    pickNoun: "Gold Contract",
    overviewIntro:
      "Gain structured commodity exposure through hosted physical-gold extraction & refinery shares directly from your VIET AI treasury balance.",
    fallbackPick: {
      name: "Gold Reef Extractor",
      subtitle: "XAU · 2.4 kg/mo · 90 Days",
      metricA: "2.0% Daily ROI",
      metricB: "$1,500 / Unit",
      description: "Hard-rock ball mill production contract denominated in XAU.",
    },
  },
  signals: {
    label: "Premium Trading Signals",
    shortLabel: "Trading Signals",
    kicker: "VIET AI MARKET SIGNALS GUIDE",
    category: "ai_systems",
    servicePath: "/signals",
    actionLabel: "Activate Trading Signals",
    pickNoun: "Signal Desk",
    overviewIntro:
      "Receive verified entry levels, breakout alerts, and analyst execution notes inside your account once you fund your balance and subscribe.",
    fallbackPick: {
      name: "Trend Signal",
      subtitle: "Verified Analyst Desk",
      metricA: "78.4% Hit Rate",
      metricB: "$4,000 Access",
      description: "Real-time breakout notifications with 24/7 analyst desk coverage.",
    },
  },
};

export function pickMixedRandomImages(
  category: NewsletterCategory,
  count = 3,
): string[] {
  const defaults = NEWSLETTER_CATEGORY_META[category].defaultImages;
  const rest = Object.values(EDITORIAL_POOL).filter((u) => !defaults.includes(u));
  return Array.from(new Set([...defaults, ...rest])).slice(0, count);
}

export function getAssetCaption(url: string): string {
  const norm = normalizeNewsletterImageUrl(url);
  return (
    NEWSLETTER_ASSET_LIBRARY.find((a) => a.url === norm)?.caption ??
    "VIET AI Market & Editorial Research Desk."
  );
}

export function formatNewsletterMoney(amount: number): string {
  const safe = Number.isFinite(amount) && amount > 0 ? amount : 2500000;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(safe);
}

function formatQuotePrice(q: MarketQuote): string {
  if (q.assetClass === "index") {
    return q.price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: q.price < 10 ? 2 : 2,
    maximumFractionDigits: q.price < 10 ? 3 : 2,
  }).format(q.price);
}

function formatCompactUsd(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return "$—";
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  return formatNewsletterMoney(val);
}

function computeStrengthPct(change24h: number): number {
  const mag = Math.min(Math.abs(change24h), 8);
  return Math.max(18, Math.round(45 + mag * 6.5));
}

function toNewsletterStory(
  story: NewsStory,
  fallbackCat: "crypto" | "stocks" | "investing" | "economy" | "tech",
): NewsletterNewsStory {
  const tagMap: Record<string, string> = {
    crypto: "Digital Assets",
    stocks: "Equities",
    investing: "Investing",
    economy: "Macro & Policy",
    tech: "Technology",
  };
  return {
    title: story.title,
    summary: story.summary,
    url: story.url,
    source: story.source,
    image: story.image || editorialImageForCategory(fallbackCat),
    tag: tagMap[story.category] ?? "Markets",
  };
}

/**
 * Generates a full Sections A-H institutional financial newsletter directly from a live
 * MarketFeedSnapshot (real CoinGecko prices, Yahoo Finance indices/equities, and verified RSS stories).
 * Zero fabricated prices or synthetic news.
 */
export function buildStructuredNewsletterFromFeed(
  snapshot: MarketFeedSnapshot,
  opts?: {
    category?: NewsletterCategory;
    hugeAmount?: number;
    headline?: string;
    subtitle?: string;
    topic?: string;
    autoDaily?: boolean;
    editionNumber?: string;
  },
): Omit<NewsletterItem, "id" | "createdAt" | "status"> {
  const category: NewsletterCategory = opts?.category ?? "ai_systems";
  const dateLabel = new Date(snapshot.fetchedAt || Date.now()).toLocaleDateString(
    "en-US",
    {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    },
  );
  const editionNumber =
    opts?.editionNumber ||
    `No. ${Math.max(101, Math.floor(Date.now() / 86_400_000) - 19900)}`;

  const priorityOrder = ["^GSPC", "^IXIC", "^DJI", "BTC", "ETH", "SOL", "NVDA", "GC=F"];
  const sortedQuotes = [...snapshot.quotes].sort((a, b) => {
    const ia = priorityOrder.indexOf(a.symbol);
    const ib = priorityOrder.indexOf(b.symbol);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });

  const marketCards: NewsletterMarketCard[] = sortedQuotes.slice(0, 6).map((q) => ({
    symbol: q.symbol.replace("^", "").replace("=F", ""),
    name: q.name,
    price: formatQuotePrice(q),
    change24h: Number(q.change24h.toFixed(2)),
    strengthPct: computeStrengthPct(q.change24h),
  }));

  const cryptoPositive = snapshot.quotes
    .filter((q) => q.assetClass === "crypto")
    .filter((q) => q.change24h >= 0).length;
  const equityPositive = snapshot.quotes
    .filter((q) => q.assetClass === "index" || q.assetClass === "equity")
    .filter((q) => q.change24h >= 0).length;

  const capStr = snapshot.cryptoGlobal
    ? formatCompactUsd(snapshot.cryptoGlobal.totalMarketCapUsd)
    : undefined;
  const domStr = snapshot.cryptoGlobal
    ? `${snapshot.cryptoGlobal.btcDominancePct.toFixed(1)}%`
    : undefined;

  const btcQuote = snapshot.quotes.find((q) => q.symbol === "BTC");
  const spQuote = snapshot.quotes.find((q) => q.symbol === "^GSPC");

  const sentimentNote = [
    spQuote
      ? `S&P 500 last quoted at ${formatQuotePrice(spQuote)} (${spQuote.change24h >= 0 ? "+" : ""}${spQuote.change24h.toFixed(2)}%).`
      : null,
    btcQuote
      ? `Bitcoin trading near ${formatQuotePrice(btcQuote)} (${btcQuote.change24h >= 0 ? "+" : ""}${btcQuote.change24h.toFixed(2)}% over 24h).`
      : null,
    capStr
      ? `Total digital asset capitalization stands at ${capStr} with ${domStr} BTC dominance.`
      : null,
    `Session breadth reflects ${equityPositive} positive equity benchmarks and ${cryptoPositive} advancing top digital assets.`,
  ]
    .filter(Boolean)
    .join(" ");

  const cryptoStories = snapshot.cryptoStories
    .slice(0, 4)
    .map((s) => toNewsletterStory(s, "crypto"));
  const stockStories = snapshot.stockStories
    .slice(0, 4)
    .map((s) => toNewsletterStory(s, "stocks"));
  const economyStories = snapshot.economyStories
    .slice(0, 4)
    .map((s) => toNewsletterStory(s, "economy"));
  const investingList = snapshot.investingStories.slice(0, 3);

  const lead =
    snapshot.featuredStory ??
    snapshot.stockStories[0] ??
    snapshot.cryptoStories[0] ??
    snapshot.economyStories[0] ??
    null;

  const featuredStory: NewsletterFeaturedStory | undefined = lead
    ? {
        headline: lead.title,
        summary: lead.summary,
        url: lead.url,
        source: lead.source,
        image: lead.image || EDITORIAL_POOL.featuredMarkets,
        ctaLabel: "Read Full Story",
      }
    : undefined;

  const fallbackLeadHeadline =
    opts?.headline?.trim() ||
    lead?.title ||
    `Markets Briefing: ${dateLabel} Equities, Digital Assets & Macro Watch`;

  const investingInsights: NewsletterInsightsBlock = {
    factualContext:
      investingList[0]?.summary ||
      "Global capital allocators are weighing central-bank rate trajectories against corporate earnings guidance and regulated crypto spot liquidity.",
    bullishThemes: [
      investingList[0]
        ? `${investingList[0].title} (${investingList[0].source})`
        : "Enterprise AI infrastructure spending and semiconductor demand continue anchoring large-cap growth indices.",
      btcQuote && btcQuote.change24h >= 0
        ? `Spot digital-asset liquidity shows positive 24h momentum led by BTC (${formatQuotePrice(btcQuote)}).`
        : "Institutional custody rails and tokenized Treasury instruments continue gaining enterprise adoption.",
    ],
    riskWatch: [
      economyStories[0]
        ? `${economyStories[0].title} (${economyStories[0].source})`
        : "Persistent Treasury yield volatility and inflation prints remain primary macro catalysts for valuation multiples.",
      "Elevated intraday dispersion across leveraged derivatives warrants disciplined position sizing; past performance does not guarantee future results.",
    ],
    emergingThemes: investingList[1]?.title,
  };

  const highlightLabel = btcQuote
    ? "BTC / S&P 500 Snapshot"
    : capStr
      ? "Global Crypto Cap"
      : "Edition";
  const highlightValue =
    btcQuote && spQuote
      ? `${formatQuotePrice(btcQuote)} · ${formatQuotePrice(spQuote)}`
      : capStr || editionNumber;

  const sections: NewsletterSection[] = [
    {
      heading: "Daily Market Overview",
      body: sentimentNote,
      image: EDITORIAL_POOL.featuredMarkets,
      caption: "Multi-asset market snapshot across global equities, commodities, and digital assets.",
    },
    ...(cryptoStories.length > 0
      ? [
          {
            heading: "Top Crypto & Digital Asset News",
            body: cryptoStories
              .map((c) => `${c.title} (${c.source})\n${c.summary}`)
              .join("\n\n"),
            image: EDITORIAL_POOL.cryptoBtc,
            caption: "Live digital asset coverage sourced from institutional RSS feeds.",
          },
        ]
      : []),
    ...(stockStories.length > 0
      ? [
          {
            heading: "Stock Market & Public Companies",
            body: stockStories
              .map((s) => `${s.title} (${s.source})\n${s.summary}`)
              .join("\n\n"),
            image: EDITORIAL_POOL.stocksEquities,
            caption: "Equity benchmarks, corporate announcements, and technology developments.",
          },
        ]
      : []),
    ...(economyStories.length > 0
      ? [
          {
            heading: "Global Business & Economic Policy",
            body: economyStories
              .map((e) => `${e.title} (${e.source})\n${e.summary}`)
              .join("\n\n"),
            image: EDITORIAL_POOL.economyFed,
            caption: "Macroeconomic policy, interest rates, and cross-border capital flows.",
          },
        ]
      : []),
  ];

  const images = [
    featuredStory?.image || EDITORIAL_POOL.featuredMarkets,
    EDITORIAL_POOL.cryptoBtc,
    EDITORIAL_POOL.stocksEquities,
  ];

  const subtitle =
    opts?.subtitle?.trim() ||
    `VIET AI Morning Market Brief · ${editionNumber} · ${dateLabel}`;

  const summary =
    lead?.summary ||
    sentimentNote ||
    "Daily institutional coverage across global equities, digital assets, macroeconomic policy, and capital markets.";

  return {
    category,
    editionNumber,
    headline: fallbackLeadHeadline,
    subtitle,
    summary,
    body: sections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n"),
    sections,
    marketOverview: {
      globalCryptoCap: capStr,
      globalCryptoChange: snapshot.cryptoGlobal?.marketCapChange24hPct,
      btcDominance: domStr,
      sentimentNote,
      cards: marketCards,
    },
    featuredStory,
    cryptoNews: cryptoStories,
    stockNews: stockStories,
    investingInsights,
    economyNews: economyStories,
    readTime: "5 min read",
    highlightLabel,
    highlightValue,
    images,
    autoDaily: opts?.autoDaily,
  };
}

export function buildNewsletterEmailProps(
  item: NewsletterItem,
  options?: {
    approvalMode?: boolean;
    baseUrl?: string;
    resolveUrl?: (url: string) => string;
    newsletterId?: string;
    subscriberId?: string;
    unsubscribeUrl?: string;
    trackingPixelUrl?: string;
  },
) {
  const meta = NEWSLETTER_CATEGORY_META[item.category];
  const baseUrl = (options?.baseUrl || "https://vietai.dev").replace(/\/$/, "");
  const toUrl = (raw: string) => {
    if (options?.resolveUrl) return options.resolveUrl(raw);
    const norm = normalizeNewsletterImageUrl(raw);
    if (/^https?:\/\//i.test(norm)) return norm;
    return `${baseUrl}${norm.startsWith("/") ? norm : `/${norm}`}`;
  };

  const trackClickUrl = (targetUrl: string) => {
    if (!targetUrl) return `${baseUrl}/newsletter`;
    if (options?.newsletterId && options?.subscriberId) {
      return `${baseUrl}/api/newsletter-track?type=click&nid=${encodeURIComponent(
        options.newsletterId,
      )}&sid=${encodeURIComponent(options.subscriberId)}&url=${encodeURIComponent(targetUrl)}`;
    }
    return targetUrl;
  };

  const resolvedPool = (
    item.images && item.images.length > 0
      ? item.images
      : pickMixedRandomImages(item.category, 3)
  )
    .map(normalizeNewsletterImageUrl)
    .slice(0, 3);

  const sections = parseNewsletterSections({ ...item, images: resolvedPool });
  const heroRaw =
    item.featuredStory?.image || resolvedPool[0] || EDITORIAL_POOL.featuredMarkets;
  const heroImage = toUrl(heroRaw);
  const heroCaption = getAssetCaption(heroRaw);

  const emailSections = sections.map((sec) => ({
    heading: sec.heading,
    body: sec.body,
    image: sec.image ? toUrl(sec.image) : undefined,
    caption: sec.image ? sec.caption || getAssetCaption(sec.image) : undefined,
  }));

  const approvalMode = options?.approvalMode ?? false;
  const readOnlineUrl = `${baseUrl}/newsletter${
    item.id && item.id !== "draft" ? `?issue=${encodeURIComponent(item.id)}` : ""
  }`;

  const cryptoNews = (item.cryptoNews ?? []).map((s) => ({
    ...s,
    image: s.image ? toUrl(s.image) : toUrl(EDITORIAL_POOL.cryptoBtc),
    url: trackClickUrl(s.url),
  }));

  const stockNews = (item.stockNews ?? []).map((s) => ({
    ...s,
    image: s.image ? toUrl(s.image) : toUrl(EDITORIAL_POOL.stocksEquities),
    url: trackClickUrl(s.url),
  }));

  const economyNews = (item.economyNews ?? []).map((s) => ({
    ...s,
    image: s.image ? toUrl(s.image) : toUrl(EDITORIAL_POOL.economyFed),
    url: trackClickUrl(s.url),
  }));

  const featuredStory = item.featuredStory
    ? {
        ...item.featuredStory,
        image: toUrl(item.featuredStory.image || EDITORIAL_POOL.featuredMarkets),
        url: trackClickUrl(item.featuredStory.url),
      }
    : undefined;

  const investingGuide = item.investingGuide
    ? {
        ...item.investingGuide,
        depositUrl: trackClickUrl(
          `${baseUrl}${item.investingGuide.depositPath || "/deposit"}`,
        ),
        serviceUrl: trackClickUrl(
          `${baseUrl}${item.investingGuide.servicePath || "/dashboard"}`,
        ),
      }
    : undefined;

  const serviceMeta = investingGuide
    ? NEWSLETTER_SERVICE_META[investingGuide.serviceKey]
    : undefined;

  const defaultCtaLabel = approvalMode
    ? "Review & Approve in Admin"
    : investingGuide
      ? `Deposit & Open ${investingGuide.serviceLabel}`
      : "Read Online & Archive";

  const defaultCtaUrl = approvalMode
    ? `${baseUrl}/admin`
    : investingGuide?.serviceUrl || readOnlineUrl;

  return {
    kicker: serviceMeta?.kicker || meta.kicker,
    categoryLabel: investingGuide ? `${investingGuide.serviceLabel} Guide` : meta.label,
    editionNumber: item.editionNumber,
    headline: item.headline,
    subtitle: item.subtitle,
    summary: item.summary,
    dateLabel: new Date(item.approvedAt ?? item.createdAt).toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    readTime: item.readTime || "5 min read",
    highlightLabel: item.highlightLabel,
    highlightValue: item.highlightValue,
    heroImage,
    heroCaption,
    marketOverview: item.marketOverview,
    featuredStory,
    investingGuide,
    cryptoNews,
    stockNews,
    investingInsights: item.investingInsights,
    economyNews,
    sections: emailSections,
    approvalMode,
    readOnlineUrl,
    websiteUrl: baseUrl,
    archiveUrl: `${baseUrl}/newsletter`,
    privacyUrl: `${baseUrl}/privacy`,
    unsubscribeUrl: options?.unsubscribeUrl || `${baseUrl}/newsletter?unsubscribe=manage`,
    trackingPixelUrl: options?.trackingPixelUrl,
    ctaLabel: defaultCtaLabel,
    ctaUrl: defaultCtaUrl,
  };
}

export function attachMixedImagesToSections(
  sections: NewsletterSection[],
  images: string[],
  category: NewsletterCategory,
): NewsletterSection[] {
  const normalized = images.map(normalizeNewsletterImageUrl).filter(Boolean);
  const pool =
    normalized.length >= 2
      ? normalized
      : Array.from(
          new Set([...normalized, ...pickMixedRandomImages(category, 3)]),
        );

  const inlineSlots = [pool[1], pool[2]].filter(Boolean);
  let slotCursor = 0;

  return sections.map((sec, idx) => {
    const shouldHaveInline = idx === 1 || idx === 3;
    if (!shouldHaveInline || slotCursor >= inlineSlots.length) {
      return {
        heading: sec.heading,
        body: sec.body,
        image: undefined,
        caption: undefined,
      };
    }
    const chosen = sec.image
      ? normalizeNewsletterImageUrl(sec.image)
      : inlineSlots[slotCursor];
    slotCursor++;
    return {
      heading: sec.heading,
      body: sec.body,
      image: chosen,
      caption: sec.caption || (chosen ? getAssetCaption(chosen) : undefined),
    };
  });
}

export function parseNewsletterSections(item: NewsletterItem): NewsletterSection[] {
  const images =
    item.images && item.images.length > 0
      ? item.images.map(normalizeNewsletterImageUrl).slice(0, 3)
      : pickMixedRandomImages(item.category, 3);

  if (item.sections && item.sections.length > 0) {
    return attachMixedImagesToSections(item.sections, images, item.category);
  }

  const chunks = (item.body || "")
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (chunks.length === 0) {
    return (
      buildBrandedNewsletterDraft({
        category: item.category,
        images,
      }).sections ?? []
    );
  }

  const parsed: NewsletterSection[] = [];
  const defaultTitles = [
    "Executive Briefing & Market Summary",
    "Global Liquidity & Index Positioning",
    "Digital Assets & Institutional Flows",
    "Macro Policy & Fixed-Income Watch",
    "Risk Management & Session Outlook",
  ];

  let idx = 0;
  for (let i = 0; i < chunks.length; i++) {
    const chunk = chunks[i]!;
    const lines = chunk.split("\n");
    if (lines[0]?.startsWith("## ") && lines.length > 1) {
      parsed.push({
        heading: lines[0].replace(/^##\s*/, "").trim(),
        body: lines.slice(1).join("\n").trim(),
      });
    } else if (lines[0]?.startsWith("## ") && chunks[i + 1]) {
      parsed.push({
        heading: lines[0].replace(/^##\s*/, "").trim(),
        body: chunks[++i]!,
      });
    } else {
      parsed.push({
        heading: defaultTitles[idx % defaultTitles.length]!,
        body: chunk,
      });
      idx++;
    }
  }

  return attachMixedImagesToSections(parsed, images, item.category);
}

export function buildBrandedNewsletterDraft(input: {
  category: NewsletterCategory;
  headline?: string;
  subtitle?: string;
  summary?: string;
  body?: string;
  sections?: NewsletterSection[];
  hugeAmount?: number;
  highlightLabel?: string;
  highlightValue?: string;
  images?: string[];
  autoDaily?: boolean;
}): Omit<NewsletterItem, "id" | "createdAt" | "status"> {
  const dateLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  const hugeAmt = formatNewsletterMoney(input.hugeAmount ?? 2500000);
  const payoutAmt = formatNewsletterMoney(
    Math.max(480000, Math.round((input.hugeAmount ?? 1420000) * 0.62)),
  );

  const presets: Record<
    NewsletterCategory,
    {
      headline: string;
      subtitle: string;
      summary: string;
      readTime: string;
      highlightLabel: string;
      highlightValue: string;
      sections: NewsletterSection[];
    }
  > = {
    ai_systems: {
      headline: `AI Infrastructure, Semiconductor Capex & Algorithmic Market Structure`,
      subtitle: `Daily Quantitative Intelligence & Technology Research · ${dateLabel}`,
      readTime: "5 min read",
      summary:
        "Institutional technology desks continue evaluating compute capital expenditure, cloud hyperscaler margins, and algorithmic cross-venue liquidity dispersion.",
      highlightLabel: "Desk Coverage",
      highlightValue: "Global Tech & Markets",
      sections: [
        {
          heading: "01. Hyperscaler Compute Demand & Semiconductor Supply",
          body: "Enterprise software and semiconductor earnings guidance remain anchored by multi-year data-center expansion commitments across North America, Europe, and Asia-Pacific.\n\nAnalysts continue separating realized recurring cloud revenue from speculative capex guidance as quarterly reporting unfolds.",
        },
        {
          heading: "02. Cross-Asset Volatility & Execution Liquidity",
          body: "Co-located algorithmic desks adjust position sizing continuously around major CPI, payroll, and central-bank announcements to limit spread slippage across equity indices and digital assets.",
        },
        {
          heading: "03. Portfolio Discipline & Risk Controls",
          body: "Balanced capital allocation pairs liquid benchmark indices with disciplined drawdown guardrails rather than concentrated single-theme leverage.",
        },
      ],
    },
    world_crypto: {
      headline: `Global Crypto Markets: Institutional Spot Liquidity & Multi-Chain Settlement`,
      subtitle: `World Digital Assets & Macro Liquidity Brief · ${dateLabel}`,
      readTime: "5 min read",
      summary:
        "Institutional allocators, spot ETF liquidity desks, and regulated custody providers review Bitcoin and Ethereum market depth alongside macro rate expectations.",
      highlightLabel: "Coverage Focus",
      highlightValue: "BTC · ETH · Global Flows",
      sections: [
        {
          heading: "01. Spot Custody & Institutional Flow Trends",
          body: "Regulated spot custody infrastructure and exchange order-book depth remain central drivers of Bitcoin and Ethereum price discovery across Asian, European, and US sessions.",
        },
        {
          heading: "02. Stablecoin Settlement Velocity",
          body: "Cross-border stablecoin circulation continues serving as the primary liquidity bridge between fiat banking rails and on-chain settlement networks.",
        },
        {
          heading: "03. Regulatory & Risk Outlook",
          body: "Jurisdictional licensing clarity in Europe, Asia, and North America shapes institutional onboarding while volatility risk management remains paramount.",
        },
      ],
    },
    huge_investment: {
      headline: `Capital Markets Spotlight: ${hugeAmt} Multi-Asset Mandate & Equity Flows`,
      subtitle: `Institutional Allocation & Public Markets Brief · ${dateLabel}`,
      readTime: "5 min read",
      summary: `Institutional capital rotation across global equities, real assets, and quantitative mandates highlights disciplined diversification across a ${hugeAmt} benchmark framework.`,
      highlightLabel: "Reference Allocation",
      highlightValue: hugeAmt,
      sections: [
        {
          heading: "01. Multi-Asset Portfolio Construction",
          body: `Allocating capital across liquid public equities, commodities, and hedged digital strategies balances growth participation against macro rate volatility.`,
        },
        {
          heading: "02. Corporate Earnings & Balance Sheet Quality",
          body: "Institutional fund flows continue rewarding free-cash-flow resilience, modest net leverage, and transparent shareholder capital returns.",
        },
        {
          heading: "03. Risk Watch & Diversification",
          body: "Concentrated single-sector bets face sharper drawdowns during rate repricing windows; broad asset-class balance supports steadier risk-adjusted compounding.",
        },
      ],
    },
    withdrawals: {
      headline: `Macro Policy, Treasury Liquidity & ${payoutAmt} Settlement Operations`,
      subtitle: `VIET AI Economy, Central Banks & Treasury Report · ${dateLabel}`,
      readTime: "5 min read",
      summary: `Treasury operations and macro liquidity review covering central-bank rate signals, sovereign yields, and ${payoutAmt} in verified multi-rail settlement disbursements.`,
      highlightLabel: "Treasury Settlement",
      highlightValue: payoutAmt,
      sections: [
        {
          heading: "01. Interest Rates, Inflation & Central Bank Signals",
          body: "Sovereign bond markets remain focused on core inflation trends, labor-market resilience, and forward Federal Reserve and ECB rate guidance.",
        },
        {
          heading: "02. Multi-Rail Crypto & Banking Settlement",
          body: `Verified treasury settlement workflows totaled ${payoutAmt} across supported digital-asset networks and correspondent payout rails with transparent audit tracking.`,
        },
        {
          heading: "03. Custody Controls & Informational Notice",
          body: "All capital disbursements operate under dual-control verification and member lock-term disclosures. Informational commentary is provided strictly for educational research.",
        },
      ],
    },
  };

  const preset = presets[input.category];
  const rawImages =
    input.images && input.images.length > 0
      ? input.images.map(normalizeNewsletterImageUrl)
      : pickMixedRandomImages(input.category, 3);
  const chosenImages =
    rawImages.length >= 3
      ? rawImages.slice(0, 3)
      : Array.from(
          new Set([...rawImages, ...pickMixedRandomImages(input.category, 3)]),
        ).slice(0, 3);

  let finalSections: NewsletterSection[];
  if (input.sections && input.sections.length > 0) {
    finalSections = attachMixedImagesToSections(
      input.sections,
      chosenImages,
      input.category,
    );
  } else if (input.body?.trim()) {
    finalSections = parseNewsletterSections({
      id: "draft",
      category: input.category,
      headline: input.headline?.trim() || preset.headline,
      subtitle: input.subtitle?.trim() || preset.subtitle,
      summary: input.summary?.trim() || preset.summary,
      body: input.body.trim(),
      highlightLabel: input.highlightLabel?.trim() || preset.highlightLabel,
      highlightValue: input.highlightValue?.trim() || preset.highlightValue,
      images: chosenImages,
      status: "pending_approval",
      createdAt: new Date().toISOString(),
    });
  } else {
    finalSections = attachMixedImagesToSections(
      preset.sections,
      chosenImages,
      input.category,
    );
  }

  const combinedBody =
    input.body?.trim() ||
    finalSections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n");

  return {
    category: input.category,
    headline: input.headline?.trim() || preset.headline,
    subtitle: input.subtitle?.trim() || preset.subtitle,
    summary: input.summary?.trim() || preset.summary,
    body: combinedBody,
    sections: finalSections,
    readTime: preset.readTime,
    highlightLabel: input.highlightLabel?.trim() || preset.highlightLabel,
    highlightValue: input.highlightValue?.trim() || preset.highlightValue,
    images: chosenImages,
    autoDaily: input.autoDaily,
  };
}

/**
 * Generates an editorial Investing & Onboarding Guide strictly for ONE platform service
 * (AI Bots OR Copy Trading OR Investment Plans OR Cloud Mining OR Gold Mining OR Trading Signals).
 * Never merges multiple services into one email.
 */
export function buildServiceGuideNewsletterDraft(input: {
  serviceKey: NewsletterServiceKey;
  picks: NewsletterGuidePick[];
  topic?: string;
  headline?: string;
  subtitle?: string;
  summary?: string;
  body?: string;
  images?: string[];
  baseUrl?: string;
}): Omit<NewsletterItem, "id" | "createdAt" | "status"> {
  const meta = NEWSLETTER_SERVICE_META[input.serviceKey];
  const siteBase = (input.baseUrl || "https://vietai.dev").replace(/\/$/, "");
  const picks =
    input.picks && input.picks.length > 0 ? input.picks.slice(0, 6) : [meta.fallbackPick];
  const primary = picks[0]!;
  const namesList = picks.map((p) => p.name).join(", ");
  const additionalSuffix = picks.length > 1 ? ` + ${picks.length - 1} More` : "";

  const dateLabel = new Date().toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const headlineMap: Record<NewsletterServiceKey, string> = {
    aiBots: `Deposit & Trade Automatically with ${primary.name}${additionalSuffix}: VIET AI Investing Guide`,
    copyTrading: `Mirror ${primary.name}${additionalSuffix} on VIET AI: Step-by-Step Deposit & Copy Trading Guide`,
    investmentPlans: `Allocate into ${primary.name}${additionalSuffix}: VIET AI Portfolio Deposit & Setup Guide`,
    mining: `Launch Cloud Mining with ${primary.name}${additionalSuffix}: Deposit & Activation Guide`,
    goldMining: `Add Gold Mining Exposure with ${primary.name}${additionalSuffix}: Deposit & Vault Guide`,
    signals: `Trade with ${primary.name}${additionalSuffix}: VIET AI Deposit & Signal Activation Guide`,
  };

  const headline = input.headline?.trim() || headlineMap[input.serviceKey];
  const subtitle =
    input.subtitle?.trim() ||
    `${meta.label} Onboarding Edition · Visit ${siteBase.replace(/^https?:\/\//, "")}, Fund Wallet & Choose ${namesList} · ${dateLabel}`;

  const summary =
    input.summary?.trim() ||
    `Standalone investor guide strictly for ${meta.label}. Access ${siteBase}, deposit funds into your wallet (${siteBase}/deposit), and select ${namesList} from the live ${meta.label} catalog to begin automated execution under transparent performance tracking.`;

  const steps: string[] = [
    `Visit ${siteBase}/auth and sign in or create your VIET AI account.`,
    `Open Deposit Funds (${siteBase}/deposit) and fund your wallet using Crypto or Bank Transfer.`,
    `Navigate to ${meta.label} (${siteBase}${meta.servicePath}) from your dashboard navigation.`,
    `Select ${namesList}, set your capital allocation, and activate live automated trading.`,
  ];

  const investingGuide: NewsletterInvestingGuide = {
    serviceKey: input.serviceKey,
    serviceLabel: meta.label,
    servicePath: meta.servicePath,
    depositPath: "/deposit",
    actionLabel: meta.actionLabel,
    depositUrl: `${siteBase}/deposit`,
    serviceUrl: `${siteBase}${meta.servicePath}`,
    picks,
    steps,
  };

  const chosenImages =
    input.images && input.images.length > 0
      ? input.images.map(normalizeNewsletterImageUrl).slice(0, 3)
      : pickMixedRandomImages(meta.category, 3);

  const pickParagraphs = picks
    .map(
      (p, idx) =>
        `${idx + 1}. ${p.name} (${p.subtitle}) — ${p.metricA} | ${p.metricB}.${
          p.description ? ` ${p.description}` : ""
        }`,
    )
    .join("\n\n");

  const sections: NewsletterSection[] = attachMixedImagesToSections(
    [
      {
        heading: `01. Why ${meta.label} Fits Today's Strategy`,
        body: `${meta.overviewIntro}${input.topic?.trim() ? `\n\nEditorial Focus: ${input.topic.trim()}` : ""}`,
      },
      {
        heading: `02. Recommended ${meta.label} Selection${picks.length > 1 ? "s" : ""}`,
        body: pickParagraphs,
      },
      {
        heading: "03. How to Deposit & Activate on VIET AI",
        body: steps.map((s, i) => `Step ${i + 1}: ${s}`).join("\n\n"),
      },
      {
        heading: "04. Capital Discipline & Risk Notice",
        body: "Always size allocations to match your liquidity horizon and risk tolerance. Historical metrics shown for listed bots, traders, or mining tiers are informational and do not guarantee future performance.",
      },
    ],
    chosenImages,
    meta.category,
  );

  return {
    category: meta.category,
    serviceType: input.serviceKey,
    investingGuide,
    headline,
    subtitle,
    summary,
    body:
      input.body?.trim() ||
      sections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n"),
    sections,
    readTime: "4 min read",
    highlightLabel: `Recommended ${meta.pickNoun}`,
    highlightValue: `${primary.name} · ${primary.metricA}`,
    images: chosenImages,
  };
}

