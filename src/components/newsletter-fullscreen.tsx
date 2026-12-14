import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  NEWSLETTER_CATEGORY_META,
  getAssetCaption,
  normalizeNewsletterImageUrl,
  parseNewsletterSections,
  pickMixedRandomImages,
  type NewsletterItem,
} from "@/lib/newsletter-assets";
import { loadPublishedNewsletters } from "@/lib/newsletter-client";
import { useStore } from "@/lib/store";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Newspaper,
  Sparkles,
  X,
} from "lucide-react";

const SEEN_STORAGE_PREFIX = "vietai-seen-newsletters-";

function readSeenIds(userId: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${SEEN_STORAGE_PREFIX}${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function markSeenIds(userId: string, ids: string[]) {
  if (typeof window === "undefined") return;
  try {
    const prev = readSeenIds(userId);
    const merged = Array.from(new Set([...prev, ...ids])).slice(-200);
    window.localStorage.setItem(
      `${SEEN_STORAGE_PREFIX}${userId}`,
      JSON.stringify(merged),
    );
  } catch {
    // ignore storage errors
  }
}

function EditorialFigure({
  src,
  alt,
  caption,
  aspect = "aspect-[16/10]",
}: {
  src: string;
  alt: string;
  caption?: string;
  aspect?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <figure className="overflow-hidden rounded-2xl border border-border/70 bg-muted/20">
      <div className={`${aspect} w-full overflow-hidden bg-muted/40`}>
        {failed ? (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-center text-xs text-slate-300">
            <span>{caption || alt}</span>
          </div>
        ) : (
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>
      {caption && (
        <figcaption className="border-t border-border/50 bg-background/70 px-3.5 py-2 text-xs leading-relaxed text-muted-foreground">
          {caption}
        </figcaption>
      )}
    </figure>
  );
}

export function NewsletterFullscreenModal({
  open,
  items,
  initialIndex = 0,
  previewBadge,
  onClose,
}: {
  open: boolean;
  items: NewsletterItem[];
  initialIndex?: number;
  previewBadge?: string;
  onClose: () => void;
}) {
  const [issueIdx, setIssueIdx] = useState(initialIndex);

  useEffect(() => {
    setIssueIdx(initialIndex);
  }, [initialIndex, open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open || items.length === 0) return null;

  const issue = items[Math.min(issueIdx, items.length - 1)]!;
  const meta = NEWSLETTER_CATEGORY_META[issue.category];
  const rawPool = (
    issue.images.length > 0
      ? issue.images.map(normalizeNewsletterImageUrl)
      : pickMixedRandomImages(issue.category, 3)
  ).slice(0, 3);
  const allImages =
    rawPool.length >= 3
      ? rawPool
      : Array.from(
          new Set([...rawPool, ...pickMixedRandomImages(issue.category, 3)]),
        ).slice(0, 3);
  const heroImg = allImages[0] ?? meta.defaultImages[0]!;
  const sections = parseNewsletterSections({ ...issue, images: allImages });
  const dateLabel = new Date(
    issue.approvedAt ?? issue.createdAt,
  ).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-x-clip overflow-y-auto bg-background text-foreground"
      role="dialog"
      aria-modal="true"
      aria-label={issue.headline}
    >
      {/* Top institutional masthead */}
      <header className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-background/95 px-3 py-3 backdrop-blur-md sm:px-4 md:px-10">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg gradient-primary text-primary-foreground">
            <Newspaper className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-primary">
              <span>{meta.kicker}</span>
              {previewBadge && (
                <span className="rounded border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">
                  {previewBadge}
                </span>
              )}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {meta.label} · {dateLabel} · {issue.readTime || "6 min read"}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {items.length > 1 && (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={issueIdx === 0}
                onClick={() => setIssueIdx((i) => Math.max(0, i - 1))}
              >
                <ChevronLeft className="mr-1 h-3.5 w-3.5" />
                Newer
              </Button>
              <span className="px-1 text-xs tabular-nums text-muted-foreground">
                {issueIdx + 1} / {items.length}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={issueIdx >= items.length - 1}
                onClick={() =>
                  setIssueIdx((i) => Math.min(items.length - 1, i + 1))
                }
              >
                Older
                <ChevronRight className="ml-1 h-3.5 w-3.5" />
              </Button>
            </div>
          )}

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onClose}
            className="gap-1.5 border-border/80"
          >
            <X className="h-4 w-4" />
            <span>Close</span>
          </Button>
        </div>
      </header>

      {/* Main institutional editorial article */}
      <article className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-6 md:px-8 md:py-10">
        <section className="overflow-hidden rounded-xl border border-border/70 bg-card">
          <div className="space-y-3 p-5 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 text-xs text-primary">
              <span className="inline-flex items-center gap-1 font-semibold uppercase tracking-wider">
                <Sparkles className="h-3.5 w-3.5" />
                VIET AI Institutional Research
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Clock className="h-3.5 w-3.5" />
                {issue.readTime || "6 min read"}
              </span>
              <span className="text-muted-foreground">·</span>
              <span className="text-muted-foreground">{dateLabel}</span>
            </div>
            <h1 className="font-serif text-2xl font-bold leading-tight tracking-tight text-foreground md:text-3xl">
              {issue.headline}
            </h1>
            {issue.subtitle && (
              <p className="text-sm text-muted-foreground">{issue.subtitle}</p>
            )}
          </div>

          {/* Compact proportional cover figure */}
          <div className="border-y border-border/60 bg-muted/20 px-5 py-4 sm:px-7">
            <div className="h-44 w-full overflow-hidden rounded-lg border border-border/60 sm:h-56">
              <img
                src={heroImg}
                alt={issue.headline}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="mt-2 font-serif text-xs italic text-muted-foreground">
              Fig. 1 — {getAssetCaption(heroImg)}
            </div>
          </div>

          {/* Executive Summary & Highlight Metric Bar */}
          <div className="grid gap-4 p-5 md:grid-cols-[1fr_auto] md:items-center sm:p-7">
            <p className="text-sm leading-relaxed text-foreground/90 md:text-base">
              {issue.summary}
            </p>
            {(issue.highlightLabel || issue.highlightValue) && (
              <div className="shrink-0 rounded-lg border border-border/70 bg-background/60 px-4 py-3 text-left md:text-right">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                  {issue.highlightLabel || "Featured Desk Metric"}
                </div>
                <div className="mt-0.5 text-xl font-bold tabular-nums text-success">
                  {issue.highlightValue}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Dedicated Single-Service Website Investing & Activation Guide */}
        {issue.investingGuide && (
          <section className="space-y-4 rounded-xl border border-primary/30 bg-card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-widest text-primary">
                  {issue.investingGuide.serviceLabel} · Website Investing Guide
                </div>
                <h2 className="mt-0.5 font-serif text-xl font-bold text-foreground">
                  Recommended from {issue.investingGuide.serviceLabel}
                </h2>
              </div>
              <div className="flex flex-wrap gap-2">
                <a
                  href={issue.investingGuide.depositPath || "/deposit"}
                  className="inline-flex items-center rounded-md bg-emerald-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-700"
                >
                  1. Deposit Funds →
                </a>
                <a
                  href={issue.investingGuide.servicePath}
                  className="inline-flex items-center rounded-md bg-primary px-3.5 py-2 text-xs font-semibold text-primary-foreground hover:opacity-90"
                >
                  2. {issue.investingGuide.actionLabel} →
                </a>
              </div>
            </div>

            {issue.investingGuide.picks.length > 0 && (
              <div className="grid gap-3 sm:grid-cols-2">
                {issue.investingGuide.picks.map((pick, pIdx) => (
                  <div
                    key={pIdx}
                    className="rounded-lg border border-border/70 bg-background/60 p-3.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-serif text-base font-bold text-foreground">
                          {pick.name}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {pick.subtitle}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono text-xs font-bold text-success">
                          {pick.metricA}
                        </div>
                        <div className="font-mono text-[11px] text-foreground/80">
                          {pick.metricB}
                        </div>
                      </div>
                    </div>
                    {pick.description && (
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                        {pick.description}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-lg border border-border/60 bg-background/40 p-4">
              <div className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                How to Deposit &amp; Start
              </div>
              <ol className="space-y-1.5 text-xs leading-relaxed text-foreground/90">
                {issue.investingGuide.steps.map((step, sIdx) => (
                  <li key={sIdx}>
                    <span className="font-semibold text-primary">
                      Step {sIdx + 1}:
                    </span>{" "}
                    {step}
                  </li>
                ))}
              </ol>
            </div>
          </section>
        )}

        {/* Market Overview & Structured Financial Desks (when available) */}
        {issue.marketOverview && issue.marketOverview.cards.length > 0 && (
          <section className="space-y-3 border-t border-border/60 pt-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-serif text-lg font-bold text-foreground">
                Daily Market Overview
              </h2>
              {issue.marketOverview.globalCryptoCap && (
                <span className="text-xs text-muted-foreground tabular-nums">
                  Crypto Cap {issue.marketOverview.globalCryptoCap}
                  {issue.marketOverview.btcDominance
                    ? ` · BTC Dom ${issue.marketOverview.btcDominance}`
                    : ""}
                </span>
              )}
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {issue.marketOverview.cards.map((c) => {
                const up = c.change24h >= 0;
                return (
                  <div
                    key={c.symbol}
                    className="rounded-lg border border-border/70 bg-card p-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-foreground">{c.symbol}</span>
                      <span
                        className={`font-mono font-semibold tabular-nums ${
                          up ? "text-success" : "text-destructive"
                        }`}
                      >
                        {up ? "+" : ""}
                        {c.change24h.toFixed(2)}%
                      </span>
                    </div>
                    <div className="mt-1 font-mono text-sm font-bold tabular-nums text-foreground">
                      {c.price}
                    </div>
                    <div className="truncate text-[11px] text-muted-foreground">
                      {c.name}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {[
          { title: "Top Crypto & Digital Asset News", list: issue.cryptoNews ?? [] },
          { title: "Stock Market & Public Companies", list: issue.stockNews ?? [] },
          { title: "Global Business & Economic Policy", list: issue.economyNews ?? [] },
        ].map((desk) =>
          desk.list.length > 0 ? (
            <section key={desk.title} className="space-y-3 border-t border-border/60 pt-6">
              <h2 className="font-serif text-xl font-bold text-foreground">
                {desk.title}
              </h2>
              <div className="divide-y divide-border/50">
                {desk.list.map((st, sIdx) => (
                  <div
                    key={sIdx}
                    className="grid gap-3 py-3 first:pt-1 sm:grid-cols-[1fr_116px]"
                  >
                    <div>
                      <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                        {st.source}
                      </div>
                      <a
                        href={st.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-0.5 block font-serif text-base font-bold text-foreground hover:text-primary"
                      >
                        {st.title}
                      </a>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                        {st.summary}
                      </p>
                    </div>
                    {st.image && (
                      <img
                        src={normalizeNewsletterImageUrl(st.image)}
                        alt={st.title}
                        referrerPolicy="no-referrer"
                        className="h-20 w-full rounded-md border border-border/60 object-cover sm:w-[116px]"
                      />
                    )}
                  </div>
                ))}
              </div>
            </section>
          ) : null,
        )}

        {issue.investingInsights && (
          <section className="space-y-3 border-t border-border/60 pt-6">
            <h2 className="font-serif text-xl font-bold text-foreground">
              Investing &amp; Market Insights
            </h2>
            <div className="space-y-3 rounded-xl border border-border/70 bg-card p-4 text-xs leading-relaxed text-foreground/90">
              <p>{issue.investingInsights.factualContext}</p>
              {issue.investingInsights.bullishThemes.length > 0 && (
                <div>
                  <div className="font-semibold uppercase tracking-wider text-success">
                    Constructive Themes
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
                    {issue.investingInsights.bullishThemes.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                </div>
              )}
              {issue.investingInsights.riskWatch.length > 0 && (
                <div>
                  <div className="font-semibold uppercase tracking-wider text-destructive">
                    Risks Investors Watch
                  </div>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground">
                    {issue.investingInsights.riskWatch.map((r, idx) => (
                      <li key={idx}>{r}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </section>
        )}

        {/* Fallback Long-Form Sections when structured desks absent */}
        {!issue.cryptoNews?.length && !issue.stockNews?.length && (
          <div className="space-y-8">
            {sections.map((sec, idx) => {
              const paras = sec.body
                .split(/\n{2,}/)
                .map((p) => p.trim())
                .filter(Boolean);
              const secImg = sec.image ? normalizeNewsletterImageUrl(sec.image) : undefined;
              const secCaption = secImg ? sec.caption || getAssetCaption(secImg) : undefined;

              return (
                <section
                  key={`${sec.heading}-${idx}`}
                  className="space-y-4 border-t border-border/60 pt-7"
                >
                  <h2 className="font-serif text-xl font-bold tracking-tight text-foreground md:text-2xl">
                    {sec.heading}
                  </h2>
                  <div className="space-y-3.5 text-sm leading-7 text-foreground/90 md:text-[15.5px]">
                    {paras.map((p, pIdx) => (
                      <p key={pIdx}>{p}</p>
                    ))}
                  </div>
                  {secImg && (
                    <div className="pt-2">
                      <EditorialFigure
                        src={secImg}
                        alt={sec.heading}
                        caption={secCaption}
                        aspect="h-40 sm:h-48"
                      />
                    </div>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {/* Footer action bar */}
        <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-6 pb-4">
          <div className="text-xs text-muted-foreground">
            VIET AI Institutional Dispatch · Multi-Desk Briefing Archive
          </div>

          <div className="flex items-center gap-2">
            {items.length > 1 && (
              <div className="flex items-center gap-2 sm:hidden">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={issueIdx === 0}
                  onClick={() => setIssueIdx((i) => Math.max(0, i - 1))}
                >
                  Newer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={issueIdx >= items.length - 1}
                  onClick={() =>
                    setIssueIdx((i) => Math.min(items.length - 1, i + 1))
                  }
                >
                  Older
                </Button>
              </div>
            )}
            <Button
              type="button"
              onClick={onClose}
              className="gradient-primary text-primary-foreground"
            >
              Continue to Dashboard
            </Button>
          </div>
        </footer>
      </article>
    </div>
  );
}

/**
 * Automatically shows unseen admin-approved newsletters in full screen to signed-in members
 * (never during silent admin impersonation). Also listens to custom reopen events from Dashboard.
 */
export function MemberNewsletterWatcher() {
  const user = useStore((s) => s.currentUser());
  const impersonatorId = useStore((s) => s.impersonatorId);
  const [items, setItems] = useState<NewsletterItem[]>([]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!user || impersonatorId || user.role === "admin") return;
    let active = true;
    const sync = async () => {
      const published = await loadPublishedNewsletters();
      if (!active || published.length === 0) return;
      setItems(published);
      const seen = new Set(readSeenIds(user.id));
      const latest = published[0];
      if (latest && !seen.has(latest.id)) {
        setOpen(true);
      }
    };
    void sync();
    const timer = window.setInterval(() => {
      void sync();
    }, 30000);
    const onOpenEvent = () => {
      void loadPublishedNewsletters().then((published) => {
        if (!active || published.length === 0) return;
        setItems(published);
        setOpen(true);
      });
    };
    window.addEventListener("vietai:open-newsletter", onOpenEvent);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener("vietai:open-newsletter", onOpenEvent);
    };
  }, [user?.id, user?.role, impersonatorId]);

  if (!user || impersonatorId) return null;

  return (
    <NewsletterFullscreenModal
      open={open}
      items={items}
      onClose={() => {
        markSeenIds(
          user.id,
          items.map((i) => i.id),
        );
        setOpen(false);
      }}
    />
  );
}
