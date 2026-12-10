import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  NEWSLETTER_CATEGORY_META,
  type NewsletterItem,
} from "@/lib/newsletter-assets";
import { loadPublishedNewsletters } from "@/lib/newsletter-client";
import { useStore } from "@/lib/store";
import {
  ChevronLeft,
  ChevronRight,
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
  const [imgIdx, setImgIdx] = useState(0);

  useEffect(() => {
    setIssueIdx(initialIndex);
    setImgIdx(0);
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
  const images = issue.images.length > 0 ? issue.images : meta.defaultImages;
  const activeImg = images[Math.min(imgIdx, images.length - 1)]!;
  const paragraphs = issue.body
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col overflow-y-auto bg-background text-foreground"
      role="dialog"
      aria-modal="true"
      aria-label={issue.headline}
    >
      {/* Top institutional masthead */}
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-border/70 bg-background/95 px-4 py-3 backdrop-blur-md md:px-10">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg gradient-primary text-primary-foreground">
            <Newspaper className="h-4 w-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-widest text-primary">
              <span>{meta.kicker}</span>
              {previewBadge && (
                <span className="rounded border border-warning/40 bg-warning/10 px-1.5 py-0.5 text-[10px] text-warning">
                  {previewBadge}
                </span>
              )}
            </div>
            <div className="truncate text-xs text-muted-foreground">
              {meta.label} · {new Date(issue.approvedAt ?? issue.createdAt).toLocaleDateString("en-US", {
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {items.length > 1 && (
            <div className="hidden items-center gap-1.5 sm:flex">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={issueIdx === 0}
                onClick={() => {
                  setIssueIdx((i) => Math.max(0, i - 1));
                  setImgIdx(0);
                }}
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
                onClick={() => {
                  setIssueIdx((i) => Math.min(items.length - 1, i + 1));
                  setImgIdx(0);
                }}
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

      {/* Main full-screen multi-image editorial layout */}
      <div className="mx-auto grid w-full max-w-6xl flex-1 gap-8 px-4 py-6 md:px-10 md:py-10 lg:grid-cols-[1.15fr_1fr] lg:items-start">
        {/* Left: Primary showcase image + multi-image strip */}
        <div className="space-y-4">
          <div className="relative overflow-hidden rounded-2xl border border-border/70 bg-muted/20">
            <img
              src={activeImg}
              alt={issue.headline}
              className="aspect-[16/10] w-full object-cover"
            />
            {images.length > 1 && (
              <div className="absolute inset-x-3 bottom-3 flex items-center justify-between">
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 rounded-full bg-background/85 backdrop-blur"
                  onClick={() =>
                    setImgIdx((i) => (i - 1 + images.length) % images.length)
                  }
                  aria-label="Previous image"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="rounded-full bg-background/85 px-2.5 py-0.5 text-[11px] font-medium tabular-nums backdrop-blur">
                  Photo {imgIdx + 1} of {images.length}
                </span>
                <Button
                  type="button"
                  size="icon"
                  variant="secondary"
                  className="h-8 w-8 rounded-full bg-background/85 backdrop-blur"
                  onClick={() => setImgIdx((i) => (i + 1) % images.length)}
                  aria-label="Next image"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            )}
          </div>

          {images.length > 1 && (
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-4">
              {images.map((src, idx) => (
                <button
                  key={`${src}-${idx}`}
                  type="button"
                  onClick={() => setImgIdx(idx)}
                  className={`overflow-hidden rounded-xl border transition ${
                    idx === imgIdx
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border/60 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`${issue.headline} visual ${idx + 1}`}
                    className="aspect-[16/10] w-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Right: Headline, key metric highlight & editorial briefing */}
        <article className="space-y-6">
          <div className="space-y-3 border-b border-border/60 pb-5">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1 font-medium text-primary">
                <Sparkles className="h-3.5 w-3.5" /> VIET AI Official Briefing
              </span>
              <span>·</span>
              <span>{issue.subtitle || meta.label}</span>
            </div>
            <h1 className="font-[Space_Grotesk] text-2xl font-bold leading-tight tracking-tight md:text-4xl">
              {issue.headline}
            </h1>
            {issue.summary && (
              <p className="text-base leading-relaxed text-muted-foreground">
                {issue.summary}
              </p>
            )}
          </div>

          {(issue.highlightLabel || issue.highlightValue) && (
            <div className="flex items-center justify-between rounded-xl border border-primary/30 bg-primary/5 px-5 py-4">
              <div className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {issue.highlightLabel || "Featured Figure"}
              </div>
              <div className="font-[Space_Grotesk] text-2xl font-bold tabular-nums text-success">
                {issue.highlightValue}
              </div>
            </div>
          )}

          <div className="space-y-4 text-sm leading-7 text-foreground/90 md:text-base">
            {paragraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-5">
            {items.length > 1 && (
              <div className="flex items-center gap-2 sm:hidden">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={issueIdx === 0}
                  onClick={() => {
                    setIssueIdx((i) => Math.max(0, i - 1));
                    setImgIdx(0);
                  }}
                >
                  Newer
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={issueIdx >= items.length - 1}
                  onClick={() => {
                    setIssueIdx((i) => Math.min(items.length - 1, i + 1));
                    setImgIdx(0);
                  }}
                >
                  Older
                </Button>
              </div>
            )}
            <Button
              type="button"
              onClick={onClose}
              className="ml-auto gradient-primary text-primary-foreground"
            >
              Continue to Dashboard
            </Button>
          </div>
        </article>
      </div>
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
