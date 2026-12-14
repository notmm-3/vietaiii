import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { getLiveFinancialFeed } from "@/lib/financial-feed.functions";
import {
  editorialImageForCategory,
  type MarketFeedSnapshot,
  type NewsDeskCategory,
  type NewsStory,
} from "@/lib/financial-feed.types";
import {
  NewsletterSignupCard,
  PublicationFooter,
  PublicationHeader,
} from "./publication-chrome";
import { DailyMarketOverviewPanel } from "./editorial-market-panel";

export function StoryCard({
  story,
  compact = false,
}: {
  story: NewsStory;
  compact?: boolean;
}) {
  const [imgSrc, setImgSrc] = useState(
    story.image || editorialImageForCategory(story.category),
  );
  const dateStr = story.publishedAt
    ? new Date(story.publishedAt).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      })
    : "Today";

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white transition-colors hover:border-slate-300">
      {!compact && (
        <a
          href={story.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block aspect-[16/10] w-full overflow-hidden bg-slate-100"
        >
          <img
            src={imgSrc}
            alt={story.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            onError={() => setImgSrc(editorialImageForCategory(story.category))}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </a>
      )}
      <div className="flex flex-1 flex-col justify-between p-4 sm:p-5">
        <div>
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.11em] text-slate-500">
            <span className="text-[#1d4ed8]">{story.source}</span>
            <span>·</span>
            <span>{dateStr}</span>
          </div>
          <h3 className="font-editorial mt-1.5 text-lg font-bold leading-snug text-[#0f172a] group-hover:text-[#1d4ed8]">
            <a href={story.url} target="_blank" rel="noopener noreferrer">
              {story.title}
            </a>
          </h3>
          <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
            {story.summary}
          </p>
        </div>

        <div className="mt-4 pt-2">
          <a
            href={story.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
          >
            Read Full Coverage
            <ArrowUpRight className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function EditorialDeskPage({
  eyebrow,
  title,
  description,
  deskKey,
  showInvestingPerspectives = false,
  marketAssetFilter,
}: {
  eyebrow: string;
  title: string;
  description: string;
  deskKey: "crypto" | "stocks" | "investing" | "economy";
  showInvestingPerspectives?: boolean;
  marketAssetFilter?: "crypto" | "equities" | "all";
}) {
  const [feed, setFeed] = useState<MarketFeedSnapshot | null>(null);
  const [loading, setLoading] = useState(true);

  const loadFeed = async () => {
    setLoading(true);
    try {
      const res = await getLiveFinancialFeed({});
      setFeed(res);
    } catch {
      // Keep previous data on transient network failure
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadFeed();
  }, []);

  const stories: NewsStory[] = !feed
    ? []
    : deskKey === "crypto"
      ? feed.cryptoStories
      : deskKey === "stocks"
        ? feed.stockStories
        : deskKey === "investing"
          ? feed.investingStories
          : feed.economyStories;

  const filteredQuotes = !feed
    ? []
    : marketAssetFilter === "crypto"
      ? feed.quotes.filter((q) => q.assetClass === "crypto")
      : marketAssetFilter === "equities"
        ? feed.quotes.filter(
            (q) => q.assetClass === "index" || q.assetClass === "equity",
          )
        : feed.quotes;

  const lead = stories[0] ?? null;
  const rest = stories.slice(1);
  const fallbackDesk: NewsDeskCategory = deskKey;

  return (
    <div className="editorial-pub min-h-screen flex flex-col">
      <PublicationHeader
        quotes={feed?.quotes ?? []}
        cryptoGlobal={feed?.cryptoGlobal ?? null}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {/* Desk Header */}
        <section className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-300 pb-5">
          <div className="max-w-3xl">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
              {eyebrow}
            </p>
            <h1 className="font-editorial mt-1.5 text-3xl font-bold text-[#0f172a] sm:text-4xl">
              {title}
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
              {description}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadFeed()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh Desk
          </button>
        </section>

        {/* Filtered Live Market Strip */}
        {filteredQuotes.length > 0 && (
          <DailyMarketOverviewPanel
            quotes={filteredQuotes}
            cryptoGlobal={
              marketAssetFilter === "equities" ? null : feed?.cryptoGlobal ?? null
            }
            fetchedAt={feed?.fetchedAt}
          />
        )}

        {/* Lead Story */}
        {lead ? (
          <section className="grid gap-6 rounded-md border border-slate-200 bg-white p-5 sm:p-6 lg:grid-cols-12 lg:items-center">
            <a
              href={lead.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block aspect-[16/10] overflow-hidden rounded bg-slate-100 lg:col-span-6"
            >
              <img
                src={lead.image || editorialImageForCategory(fallbackDesk)}
                alt={lead.title}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </a>
            <div className="space-y-3 lg:col-span-6">
              <div className="text-[11px] font-bold uppercase tracking-[0.13em] text-[#1d4ed8]">
                {lead.source} · Lead Desk Dispatch
              </div>
              <h2 className="font-editorial text-2xl font-bold leading-tight text-[#0f172a] sm:text-3xl">
                <a href={lead.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#1d4ed8]">
                  {lead.title}
                </a>
              </h2>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                {lead.summary}
              </p>
              <a
                href={lead.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Read Full Story
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            </div>
          </section>
        ) : (
          <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            {loading
              ? "Loading verified stories from live news wires..."
              : "No live stories available right now. Click Refresh Desk to retry."}
          </div>
        )}

        {/* Investing Bull vs Risk Analysis Framework */}
        {showInvestingPerspectives && (
          <section className="grid gap-4 md:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-slate-500">
                Factual Baseline
              </p>
              <h3 className="font-editorial mt-1 text-lg font-bold text-[#0f172a]">
                Reporting vs. Commentary
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                VIET AI separates verified market figures and corporate filings from forward-looking thematic perspectives. No forecast implies guaranteed asset returns.
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#047857]">
                Constructive Themes
              </p>
              <h3 className="font-editorial mt-1 text-lg font-bold text-[#0f172a]">
                Structural Capital Trends
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Enterprise AI compute expansion, regulated spot digital-asset custody adoption, and cash-flow resilient balance sheets continue drawing institutional interest.
              </p>
            </div>
            <div className="rounded-md border border-slate-200 bg-white p-5">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#b91c1c]">
                Risk Watch
              </p>
              <h3 className="font-editorial mt-1 text-lg font-bold text-[#0f172a]">
                Key Downside Catalysts
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">
                Sticky core inflation, Treasury yield repricing, geopolitical trade friction, and crowded leverage remain critical risks requiring portfolio diversification.
              </p>
            </div>
          </section>
        )}

        {/* Story Grid */}
        {rest.length > 0 && (
          <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {rest.map((story) => (
              <StoryCard key={story.id} story={story} />
            ))}
          </section>
        )}

        {/* Signup Section */}
        <NewsletterSignupCard />
      </main>

      <PublicationFooter />
    </div>
  );
}
