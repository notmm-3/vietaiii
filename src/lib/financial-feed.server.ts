import {
  EDITORIAL_IMAGES,
  editorialImageForCategory,
  type GlobalCryptoStats,
  type MarketFeedSnapshot,
  type MarketQuote,
  type NewsDeskCategory,
  type NewsStory,
} from "./financial-feed.types";

const CACHE_TTL_MS = 3 * 60_000;
let memoryCache: { expiresAt: number; snapshot: MarketFeedSnapshot } | null = null;

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16)))
    .replace(/&nbsp;/g, " ");
}

function stripTags(raw: string): string {
  return decodeHtmlEntities(raw)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractTag(block: string, tagName: string): string {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, "i");
  const m = block.match(re);
  return m ? m[1]!.trim() : "";
}

function extractImageFromRssItem(itemXml: string, category: NewsDeskCategory): string {
  const candidates: string[] = [];
  const mediaMatch = itemXml.match(/<media:(?:content|thumbnail)[^>]+url=["']([^"']+)["']/i);
  if (mediaMatch?.[1]) candidates.push(mediaMatch[1]);
  const enclosureMatch = itemXml.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]*type=["']image\/[^"']+["']/i)
    ?? itemXml.match(/<enclosure[^>]+type=["']image\/[^"']+["'][^>]+url=["']([^"']+)["']/i);
  if (enclosureMatch?.[1]) candidates.push(enclosureMatch[1]);
  const imgTagMatch = itemXml.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgTagMatch?.[1]) candidates.push(imgTagMatch[1]);

  for (const raw of candidates) {
    const clean = decodeHtmlEntities(raw).trim();
    if (clean.startsWith("https://") && !clean.includes("pixel") && !clean.includes("1x1")) {
      return clean;
    }
  }
  return editorialImageForCategory(category);
}

async function fetchRssFeed(
  url: string,
  sourceName: string,
  category: NewsDeskCategory,
  limit = 8,
): Promise<NewsStory[]> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; VietAiEditorial/1.0)" },
      signal: AbortSignal.timeout(5500),
    });
    if (!res.ok) return [];
    const xml = await res.text();
    const items = xml.match(/<item\b[\s\S]*?<\/item>/gi) ?? [];
    const stories: NewsStory[] = [];

    for (const item of items.slice(0, limit)) {
      const title = stripTags(extractTag(item, "title"));
      const link = decodeHtmlEntities(extractTag(item, "link")).trim();
      const rawDesc = extractTag(item, "description") || extractTag(item, "content:encoded");
      const summary = stripTags(rawDesc).slice(0, 260);
      const pubRaw = stripTags(extractTag(item, "pubDate"));
      const parsedDate = pubRaw && !Number.isNaN(Date.parse(pubRaw))
        ? new Date(pubRaw).toISOString()
        : new Date().toISOString();
      const image = extractImageFromRssItem(item, category);

      if (title && link && link.startsWith("http")) {
        stories.push({
          id: Buffer.from(link).toString("base64url").slice(0, 32),
          title,
          summary: summary || `${sourceName} market coverage on ${title}.`,
          url: link,
          source: sourceName,
          category,
          image,
          publishedAt: parsedDate,
        });
      }
    }
    return stories;
  } catch {
    return [];
  }
}

async function fetchYahooQuote(
  ticker: string,
  symbolLabel: string,
  name: string,
  assetClass: MarketQuote["assetClass"],
): Promise<MarketQuote | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`;
    const res = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0" },
      signal: AbortSignal.timeout(4500),
    });
    if (!res.ok) return null;
    const json: any = await res.json();
    const result = json?.chart?.result?.[0];
    const meta = result?.meta;
    const price = Number(meta?.regularMarketPrice);
    if (!Number.isFinite(price) || price <= 0) return null;

    const closesRaw = (result?.indicators?.quote?.[0]?.close ?? []) as (number | null)[];
    const closes = closesRaw.filter((v): v is number => Number.isFinite(v) && Number(v) > 0);
    const prevClose = Number(meta?.chartPreviousClose ?? meta?.previousClose ?? (closes.length >= 2 ? closes[closes.length - 2] : price));
    const change24h = Number.isFinite(prevClose) && prevClose > 0
      ? ((price - prevClose) / prevClose) * 100
      : 0;

    return {
      symbol: symbolLabel,
      name,
      assetClass,
      price,
      change24h,
      sparkline: closes.length >= 2 ? closes : [prevClose || price, price],
      source: "Yahoo Finance",
      updatedAt: new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

async function fetchCryptoMarketData(): Promise<{
  quotes: MarketQuote[];
  global: GlobalCryptoStats | null;
}> {
  const quotes: MarketQuote[] = [];
  let global: GlobalCryptoStats | null = null;

  try {
    const [marketsRes, globalRes] = await Promise.all([
      fetch(
        "https://api.coingecko.com/api/v3/coins/markets?vs_currency=usd&ids=bitcoin,ethereum,solana,binancecoin,ripple&sparkline=true&price_change_percentage=24h",
        { headers: { "User-Agent": "VietAiEditorial/1.0" }, signal: AbortSignal.timeout(5500) },
      ),
      fetch(
        "https://api.coingecko.com/api/v3/global",
        { headers: { "User-Agent": "VietAiEditorial/1.0" }, signal: AbortSignal.timeout(5000) },
      ),
    ]);

    if (marketsRes.ok) {
      const list: any[] = await marketsRes.json();
      for (const row of list) {
        const price = Number(row?.current_price);
        if (!Number.isFinite(price) || price <= 0) continue;
        const spark = Array.isArray(row?.sparkline_in_7d?.price)
          ? (row.sparkline_in_7d.price as number[]).slice(-14)
          : [price, price];
        quotes.push({
          symbol: String(row.symbol ?? "").toUpperCase(),
          name: String(row.name ?? ""),
          assetClass: "crypto",
          price,
          change24h: Number(row.price_change_percentage_24h ?? 0),
          sparkline: spark,
          source: "CoinGecko",
          updatedAt: new Date().toISOString(),
        });
      }
    }

    if (globalRes.ok) {
      const gJson: any = await globalRes.json();
      const gd = gJson?.data;
      if (gd?.total_market_cap?.usd) {
        global = {
          totalMarketCapUsd: Number(gd.total_market_cap.usd),
          volume24hUsd: Number(gd.total_volume?.usd ?? 0),
          btcDominancePct: Number(gd.market_cap_percentage?.btc ?? 0),
          marketCapChange24hPct: Number(gd.market_cap_change_percentage_24h_usd ?? 0),
          updatedAt: new Date().toISOString(),
        };
      }
    }
  } catch {
    // Graceful empty fallback handled cleanly by caller
  }

  return { quotes, global };
}

function dedupeStories(stories: NewsStory[]): NewsStory[] {
  const seen = new Set<string>();
  const out: NewsStory[] = [];
  for (const s of stories) {
    const key = s.title.toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 64);
    if (!key || seen.has(key) || seen.has(s.url)) continue;
    seen.add(key);
    seen.add(s.url);
    out.push(s);
  }
  return out.sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt));
}

export async function collectLiveFinancialSnapshot(forceFresh = false): Promise<MarketFeedSnapshot> {
  if (!forceFresh && memoryCache && Date.now() < memoryCache.expiresAt) {
    return memoryCache.snapshot;
  }

  const [
    cryptoData,
    sp500,
    nasdaq,
    dow,
    gold,
    nvda,
    aapl,
    msft,
    cointelegraph,
    decrypt,
    cnbcFinance,
    cnbcTech,
    cnbcInvesting,
    cnbcEconomy,
    cnbcTop,
  ] = await Promise.all([
    fetchCryptoMarketData(),
    fetchYahooQuote("^GSPC", "SPX", "S&P 500", "index"),
    fetchYahooQuote("^IXIC", "IXIC", "Nasdaq Composite", "index"),
    fetchYahooQuote("^DJI", "DJI", "Dow Jones", "index"),
    fetchYahooQuote("GC=F", "GOLD", "Gold Futures", "commodity"),
    fetchYahooQuote("NVDA", "NVDA", "NVIDIA Corp.", "equity"),
    fetchYahooQuote("AAPL", "AAPL", "Apple Inc.", "equity"),
    fetchYahooQuote("MSFT", "MSFT", "Microsoft Corp.", "equity"),
    fetchRssFeed("https://cointelegraph.com/rss", "Cointelegraph", "crypto", 8),
    fetchRssFeed("https://decrypt.co/feed", "Decrypt", "crypto", 8),
    fetchRssFeed("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=10000664", "CNBC Finance", "stocks", 8),
    fetchRssFeed("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=19854910", "CNBC Tech", "stocks", 6),
    fetchRssFeed("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=15839069", "CNBC Investing", "investing", 8),
    fetchRssFeed("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=20910258", "CNBC Economy", "economy", 8),
    fetchRssFeed("https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100003114", "CNBC World News", "economy", 6),
  ]);

  const quotes = [
    sp500,
    nasdaq,
    dow,
    ...cryptoData.quotes,
    gold,
    nvda,
    aapl,
    msft,
  ].filter((q): q is MarketQuote => q !== null);

  const cryptoStories = dedupeStories([...cointelegraph, ...decrypt]).slice(0, 12);
  const stockStories = dedupeStories([...cnbcFinance, ...cnbcTech]).slice(0, 12);
  const investingStories = dedupeStories(cnbcInvesting).slice(0, 10);
  const economyStories = dedupeStories([...cnbcEconomy, ...cnbcTop]).slice(0, 12);

  const allStories = dedupeStories([
    ...stockStories,
    ...cryptoStories,
    ...economyStories,
    ...investingStories,
  ]);

  const leadCandidate = stockStories[0] ?? cryptoStories[0] ?? economyStories[0] ?? allStories[0] ?? null;
  const featuredStory: NewsStory | null = leadCandidate
    ? {
        ...leadCandidate,
        image:
          leadCandidate.image && leadCandidate.image.startsWith("https://")
            ? leadCandidate.image
            : EDITORIAL_IMAGES.featuredMarkets,
      }
    : null;

  const snapshot: MarketFeedSnapshot = {
    fetchedAt: new Date().toISOString(),
    quotes,
    cryptoGlobal: cryptoData.global,
    cryptoStories,
    stockStories,
    investingStories,
    economyStories,
    featuredStory,
    allStories,
  };

  memoryCache = {
    expiresAt: Date.now() + CACHE_TTL_MS,
    snapshot,
  };

  return snapshot;
}
