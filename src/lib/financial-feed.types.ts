export type MarketAssetClass = "crypto" | "index" | "equity" | "commodity";

export interface MarketQuote {
  symbol: string;
  name: string;
  assetClass: MarketAssetClass;
  price: number;
  change24h: number;
  sparkline: number[];
  source: string;
  updatedAt: string;
}

export interface GlobalCryptoStats {
  totalMarketCapUsd: number;
  volume24hUsd: number;
  btcDominancePct: number;
  marketCapChange24hPct: number;
  updatedAt: string;
}

export type NewsDeskCategory =
  | "crypto"
  | "stocks"
  | "investing"
  | "economy"
  | "tech";

export interface NewsStory {
  id: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  category: NewsDeskCategory;
  image: string;
  publishedAt: string;
}

export interface MarketFeedSnapshot {
  fetchedAt: string;
  quotes: MarketQuote[];
  cryptoGlobal: GlobalCryptoStats | null;
  cryptoStories: NewsStory[];
  stockStories: NewsStory[];
  investingStories: NewsStory[];
  economyStories: NewsStory[];
  featuredStory: NewsStory | null;
  allStories: NewsStory[];
}

export const EDITORIAL_IMAGES = {
  featuredMarkets: "/editorial/featured-markets.jpg",
  cryptoBtc: "/editorial/crypto-btc.jpg",
  stocksEquities: "/editorial/stocks-equities.jpg",
  economyFed: "/editorial/economy-fed.jpg",
  investingTech: "/editorial/investing-tech.jpg",
} as const;

export function editorialImageForCategory(category: NewsDeskCategory): string {
  switch (category) {
    case "crypto":
      return EDITORIAL_IMAGES.cryptoBtc;
    case "stocks":
      return EDITORIAL_IMAGES.stocksEquities;
    case "economy":
      return EDITORIAL_IMAGES.economyFed;
    case "investing":
    case "tech":
      return EDITORIAL_IMAGES.investingTech;
    default:
      return EDITORIAL_IMAGES.featuredMarkets;
  }
}
