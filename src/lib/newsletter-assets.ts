export type NewsletterCategory =
  | "ai_systems"
  | "world_crypto"
  | "huge_investment"
  | "withdrawals";

export type NewsletterStatus = "pending_approval" | "published";

export type NewsletterSection = {
  heading: string;
  body: string;
  image?: string;
  caption?: string;
};

export type NewsletterItem = {
  id: string;
  category: NewsletterCategory;
  headline: string;
  subtitle: string;
  summary: string;
  body: string;
  sections?: NewsletterSection[];
  readTime?: string;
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

export type NewsletterAsset = {
  url: string;
  label: string;
  caption: string;
  category: NewsletterCategory | "all";
};

const INTERNET_IMG = {
  aiCluster:
    "https://plus.unsplash.com/premium_photo-1764705618971-bf125023ac6e?auto=format&fit=crop&w=960&h=400&q=80",
  aiNetwork:
    "https://plus.unsplash.com/premium_photo-1764691402272-da10f0911e9e?auto=format&fit=crop&w=960&h=400&q=80",
  aiServers:
    "https://plus.unsplash.com/premium_photo-1740363268539-cd9093c3b5d1?auto=format&fit=crop&w=960&h=400&q=80",
  aiCircuit:
    "https://plus.unsplash.com/premium_photo-1683121710572-7723bd2e235d?auto=format&fit=crop&w=960&h=400&q=80",
  aiRack:
    "https://images.unsplash.com/photo-1506399558188-acca6f8cbf41?auto=format&fit=crop&w=960&h=400&q=80",
  aiChip:
    "https://images.unsplash.com/photo-1518770660439-4636190af475?auto=format&fit=crop&w=960&h=400&q=80",
  cryptoChart:
    "https://images.unsplash.com/photo-1590283603385-17ffb3a7f29f?auto=format&fit=crop&w=960&h=400&q=80",
  bitcoinDesk:
    "https://images.unsplash.com/photo-1645068724842-fa57112a77a3?auto=format&fit=crop&w=960&h=400&q=80",
  cryptoCandles:
    "https://images.unsplash.com/photo-1589560989620-61bf48e97abb?auto=format&fit=crop&w=960&h=400&q=80",
  orderflowTerminal:
    "https://images.unsplash.com/photo-1611974789855-9c2a0a7236a3?auto=format&fit=crop&w=960&h=400&q=80",
  blockchainLedger:
    "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?auto=format&fit=crop&w=960&h=400&q=80",
  goldReserve:
    "https://plus.unsplash.com/premium_photo-1683122042555-e2ac5f67f77d?auto=format&fit=crop&w=960&h=400&q=80",
  goldVault:
    "https://plus.unsplash.com/premium_photo-1754340604590-5a1705aa565f?auto=format&fit=crop&w=960&h=400&q=80",
  financialTowers:
    "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=960&h=400&q=80",
  bullionBars:
    "https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&w=960&h=400&q=80",
  treasuryVault:
    "https://plus.unsplash.com/premium_photo-1754297916183-20562f91a5c9?auto=format&fit=crop&w=960&h=400&q=80",
  steelVaultDoor:
    "https://plus.unsplash.com/premium_photo-1672423156257-9a2bc5e1f480?auto=format&fit=crop&w=960&h=400&q=80",
  digitalSettlement:
    "https://images.unsplash.com/photo-1563986768609-322da13575f3?auto=format&fit=crop&w=960&h=400&q=80",
  treasuryAnalytics:
    "https://images.unsplash.com/photo-1551288049-bebda4e38f71?auto=format&fit=crop&w=960&h=400&q=80",
} as const;

const LEGACY_URL_MAP: Record<string, string> = {
  "/src/assets/images/newsletter_ai_trading_1796914868940.jpg": INTERNET_IMG.aiCluster,
  "/src/assets/images/newsletter_crypto_world_1796914869011.jpg": INTERNET_IMG.bitcoinDesk,
  "/src/assets/images/newsletter_wealth_fund_1796914868657.jpg": INTERNET_IMG.goldVault,
  "/src/assets/images/newsletter_payout_ledger_1796914868994.jpg": INTERNET_IMG.digitalSettlement,
  "/src/assets/images/newsletter_market_brief_1796914869622.jpg": INTERNET_IMG.orderflowTerminal,
  "/newsletter/ai-trading.jpg": INTERNET_IMG.aiCluster,
  "/newsletter/ai-bots.jpg": INTERNET_IMG.aiCircuit,
  "/newsletter/home-datacenter.jpg": INTERNET_IMG.aiServers,
  "/newsletter/signals-app.jpg": INTERNET_IMG.aiNetwork,
  "/newsletter/crypto-world.jpg": INTERNET_IMG.bitcoinDesk,
  "/newsletter/home-markets.jpg": INTERNET_IMG.cryptoChart,
  "/newsletter/hero-trading.jpg": INTERNET_IMG.orderflowTerminal,
  "/newsletter/copy-traders.jpg": INTERNET_IMG.cryptoCandles,
  "/newsletter/wealth-fund.jpg": INTERNET_IMG.goldVault,
  "/newsletter/gold-mining.jpg": INTERNET_IMG.bullionBars,
  "/newsletter/mining-farm.jpg": INTERNET_IMG.aiRack,
  "/newsletter/home-hero-nyc.jpg": INTERNET_IMG.financialTowers,
  "/newsletter/payout-ledger.jpg": INTERNET_IMG.digitalSettlement,
  "/newsletter/security.jpg": INTERNET_IMG.steelVaultDoor,
  "/newsletter/home-analysts.jpg": INTERNET_IMG.treasuryAnalytics,
  "/newsletter/market-brief.jpg": INTERNET_IMG.blockchainLedger,
};

export function normalizeNewsletterImageUrl(url: string): string {
  const trimmed = url.trim();
  const mapped = LEGACY_URL_MAP[trimmed] ?? trimmed;
  if (
    (mapped.includes("images.unsplash.com/") ||
      mapped.includes("plus.unsplash.com/")) &&
    mapped.includes("w=1200")
  ) {
    return mapped.replace("w=1200", "w=960&h=400");
  }
  return mapped;
}

export const NEWSLETTER_ASSET_LIBRARY: NewsletterAsset[] = [
  {
    url: INTERNET_IMG.aiCluster,
    label: "AI Compute Cluster",
    caption: "High-throughput AI server aisle executing quantitative inference and order routing.",
    category: "ai_systems",
  },
  {
    url: INTERNET_IMG.aiNetwork,
    label: "Neural Mesh Fabric",
    caption: "Low-latency telemetry nodes synchronizing live spot and perpetual market signals.",
    category: "ai_systems",
  },
  {
    url: INTERNET_IMG.aiServers,
    label: "Co-Located Data Center",
    caption: "Enterprise server corridor powering automated execution 24/7.",
    category: "ai_systems",
  },
  {
    url: INTERNET_IMG.aiCircuit,
    label: "Neural Processor Core",
    caption: "Dedicated hardware logic running multi-horizon risk and drawdown calibration.",
    category: "ai_systems",
  },
  {
    url: INTERNET_IMG.aiRack,
    label: "GPU Server Infrastructure",
    caption: "Redundant server racks supporting cross-venue algorithmic trading workloads.",
    category: "ai_systems",
  },
  {
    url: INTERNET_IMG.bitcoinDesk,
    label: "Bitcoin Market Liquidity",
    caption: "Physical and digital Bitcoin reserves anchored against live institutional chart action.",
    category: "world_crypto",
  },
  {
    url: INTERNET_IMG.cryptoChart,
    label: "BTC Price Terminal",
    caption: "Real-time BTC/USD candlestick depth monitored across global liquidity venues.",
    category: "world_crypto",
  },
  {
    url: INTERNET_IMG.cryptoCandles,
    label: "Crypto Candlestick Feed",
    caption: "Multi-session cryptocurrency trend tracking across Asian, EU, and US desks.",
    category: "world_crypto",
  },
  {
    url: INTERNET_IMG.orderflowTerminal,
    label: "Multi-Asset Orderflow",
    caption: "Live global market structure and institutional equity-crypto correlation flows.",
    category: "world_crypto",
  },
  {
    url: INTERNET_IMG.blockchainLedger,
    label: "Distributed Ledger Rail",
    caption: "Cross-chain digital asset settlement architecture and validator liquidity.",
    category: "world_crypto",
  },
  {
    url: INTERNET_IMG.goldVault,
    label: "Institutional Bullion Vault",
    caption: "Audited gold bullion reserves supporting diversified institutional capital mandates.",
    category: "huge_investment",
  },
  {
    url: INTERNET_IMG.goldReserve,
    label: "Gold Reserve Holdings",
    caption: "Hard-asset bullion allocation paired with algorithmic digital-asset strategies.",
    category: "huge_investment",
  },
  {
    url: INTERNET_IMG.bullionBars,
    label: "Refined Gold Bars",
    caption: "Certified investment-grade gold bars backing commodity yield tranches.",
    category: "huge_investment",
  },
  {
    url: INTERNET_IMG.financialTowers,
    label: "Global Capital Center",
    caption: "Institutional asset coverage across major international financial districts.",
    category: "huge_investment",
  },
  {
    url: INTERNET_IMG.treasuryVault,
    label: "Treasury Liquidity Reserve",
    caption: "Dedicated reserve liquidity pool supporting scheduled member withdrawals.",
    category: "withdrawals",
  },
  {
    url: INTERNET_IMG.steelVaultDoor,
    label: "Cold Custody Vault",
    caption: "Multi-signature custody and security verification protecting every payout.",
    category: "withdrawals",
  },
  {
    url: INTERNET_IMG.digitalSettlement,
    label: "Global Payment Settlement",
    caption: "Verified crypto and banking rail disbursements cleared through Treasury Ops.",
    category: "withdrawals",
  },
  {
    url: INTERNET_IMG.treasuryAnalytics,
    label: "Treasury Analytics Desk",
    caption: "Quantitative verification of daily yield accrual and cleared payout batches.",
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
      INTERNET_IMG.aiCluster,
      INTERNET_IMG.aiCircuit,
      INTERNET_IMG.aiServers,
      INTERNET_IMG.aiNetwork,
      INTERNET_IMG.cryptoChart,
      INTERNET_IMG.treasuryAnalytics,
    ],
  },
  world_crypto: {
    label: "World Crypto News",
    shortLabel: "World Crypto",
    kicker: "VIET AI GLOBAL DIGITAL ASSETS",
    defaultImages: [
      INTERNET_IMG.bitcoinDesk,
      INTERNET_IMG.cryptoChart,
      INTERNET_IMG.orderflowTerminal,
      INTERNET_IMG.cryptoCandles,
      INTERNET_IMG.blockchainLedger,
      INTERNET_IMG.financialTowers,
    ],
  },
  huge_investment: {
    label: "Huge Investment Spotlight",
    shortLabel: "Huge Investment",
    kicker: "VIET AI INSTITUTIONAL ALLOCATION",
    defaultImages: [
      INTERNET_IMG.goldVault,
      INTERNET_IMG.financialTowers,
      INTERNET_IMG.goldReserve,
      INTERNET_IMG.bullionBars,
      INTERNET_IMG.aiCluster,
      INTERNET_IMG.treasuryAnalytics,
    ],
  },
  withdrawals: {
    label: "Withdrawals & Payouts",
    shortLabel: "Withdrawals",
    kicker: "VIET AI TREASURY SETTLEMENTS",
    defaultImages: [
      INTERNET_IMG.digitalSettlement,
      INTERNET_IMG.steelVaultDoor,
      INTERNET_IMG.treasuryVault,
      INTERNET_IMG.bitcoinDesk,
      INTERNET_IMG.treasuryAnalytics,
      INTERNET_IMG.orderflowTerminal,
    ],
  },
};

function shuffleArray<T>(list: T[]): T[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/**
 * Picks a randomized, mixed editorial selection combining category-relevant scenes
 * with global market, analyst, data center, and vault visuals so every dispatch has fresh varied imagery.
 */
export function pickMixedRandomImages(
  category: NewsletterCategory,
  count = 3,
): string[] {
  const catPool = shuffleArray(
    NEWSLETTER_ASSET_LIBRARY.filter((a) => a.category === category).map((a) => a.url),
  );
  const globalPool = shuffleArray(
    NEWSLETTER_ASSET_LIBRARY.filter((a) => a.category !== category).map((a) => a.url),
  );

  // Interleave category photos with wider platform scenes for rich visual variety
  const mixed: string[] = [];
  const primary = catPool[0];
  if (primary) mixed.push(primary);

  let ci = 1;
  let gi = 0;
  while (mixed.length < count && (ci < catPool.length || gi < globalPool.length)) {
    if (gi < globalPool.length && mixed.length < count) {
      mixed.push(globalPool[gi++]!);
    }
    if (ci < catPool.length && mixed.length < count) {
      mixed.push(catPool[ci++]!);
    }
  }
  return Array.from(new Set(mixed)).slice(0, count);
}

export function getAssetCaption(url: string): string {
  const norm = normalizeNewsletterImageUrl(url);
  return (
    NEWSLETTER_ASSET_LIBRARY.find((a) => a.url === norm)?.caption ??
    "VIET AI institutional market desk visual briefing."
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

export function buildNewsletterEmailProps(
  item: NewsletterItem,
  options?: {
    approvalMode?: boolean;
    baseUrl?: string;
    resolveUrl?: (url: string) => string;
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

  const resolvedPool = (
    item.images && item.images.length > 0
      ? item.images
      : pickMixedRandomImages(item.category, 3)
  )
    .map(normalizeNewsletterImageUrl)
    .slice(0, 3);

  const sections = parseNewsletterSections({ ...item, images: resolvedPool });
  const heroRaw = resolvedPool[0] ?? INTERNET_IMG.aiCluster;
  const heroImage = toUrl(heroRaw);
  const heroCaption = getAssetCaption(heroRaw);

  const emailSections = sections.map((sec) => ({
    heading: sec.heading,
    body: sec.body,
    image: sec.image ? toUrl(sec.image) : undefined,
    caption: sec.image ? sec.caption || getAssetCaption(sec.image) : undefined,
  }));

  const approvalMode = options?.approvalMode ?? false;

  return {
    kicker: meta.kicker,
    categoryLabel: meta.label,
    headline: item.headline,
    subtitle: item.subtitle,
    summary: item.summary,
    dateLabel: new Date(item.approvedAt ?? item.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    }),
    readTime: item.readTime || "6 min read",
    highlightLabel: item.highlightLabel,
    highlightValue: item.highlightValue,
    heroImage,
    heroCaption,
    sections: emailSections,
    galleryImages: [],
    approvalMode,
    ctaLabel: approvalMode ? "Review & Approve in Admin" : "Open VIET AI Platform",
    ctaUrl: approvalMode ? `${baseUrl}/admin` : `${baseUrl}/dashboard`,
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
          new Set([
            ...normalized,
            ...pickMixedRandomImages(category, 3),
          ]),
        );

  // Restrained editorial rhythm: place inline figures ONLY on key mid-article sections
  // (section index 1 and 3, max 2 inline images) so the hero + inline visuals never exceed 3 images total.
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

/**
 * Ensures any NewsletterItem (preset, AI-generated, custom edited, or legacy) exposes structured
 * multi-section journalism with restrained, balanced inline visuals.
 */
export function parseNewsletterSections(item: NewsletterItem): NewsletterSection[] {
  const images =
    item.images && item.images.length > 0
      ? item.images.map(normalizeNewsletterImageUrl).slice(0, 3)
      : pickMixedRandomImages(item.category, 3);

  if (item.sections && item.sections.length > 0) {
    return attachMixedImagesToSections(item.sections, images, item.category);
  }

  const chunks = item.body
    .split(/\n{2,}/)
    .map((c) => c.trim())
    .filter(Boolean);

  if (chunks.length === 0) {
    return buildBrandedNewsletterDraft({
      category: item.category,
      images,
    }).sections ?? [];
  }

  const parsed: NewsletterSection[] = [];
  const defaultTitles = [
    "Executive Briefing & Desk Summary",
    "Global Liquidity & Order-Book Analysis",
    "Algorithmic Risk & Strategy Allocation",
    "Infrastructure, Custody & Yield Controls",
    "Settlement Operations & Forward Outlook",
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
  const meta = NEWSLETTER_CATEGORY_META[input.category];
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
      headline: `VIET AI Neural Engine v4.8 Expands Cross-Venue Liquidity Capture & Execution Precision`,
      subtitle: `Daily Quantitative Intelligence & Execution Research · ${dateLabel}`,
      readTime: "6 min read",
      summary:
        "Our multi-horizon algorithmic execution cluster completed latency compression upgrades across BTC, ETH, gold, and FX liquidity venues, lifting net risk-adjusted fill efficiency and trimming slippage across all member accounts.",
      highlightLabel: "24h Execution Uptime",
      highlightValue: "99.98%",
      sections: [
        {
          heading: "01. Neural Engine Calibration Across 14 Institutional Liquidity Venues",
          body: "Over the past 24-hour cycle, VIET AI quantitative infrastructure completed an end-to-end calibration pass spanning 14 deep-liquidity spot and derivative venues. Order-routing latency during overlapping London and New York cash sessions dropped by 18.4 milliseconds on average, allowing automated bots to capture micro-spread imbalances before high-frequency market makers re-price top-of-book depth.\n\nCrucially, this upgrade operates transparently beneath every active Quantum Alpha, Arbitrage Core, and Momentum Neural deployment—requiring zero manual restarts from account holders.",
        },
        {
          heading: "02. Volatility-Weighted Position Sizing & Drawdown Guardrails",
          body: "Macro cross-currents continue to compress intraday correlation between equities, gold bullion, and major digital assets. To protect principal while compounding daily returns, VIET AI adaptive volatility engines dynamically widen or tighten per-trade exposure caps based on 15-minute realized variance and perpetual funding spreads.\n\nWhen sudden macro releases trigger liquidity gaps, automated circuit breakers immediately shift active bots into delta-neutral hedging posture until spread stability returns.",
        },
        {
          heading: "03. Copy-Trading Synchronisation & Lead Strategist Telemetry",
          body: "Alongside autonomous AI bots, verified human-supervised copy trading desks achieved a strong positive Sharpe progression this week. Order mirroring now propagates position adjustments in sub-second intervals so follower accounts receive closely aligned entry and exit levels without queue slippage.\n\nAdministrators and members can inspect live daily PnL progression, capital allocation, and active lock terms directly within the Copy Trading and Portfolio command panels.",
        },
        {
          heading: "04. Hardware Infrastructure & Distributed Inference Cluster",
          body: "Behind the trading interface, our co-located GPU compute fabric processes millions of tick updates per minute across BTC/USDT, ETH/USDT, XAU/USD, and G10 FX benchmarks. Dual-redundant telemetry pipelines confirm unbroken 99.98% execution uptime across primary and disaster-recovery clusters.\n\nThis uninterrupted compute uptime ensures trailing take-profit orders and hedge ratios remain enforced around the clock.",
        },
        {
          heading: "05. Member Portfolio Action Notes & Forward Session Outlook",
          body: "Heading into the upcoming global session, directional conviction remains strongest across structured quantitative strategies pairing spot BTC liquidity with gold hedge exposures. Members maintaining active services through their designated minimum lock term retain 100% of accrued yield upon profit settlement.\n\nTo expand or diversify existing bot capital, review open slots under AI Trading Bots or explore managed tiers in Investment Plans.",
        },
      ],
    },
    world_crypto: {
      headline: `Global Crypto Institutional Inflows Accelerate Across Regulated Custody & Spot Rails`,
      subtitle: `World Digital Assets & Macro Liquidity Brief · ${dateLabel}`,
      readTime: "7 min read",
      summary:
        "Sovereign wealth desks, ETF liquidity providers, and multi-chain corporate treasuries expanded Bitcoin and Ethereum settlement volumes across Asian, European, and North American trading desks over the past session.",
      highlightLabel: "Global Liquidity Flow",
      highlightValue: "+$4.8B / 24h",
      sections: [
        {
          heading: "01. Sovereign & ETF Spot Absorption Tightens Exchange Supply",
          body: "Cross-exchange Bitcoin order books recorded sustained net spot outflows into qualified cold custody over the last 24 hours as institutional allocators absorbed available supply ahead of quarterly derivative settlements. Net inflows into structured crypto mandates outpaced short-term leveraged liquidations by a wide margin, reinforcing constructive support across major currency pairs.\n\nRather than chasing illiquid breakout spikes, institutional desks increasingly deploy time-weighted algorithmic slicing—mirroring the exact execution philosophy engineered inside VIET AI automated desks.",
        },
        {
          heading: "02. Ethereum Settlement Velocity & Multi-Chain Stablecoin Circulation",
          body: "On-chain data across Ethereum Layer-1 and major settlement rollups points to rising active validator participation paired with expanding institutional stablecoin velocity. USDT and USDC cross-venue settlement throughput strengthened across Singapore and European liquidity desks, indicating fresh dry powder rotating into yield-generating digital strategies.\n\nAt VIET AI, multi-network wallet infrastructure supports instant asset tracking across BTC, ETH, USDT, SOL, BNB, and additional supported vaults.",
        },
        {
          heading: "03. Macro Cross-Asset Positioning: Digital Assets Meet Bullion",
          body: "With sovereign debt yields fluctuating across major economies, portfolio managers are pairing digital-asset growth exposure with physical-backed commodities such as gold to stabilize net portfolio volatility. Cross-correlation modeling shows blended crypto + gold allocations consistently outperforming single-asset exposure on a risk-adjusted basis.\n\nMembers can combine digital asset bots with audited Gold Mining contracts inside a unified dashboard balance.",
        },
        {
          heading: "04. Hashrate Expansion & Cloud Compute Economics",
          body: "Global Bitcoin network difficulty continues trending higher as industrial hydro-cooled mining campuses deploy next-generation silicon. Rather than bearing hardware logistics, hosting tariffs, or facility maintenance overhead personally, VIET AI Cloud Mining members lock deterministic daily payout schedules backed by active infrastructure pools.",
        },
        {
          heading: "05. Risk Desk Guidance & Next 48-Hour Catalysts",
          body: "Desk strategists recommend keeping diversified exposure balanced across algorithmic arbitrage bots, vetted copy traders, and liquid vault reserves ahead of upcoming macro liquidity windows. Active members with verified profiles retain uninterrupted access to cross-rail deposits and scheduled settlements.",
        },
      ],
    },
    huge_investment: {
      headline: `New ${hugeAmt} Institutional Mandate Deployed Across VIET AI Multi-Engine Yield Lines`,
      subtitle: `Private Capital Allocation & Mandate Dispatch · ${dateLabel}`,
      readTime: "6 min read",
      summary: `A landmark ${hugeAmt} multi-tranche institutional allocation has been deployed across VIET AI Quantum Bots, audited Gold Extraction lines, Cloud Hashrate infrastructure, and Premier Investment Portfolios.`,
      highlightLabel: "Mandate Capital Allocated",
      highlightValue: hugeAmt,
      sections: [
        {
          heading: `01. Inside Today's ${hugeAmt} Multi-Tranche Capital Deployment`,
          body: `Institutional demand for disciplined, algorithmic digital-asset and commodity yield reached a fresh milestone today with the deployment of a ${hugeAmt} multi-tranche capital mandate onto the VIET AI execution architecture. Executed via phased liquidity slices to ensure zero market impact, the allocation blends high-frequency quantitative trading with real-world bullion production and industrial mining capacity.\n\nPrivate wealth desks increasingly favor transparent telemetry, verifiable settlement rails, and diversified yield engines over passive idle balances.`,
        },
        {
          heading: "02. 40% Allocation to Algorithmic AI Spot & Cross-Venue Arbitrage",
          body: "Forty percent of the mandate capital was routed directly into non-directional and trend-adaptive AI Trading Bots operating across BTC, ETH, and major FX pairs. Using dynamic risk limits and strict stop-loss enforcement, algorithmic engines generate steady daily accrual while insulating principal from sudden single-venue shocks.\n\nIdentical bot engines remain open for active member subscriptions right from the AI Bots workspace.",
        },
        {
          heading: "03. 35% Allocation to Audited Gold Mining & Bullion Contracts",
          body: "To anchor long-horizon portfolio stability, thirty-five percent of the mandate entered verified Gold Mining extraction and refinery agreements. Gold allocations provide a tangible real-asset counterweight during currency fluctuations and generate predictable contract yields over their active duration.\n\nCombined with industrial ASIC crypto hashrate contracts, commodities continue to serve as a cornerstone hedge for institutional treasuries.",
        },
        {
          heading: "04. 25% Allocation to Verified Top-Tier Copy Trading Strategists",
          body: "The remaining quarter was allocated proportionally across vetted senior copy-trading managers maintaining verified multi-quarter track records, disciplined win rates, and capped drawdown thresholds. Automated position synchronization ensures capital follows top desks seamlessly.",
        },
        {
          heading: "05. Member Access to Identical Institutional Execution Tiers",
          body: "Unlike closed legacy funds that restrict institutional infrastructure to nine-figure accounts, VIET AI surfaces the exact same AI execution nodes, copy-trading managers, gold contracts, and managed investment plans to verified platform members.\n\nReview your active lock schedules and compounding projections under Investment Plans and Portfolio Analytics.",
        },
      ],
    },
    withdrawals: {
      headline: `Daily Treasury Payout Batch of ${payoutAmt} Cleared Across Crypto & Bank Settlement Rails`,
      subtitle: `VIET AI Withdrawals, Custody & Liquidity Report · ${dateLabel}`,
      readTime: "6 min read",
      summary: `Treasury operations settled ${payoutAmt} in verified member profit withdrawals and matured principal redemptions across USDT TRC20/ERC20, Bitcoin, Ethereum, and global institutional wire corridors on schedule.`,
      highlightLabel: "Today's Settled Payouts",
      highlightValue: payoutAmt,
      sections: [
        {
          heading: "01. Scheduled Payout Settlement Batch Cleared Without Backlog",
          body: `VIET AI Treasury Operations confirms successful completion of today's multi-rail settlement batch totaling ${payoutAmt} across verified member accounts. Both realized profit cash-outs from AI Bots, Copy Trading, Mining, and Investment Plans as well as direct Crypto Vault transfers cleared within target settlement windows.\n\nEvery disbursement undergoes multi-signature ledger verification to ensure accurate amounts, transparent fee breakdowns, and immutable transaction records.`,
        },
        {
          heading: "02. Multi-Rail Crypto & Wire Corridor Performance",
          body: "Digital settlement rails—led by USDT (TRC20 & ERC20), Bitcoin mainnet, and Ethereum—accounted for the majority of rapid disbursements today, delivering near-instant network confirmations once approved by Treasury Compliance. Traditional bank wire payouts also cleared through correspondent banking windows for fiat settlement requests.\n\nMembers can preview exact network or corridor fees transparently before confirming any withdrawal.",
        },
        {
          heading: "03. Multi-Signature Custody & KYC Verification Safeguards",
          body: "Speed never comes at the expense of account security. Every withdrawal corridor operates under strict multi-signature cold-to-warm liquidity balancing and verified KYC identity controls, protecting member balances from unauthorized third-party instructions.\n\nAccounts with verified KYC documentation enjoy priority queue routing and full access to all active payout methods.",
        },
        {
          heading: "04. Understanding Service Lock Terms & Profit Preservation",
          body: "As a reminder for active investors: each managed service may carry an administrator-configured minimum active holding window (Lock Period). Completing the active term unlocks 100% of accumulated profits for penalty-free withdrawal, whereas early termination returns original principal while forfeiting unmatured profit.\n\nYour remaining lock progress is clearly displayed before stopping any service.",
        },
        {
          heading: "05. How to Request Your Next Profit Payout",
          body: "Ready to realize returns from settled investments or transfer digital assets externally? Navigate to Withdraw or Crypto Vault from your account sidebar, select your preferred network or payout rail, and confirm the destination details. Treasury notifications update your inbox automatically at each settlement milestone.",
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
