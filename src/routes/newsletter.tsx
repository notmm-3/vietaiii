import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useSearch } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  MailCheck,
  Search,
  XCircle,
} from "lucide-react";
import { getLiveFinancialFeed } from "@/lib/financial-feed.functions";
import {
  EDITORIAL_IMAGES,
  editorialImageForCategory,
  type MarketFeedSnapshot,
  type NewsStory,
} from "@/lib/financial-feed.types";
import {
  NEWSLETTER_CATEGORY_META,
  normalizeNewsletterImageUrl,
  parseNewsletterSections,
  type NewsletterCategory,
  type NewsletterItem,
} from "@/lib/newsletter-assets";
import {
  getPublishedNewslettersPublic,
  unsubscribeNewsletterPublic,
} from "@/lib/newsletter.functions";
import {
  NewsletterSignupCard,
  PublicationFooter,
  PublicationHeader,
} from "@/components/publication-chrome";
import { DailyMarketOverviewPanel } from "@/components/editorial-market-panel";
import { StoryCard } from "@/components/editorial-desk-view";

export const Route = createFileRoute("/newsletter")({
  validateSearch: (
    search: Record<string, unknown>,
  ): { issue?: string; unsubscribe?: string } => ({
    ...(typeof search.issue === "string" ? { issue: search.issue } : {}),
    ...(typeof search.unsubscribe === "string"
      ? { unsubscribe: search.unsubscribe }
      : {}),
  }),
  head: () => ({
    meta: [
      { title: "VIET AI Financial News & Daily Newsletter Hub" },
      {
        name: "description",
        content:
          "Read the VIET AI Financial Media hub and daily email briefing covering cryptocurrency, stock markets, public companies, investing trends, and global macroeconomics.",
      },
      { property: "og:title", content: "VIET AI Financial News & Daily Newsletter Hub" },
      {
        property: "og:description",
        content:
          "Daily institutional briefings on crypto, global equities, investing insights, and macroeconomics.",
      },
      { property: "og:type", content: "website" },
    ],
  }),
  component: NewsletterPublicationPage,
});

function DeskSectionHeader({
  eyebrow,
  title,
  to,
  linkLabel,
}: {
  eyebrow: string;
  title: string;
  to: string;
  linkLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2 border-b border-slate-300 pb-3">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
          {eyebrow}
        </p>
        <h2 className="font-editorial mt-0.5 text-2xl font-bold text-[#0f172a]">
          {title}
        </h2>
      </div>
      <Link
        to={to}
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
      >
        {linkLabel}
        <ArrowRight className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}

function OnlineIssueReader({
  issue,
  onBack,
}: {
  issue: NewsletterItem;
  onBack: () => void;
}) {
  const meta = NEWSLETTER_CATEGORY_META[issue.category];
  const dateStr = new Date(issue.approvedAt ?? issue.createdAt).toLocaleDateString(
    "en-US",
    { weekday: "long", month: "long", day: "numeric", year: "numeric" },
  );
  const sections = parseNewsletterSections(issue);
  const heroImg = normalizeNewsletterImageUrl(
    issue.featuredStory?.image ||
      issue.images?.[0] ||
      EDITORIAL_IMAGES.featuredMarkets,
  );

  return (
    <article className="mx-auto max-w-4xl space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1d4ed8] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Newsletter Hub &amp; Archive
      </button>

      <div className="rounded-md border border-slate-200 bg-white p-6 sm:p-10">
        <div className="border-b border-slate-200 pb-6">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em] text-[#047857]">
            <span>{meta.kicker}</span>
            {issue.editionNumber && (
              <>
                <span>·</span>
                <span>{issue.editionNumber}</span>
              </>
            )}
            <span>·</span>
            <span className="text-slate-500">{dateStr}</span>
          </div>
          <h1 className="font-editorial mt-3 text-3xl font-bold leading-tight text-[#0f172a] sm:text-4xl">
            {issue.headline}
          </h1>
          {issue.subtitle && (
            <p className="mt-2 text-base text-slate-600">{issue.subtitle}</p>
          )}
          <p className="mt-4 text-base leading-relaxed text-slate-800">
            {issue.summary}
          </p>
        </div>

        {/* Market Overview */}
        {issue.marketOverview && issue.marketOverview.cards.length > 0 && (
          <section className="border-b border-slate-200 py-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
              Daily Market Overview
            </h2>
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {issue.marketOverview.cards.map((card) => {
                const up = card.change24h >= 0;
                return (
                  <div
                    key={card.symbol}
                    className="rounded border border-slate-200 bg-[#fafaf8] p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#0f172a]">{card.symbol}</span>
                      <span
                        className={`font-tabular font-semibold ${
                          up ? "text-[#047857]" : "text-[#b91c1c]"
                        }`}
                      >
                        {up ? "+" : ""}
                        {card.change24h.toFixed(2)}%
                      </span>
                    </div>
                    <div className="mt-1 font-tabular text-sm font-bold text-[#0f172a]">
                      {card.price}
                    </div>
                    <div className="text-[11px] text-slate-500">{card.name}</div>
                  </div>
                );
              })}
            </div>
            {issue.marketOverview.sentimentNote && (
              <p className="mt-3 rounded border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                {issue.marketOverview.sentimentNote}
              </p>
            )}
          </section>
        )}

        {/* Featured Story */}
        {issue.featuredStory ? (
          <section className="border-b border-slate-200 py-6">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#047857]">
              Featured Story · {issue.featuredStory.source}
            </p>
            <div className="mt-3 overflow-hidden rounded border border-slate-200 bg-slate-100">
              <img
                src={normalizeNewsletterImageUrl(issue.featuredStory.image || heroImg)}
                alt={issue.featuredStory.headline}
                referrerPolicy="no-referrer"
                className="h-56 w-full object-cover sm:h-72"
              />
            </div>
            <h2 className="font-editorial mt-4 text-2xl font-bold text-[#0f172a]">
              {issue.featuredStory.headline}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-slate-700">
              {issue.featuredStory.summary}
            </p>
            <a
              href={issue.featuredStory.url}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-1.5 rounded bg-[#1d4ed8] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800"
            >
              Read Full Story
              <ArrowUpRight className="h-3.5 w-3.5" />
            </a>
          </section>
        ) : (
          <div className="border-b border-slate-200 py-6">
            <img
              src={heroImg}
              alt={issue.headline}
              referrerPolicy="no-referrer"
              className="h-56 w-full rounded border border-slate-200 object-cover sm:h-72"
            />
          </div>
        )}

        {/* Crypto / Stock / Economy Story Desks */}
        {[
          { label: "Top Crypto & Digital Asset News", list: issue.cryptoNews ?? [], accent: "text-[#047857]" },
          { label: "Stock Market & Public Companies", list: issue.stockNews ?? [], accent: "text-[#1d4ed8]" },
          { label: "Global Business & Economic Policy", list: issue.economyNews ?? [], accent: "text-[#0f172a]" },
        ].map((desk) =>
          desk.list.length > 0 ? (
            <section key={desk.label} className="border-b border-slate-200 py-6">
              <h2 className={`text-xs font-bold uppercase tracking-[0.14em] ${desk.accent}`}>
                {desk.label}
              </h2>
              <div className="mt-4 divide-y divide-slate-200">
                {desk.list.map((s, idx) => (
                  <div key={idx} className="grid gap-4 py-4 first:pt-1 last:pb-1 sm:grid-cols-[1fr_132px]">
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                        {s.source}
                      </div>
                      <h3 className="font-editorial mt-1 text-lg font-bold text-[#0f172a]">
                        <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:text-[#1d4ed8]">
                          {s.title}
                        </a>
                      </h3>
                      <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{s.summary}</p>
                      <a
                        href={s.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#1d4ed8] hover:underline"
                      >
                        Read More
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </a>
                    </div>
                    {s.image && (
                      <img
                        src={normalizeNewsletterImageUrl(s.image)}
                        alt={s.title}
                        referrerPolicy="no-referrer"
                        className="h-24 w-full rounded border border-slate-200 object-cover sm:w-32"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ) : null,
        )}

        {/* Investing Insights */}
        {issue.investingInsights && (
          <section className="border-b border-slate-200 py-6">
            <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0f172a]">
              Investing &amp; Market Insights
            </h2>
            <div className="mt-3 space-y-4 rounded border border-slate-200 bg-[#fafaf8] p-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-slate-500">
                  Factual Market Context
                </p>
                <p className="mt-1 text-sm leading-relaxed text-slate-800">
                  {issue.investingInsights.factualContext}
                </p>
              </div>
              {issue.investingInsights.bullishThemes.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#047857]">
                    Constructive Themes
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-700">
                    {issue.investingInsights.bullishThemes.map((b, i) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {issue.investingInsights.riskWatch.length > 0 && (
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#b91c1c]">
                    Risks Investors Watch
                  </p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-sm text-slate-700">
                    {issue.investingInsights.riskWatch.map((r, i) => (
                      <li key={i}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Custom sections fallback */}
        {!issue.cryptoNews?.length &&
          !issue.stockNews?.length &&
          sections.map((sec, idx) => (
            <section key={idx} className="border-b border-slate-200 py-6 last:border-b-0">
              <h2 className="font-editorial text-xl font-bold text-[#0f172a]">
                {sec.heading}
              </h2>
              <div className="mt-2 space-y-3 text-sm leading-relaxed text-slate-700">
                {sec.body
                  .split(/\n{2,}/)
                  .filter(Boolean)
                  .map((p, i) => (
                    <p key={i}>{p}</p>
                  ))}
              </div>
            </section>
          ))}

        <p className="mt-6 text-xs text-slate-500">
          Informational Disclaimer: Content is published solely for market journalism and research and does not constitute financial or investment advice.
        </p>
      </div>
    </article>
  );
}

function NewsletterPublicationPage() {
  const search = useSearch({ from: "/newsletter" });
  const [feed, setFeed] = useState<MarketFeedSnapshot | null>(null);
  const [issues, setIssues] = useState<NewsletterItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedId, setSelectedId] = useState<string | undefined>(search.issue);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<NewsletterCategory | "all">("all");
  const [unsubResult, setUnsubResult] = useState<{ status: "idle" | "done" | "error"; email?: string }>({
    status: "idle",
  });

  useEffect(() => {
    setSelectedId(search.issue);
  }, [search.issue]);

  useEffect(() => {
    let active = true;
    void Promise.allSettled([
      getLiveFinancialFeed({}),
      getPublishedNewslettersPublic({}),
    ]).then(([fRes, iRes]) => {
      if (!active) return;
      if (fRes.status === "fulfilled") setFeed(fRes.value);
      if (iRes.status === "fulfilled") {
        setIssues(Array.isArray(iRes.value) ? iRes.value : []);
      }
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!search.unsubscribe || search.unsubscribe === "manage") return;
    void unsubscribeNewsletterPublic({ data: { token: search.unsubscribe } })
      .then((res) => {
        setUnsubResult({
          status: res.ok ? "done" : "error",
          email: res.email,
        });
      })
      .catch(() => setUnsubResult({ status: "error" }));
  }, [search.unsubscribe]);

  const activeIssue = useMemo(
    () => (selectedId ? issues.find((i) => i.id === selectedId) ?? null : null),
    [issues, selectedId],
  );

  const filteredIssues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return issues.filter((item) => {
      if (categoryFilter !== "all" && item.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        item.headline.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q)
      );
    });
  }, [issues, query, categoryFilter]);

  const leadStory: NewsStory | null =
    feed?.featuredStory ??
    feed?.stockStories[0] ??
    feed?.cryptoStories[0] ??
    null;

  const secondaryStories: NewsStory[] = (feed?.allStories ?? [])
    .filter((s) => s.id !== leadStory?.id)
    .slice(0, 3);

  const wireStories: NewsStory[] = (feed?.allStories ?? [])
    .filter((s) => s.id !== leadStory?.id)
    .slice(3, 9);

  return (
    <div className="editorial-pub min-h-screen flex flex-col">
      <PublicationHeader
        quotes={feed?.quotes ?? []}
        cryptoGlobal={feed?.cryptoGlobal ?? null}
      />

      <main className="mx-auto w-full max-w-7xl flex-1 space-y-10 px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
        {unsubResult.status === "done" && (
          <div className="flex items-start gap-3 rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" />
            <div>
              <p className="font-semibold">
                {unsubResult.email
                  ? `${unsubResult.email} has been unsubscribed.`
                  : "Your email has been unsubscribed."}
              </p>
              <p className="mt-0.5 text-xs text-emerald-800">
                You will no longer receive scheduled newsletter dispatches. You can re-subscribe below anytime.
              </p>
            </div>
          </div>
        )}

        {unsubResult.status === "error" && (
          <div className="flex items-start gap-3 rounded-md border border-red-200 bg-red-50 p-4 text-sm text-red-950">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#b91c1c]" />
            <div>
              <p className="font-semibold">Subscription token not recognized</p>
              <p className="mt-0.5 text-xs text-red-800">
                Please contact <a href="mailto:support@vietai.dev" className="underline">support@vietai.dev</a> if you need assistance updating email preferences.
              </p>
            </div>
          </div>
        )}

        {activeIssue ? (
          <OnlineIssueReader
            issue={activeIssue}
            onBack={() => setSelectedId(undefined)}
          />
        ) : (
          <>
            {/* PUBLICATION TOP: Featured Story + Live Market Wire + Morning Brief */}
            <section className="grid gap-7 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-8">
                {leadStory ? (
                  <article className="overflow-hidden rounded-md border border-slate-200 bg-white">
                    <a
                      href={leadStory.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-[16/9] w-full overflow-hidden bg-slate-100"
                    >
                      <img
                        src={
                          leadStory.image ||
                          editorialImageForCategory(leadStory.category)
                        }
                        alt={leadStory.title}
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    </a>
                    <div className="p-5 sm:p-7">
                      <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-[0.13em] text-slate-500">
                        <span className="text-[#047857]">Featured Dispatch</span>
                        <span>·</span>
                        <span className="text-[#1d4ed8]">{leadStory.source}</span>
                        <span>·</span>
                        <span>
                          {new Date(leadStory.publishedAt).toLocaleDateString("en-US", {
                            month: "short",
                            day: "numeric",
                            year: "numeric",
                          })}
                        </span>
                      </div>
                      <h1 className="font-editorial mt-2.5 text-2xl font-bold leading-tight text-[#0f172a] sm:text-4xl">
                        <a
                          href={leadStory.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:text-[#1d4ed8]"
                        >
                          {leadStory.title}
                        </a>
                      </h1>
                      <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                        {leadStory.summary}
                      </p>
                      <div className="mt-5 flex flex-wrap items-center gap-4">
                        <a
                          href={leadStory.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded bg-[#0f172a] px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                        >
                          Read Full Story
                          <ArrowUpRight className="h-3.5 w-3.5" />
                        </a>
                        <a
                          href="#archive"
                          className="text-xs font-semibold text-[#1d4ed8] hover:underline"
                        >
                          Jump to Newsletter Editions ↓
                        </a>
                      </div>
                    </div>
                  </article>
                ) : (
                  <div className="rounded-md border border-slate-200 bg-white p-8">
                    <img
                      src={EDITORIAL_IMAGES.featuredMarkets}
                      alt="VIET AI Financial Markets Newsletter"
                      className="aspect-[16/9] w-full rounded object-cover"
                    />
                    <h1 className="font-editorial mt-5 text-3xl font-bold text-[#0f172a]">
                      VIET AI Financial News &amp; Daily Market Briefing
                    </h1>
                    <p className="mt-2 text-sm text-slate-600">
                      {loading
                        ? "Collecting live market indices, digital asset benchmarks, and financial headlines..."
                        : "Institutional coverage across crypto markets, public equities, investing themes, and global macroeconomics."}
                    </p>
                  </div>
                )}

                {secondaryStories.length > 0 && (
                  <div className="grid gap-4 sm:grid-cols-3">
                    {secondaryStories.map((story) => (
                      <StoryCard key={story.id} story={story} compact />
                    ))}
                  </div>
                )}
              </div>

              <aside className="space-y-6 lg:col-span-4">
                <div className="rounded-md border border-slate-200 bg-white p-5">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-3">
                    <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[#0f172a]">
                      Latest Market Wire
                    </h2>
                    <span className="text-[11px] font-medium text-[#047857]">
                      Live Feed
                    </span>
                  </div>

                  <div className="divide-y divide-slate-200">
                    {wireStories.length === 0 ? (
                      <p className="py-6 text-xs text-slate-500">
                        Gathering headlines across global business desks...
                      </p>
                    ) : (
                      wireStories.map((story) => (
                        <article key={story.id} className="py-3.5 first:pt-3 last:pb-1">
                          <div className="flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-slate-500">
                            <span className="text-[#1d4ed8]">{story.source}</span>
                            <span>·</span>
                            <span>{story.category}</span>
                          </div>
                          <h3 className="font-editorial mt-1 text-[15px] font-bold leading-snug text-[#0f172a]">
                            <a
                              href={story.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="hover:text-[#1d4ed8]"
                            >
                              {story.title}
                            </a>
                          </h3>
                        </article>
                      ))
                    )}
                  </div>
                </div>

                <div className="rounded-md border border-slate-200 bg-[#0f172a] p-5 text-white">
                  <p className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-400">
                    VIET AI Morning Brief
                  </p>
                  <h3 className="font-editorial mt-1.5 text-xl font-bold leading-snug">
                    Start every market session with clear signal over noise.
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-300">
                    Daily market snapshot, top crypto developments, equity movers, and macro analysis—delivered to your inbox.
                  </p>
                  <a
                    href="#subscribe"
                    className="mt-4 inline-flex w-full items-center justify-center gap-1.5 rounded bg-white px-4 py-2 text-xs font-bold text-[#0f172a] hover:bg-slate-100"
                  >
                    Subscribe to Daily Newsletter
                    <ArrowRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </aside>
            </section>

            {/* DAILY MARKET OVERVIEW */}
            <DailyMarketOverviewPanel
              quotes={feed?.quotes ?? []}
              cryptoGlobal={feed?.cryptoGlobal ?? null}
              fetchedAt={feed?.fetchedAt}
            />

            {/* PUBLISHED NEWSLETTER ARCHIVE */}
            <section id="archive" className="space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-300 pb-4">
                <div className="max-w-2xl">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
                    Published Editions &amp; Briefings
                  </p>
                  <h2 className="font-editorial mt-1 text-2xl font-bold text-[#0f172a] sm:text-3xl">
                    Newsletter Archive
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <MailCheck className="h-4 w-4 text-[#047857]" />
                  <span>{issues.length} published editions</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-2">
                  {(
                    [
                      { id: "all", label: "All Editions" },
                      { id: "ai_systems", label: "Market & AI" },
                      { id: "world_crypto", label: "Crypto Brief" },
                      { id: "huge_investment", label: "Capital Markets" },
                      { id: "withdrawals", label: "Macro & Treasury" },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryFilter(cat.id)}
                      className={`rounded border px-3 py-1.5 text-xs font-semibold transition-colors ${
                        categoryFilter === cat.id
                          ? "border-[#0f172a] bg-[#0f172a] text-white"
                          : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>

                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search past briefings..."
                    className="w-full rounded border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none"
                  />
                </div>
              </div>

              {loading ? (
                <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
                  Loading published archive...
                </div>
              ) : filteredIssues.length === 0 ? (
                <div className="rounded-md border border-slate-200 bg-white p-10 text-center text-sm text-slate-600">
                  No published editions match your filter yet. Subscribe below to receive upcoming morning market briefings.
                </div>
              ) : (
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {filteredIssues.map((issue) => {
                    const thumb = normalizeNewsletterImageUrl(
                      issue.featuredStory?.image ||
                        issue.images?.[0] ||
                        EDITORIAL_IMAGES.featuredMarkets,
                    );
                    const meta = NEWSLETTER_CATEGORY_META[issue.category];
                    return (
                      <article
                        key={issue.id}
                        className="flex flex-col overflow-hidden rounded-md border border-slate-200 bg-white transition-colors hover:border-slate-300"
                      >
                        <div className="aspect-[16/9] w-full overflow-hidden bg-slate-100">
                          <img
                            src={thumb}
                            alt={issue.headline}
                            className="h-full w-full object-cover"
                          />
                        </div>
                        <div className="flex flex-1 flex-col justify-between p-5">
                          <div>
                            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#047857]">
                              {meta.shortLabel} ·{" "}
                              {new Date(issue.approvedAt ?? issue.createdAt).toLocaleDateString(
                                "en-US",
                                { month: "short", day: "numeric", year: "numeric" },
                              )}
                            </div>
                            <h3 className="font-editorial mt-1.5 text-lg font-bold leading-snug text-[#0f172a]">
                              {issue.headline}
                            </h3>
                            <p className="mt-2 line-clamp-3 text-xs leading-relaxed text-slate-600">
                              {issue.summary}
                            </p>
                          </div>

                          <div className="mt-4 flex items-center justify-between pt-2">
                            <Link
                              to="/newsletter"
                              search={{ issue: issue.id }}
                              onClick={() => setSelectedId(issue.id)}
                              className="text-xs font-semibold text-[#1d4ed8] hover:underline"
                            >
                              Read Full Edition →
                            </Link>
                            <span className="text-[11px] text-slate-400">
                              {issue.readTime || "5 min read"}
                            </span>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* CRYPTO NEWS DESK */}
            {feed && feed.cryptoStories.length > 0 && (
              <section className="space-y-5">
                <DeskSectionHeader
                  eyebrow="Digital Assets & Institutional Flows"
                  title="Crypto News"
                  to="/crypto-news"
                  linkLabel="All Crypto News"
                />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {feed.cryptoStories.slice(0, 3).map((story) => (
                    <StoryCard key={story.id} story={story} />
                  ))}
                </div>
              </section>
            )}

            {/* STOCK MARKET DESK */}
            {feed && feed.stockStories.length > 0 && (
              <section className="space-y-5">
                <DeskSectionHeader
                  eyebrow="Equities, Earnings & Public Companies"
                  title="Stock Market & Technology"
                  to="/stock-market"
                  linkLabel="All Stock Market News"
                />
                <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {feed.stockStories.slice(0, 3).map((story) => (
                    <StoryCard key={story.id} story={story} />
                  ))}
                </div>
              </section>
            )}

            {/* INVESTING & MACRO SPLIT */}
            {feed &&
              (feed.investingStories.length > 0 || feed.economyStories.length > 0) && (
                <section className="grid gap-8 lg:grid-cols-2">
                  <div className="space-y-4">
                    <DeskSectionHeader
                      eyebrow="Themes, Catalysts & Risks"
                      title="Investing & Insights"
                      to="/investing"
                      linkLabel="View Investing Desk"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      {feed.investingStories.slice(0, 2).map((story) => (
                        <StoryCard key={story.id} story={story} />
                      ))}
                    </div>
                  </div>

                  <div className="space-y-4">
                    <DeskSectionHeader
                      eyebrow="Central Banks, Policy & Macro"
                      title="Business & Economy"
                      to="/business-economy"
                      linkLabel="View Economy Desk"
                    />
                    <div className="grid gap-4 sm:grid-cols-2">
                      {feed.economyStories.slice(0, 2).map((story) => (
                        <StoryCard key={story.id} story={story} />
                      ))}
                    </div>
                  </div>
                </section>
              )}
          </>
        )}

        <NewsletterSignupCard />
      </main>

      <PublicationFooter />
    </div>
  );
}
