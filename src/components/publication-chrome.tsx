import { useState, type FormEvent } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X, CheckCircle2, ArrowRight, Mail } from "lucide-react";
import type { GlobalCryptoStats, MarketQuote } from "@/lib/financial-feed.types";
import { subscribeNewsletterPublic } from "@/lib/newsletter.functions";
import { saveLocalSubscriberFallback } from "@/lib/newsletter-client";
import { useStore } from "@/lib/store";

const NAV_LINKS = [
  { label: "Newsletter Home", to: "/newsletter" },
  { label: "Crypto News", to: "/crypto-news" },
  { label: "Stock Market", to: "/stock-market" },
  { label: "Investing", to: "/investing" },
  { label: "Business & Economy", to: "/business-economy" },
] as const;

function formatCompactPrice(q: MarketQuote): string {
  if (q.assetClass === "index") {
    return q.price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(q.price);
}

function formatCap(usd: number): string {
  if (!Number.isFinite(usd) || usd <= 0) return "";
  if (usd >= 1e12) return `$${(usd / 1e12).toFixed(2)}T`;
  if (usd >= 1e9) return `$${(usd / 1e9).toFixed(1)}B`;
  return `$${usd.toLocaleString("en-US")}`;
}

export function PublicationHeader({
  quotes = [],
  cryptoGlobal = null,
}: {
  quotes?: MarketQuote[];
  cryptoGlobal?: GlobalCryptoStats | null;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const signedIn = useStore((s) => !!s.currentUserId);
  const todayStr = new Date().toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link
            to="/newsletter"
            className="flex items-baseline gap-2.5 text-slate-900 no-underline"
          >
            <span className="font-editorial text-xl font-bold tracking-tight text-[#0f172a] sm:text-2xl">
              VIET AI
            </span>
            <span className="hidden text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-500 sm:inline">
              Financial Newsletter
            </span>
          </Link>

          <nav
            aria-label="Editorial desks"
            className="hidden items-center gap-5 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`whitespace-nowrap text-[13.5px] font-medium transition-colors ${
                    active
                      ? "text-[#1d4ed8] underline decoration-2 underline-offset-8"
                      : "text-slate-600 hover:text-[#0f172a]"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5">
          <span className="hidden text-xs text-slate-500 xl:inline">
            {todayStr}
          </span>
          <Link
            to="/"
            className="hidden whitespace-nowrap rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 sm:inline-flex"
          >
            Main Platform
          </Link>
          <Link
            to={signedIn ? "/dashboard" : "/auth"}
            className="hidden whitespace-nowrap rounded border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 md:inline-flex"
          >
            {signedIn ? "Dashboard" : "Login"}
          </Link>
          <a
            href="#subscribe"
            className="inline-flex whitespace-nowrap rounded bg-[#0f172a] px-3.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            Subscribe
          </a>
          <button
            type="button"
            aria-label={mobileOpen ? "Close navigation" : "Open navigation"}
            onClick={() => setMobileOpen((v) => !v)}
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-slate-200 text-slate-700 hover:bg-slate-100 lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* Live Market Ticker Bar */}
      {quotes.length > 0 && (
        <div className="border-t border-slate-200/80 bg-[#fafaf8] px-4 py-2 sm:px-6 lg:px-8">
          <div className="mx-auto flex max-w-7xl items-center gap-5 overflow-x-auto text-xs">
            {cryptoGlobal && (
              <div className="flex shrink-0 items-center gap-1.5 border-r border-slate-200 pr-4 font-tabular">
                <span className="font-semibold text-slate-600">CRYPTO CAP</span>
                <span className="font-semibold text-slate-900">
                  {formatCap(cryptoGlobal.totalMarketCapUsd)}
                </span>
                <span
                  className={
                    cryptoGlobal.marketCapChange24hPct >= 0
                      ? "font-semibold text-[#047857]"
                      : "font-semibold text-[#b91c1c]"
                  }
                >
                  {cryptoGlobal.marketCapChange24hPct >= 0 ? "+" : ""}
                  {cryptoGlobal.marketCapChange24hPct.toFixed(2)}%
                </span>
              </div>
            )}
            {quotes.slice(0, 8).map((q) => {
              const up = q.change24h >= 0;
              return (
                <div
                  key={q.symbol}
                  className="flex shrink-0 items-center gap-1.5 font-tabular"
                >
                  <span className="font-semibold text-slate-700">
                    {q.symbol.replace("^", "").replace("=F", "")}
                  </span>
                  <span className="text-slate-900">{formatCompactPrice(q)}</span>
                  <span
                    className={`font-semibold ${
                      up ? "text-[#047857]" : "text-[#b91c1c]"
                    }`}
                  >
                    {up ? "+" : ""}
                    {q.change24h.toFixed(2)}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-4 lg:hidden">
          <nav className="flex flex-col space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="rounded px-2 py-2 text-sm font-medium text-slate-800 hover:bg-slate-100"
              >
                {item.label}
              </Link>
            ))}
            <div className="mt-2 flex flex-wrap gap-2 border-t border-slate-200 pt-3">
              <Link
                to="/"
                onClick={() => setMobileOpen(false)}
                className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Main Platform
              </Link>
              <Link
                to="/contact"
                onClick={() => setMobileOpen(false)}
                className="rounded border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Contact
              </Link>
              <Link
                to={signedIn ? "/dashboard" : "/auth"}
                onClick={() => setMobileOpen(false)}
                className="rounded bg-[#1d4ed8] px-3 py-1.5 text-xs font-semibold text-white"
              >
                {signedIn ? "Open Dashboard" : "Sign In"}
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}

const PREF_OPTIONS = [
  { id: "crypto", label: "Crypto News" },
  { id: "stocks", label: "Stock Market" },
  { id: "investing", label: "Investing & Insights" },
  { id: "economy", label: "Business & Economy" },
] as const;

export function NewsletterSignupCard({
  compact = false,
  title = "The Morning Financial & Crypto Briefing",
  subtitle = "Verified market movements, equity earnings, digital assets, and central-bank policy delivered cleanly to your inbox.",
}: {
  compact?: boolean;
  title?: string;
  subtitle?: string;
}) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [categories, setCategories] = useState<
    ("crypto" | "stocks" | "investing" | "economy")[]
  >(["crypto", "stocks", "investing", "economy"]);
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [doneEmail, setDoneEmail] = useState<string | null>(null);

  const toggleCat = (id: "crypto" | "stocks" | "investing" | "economy") => {
    setCategories((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((c) => c !== id) : prev;
      }
      return [...prev, id];
    });
  };

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!email.trim()) {
      setErrorMsg("Enter your email address.");
      return;
    }
    if (!consent) {
      setErrorMsg("Please confirm consent to receive briefing emails.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await subscribeNewsletterPublic({
        data: {
          email: email.trim(),
          name: name.trim() || undefined,
          categories,
          consentAccepted: consent,
        },
      });
      if (res?.subscriber) {
        saveLocalSubscriberFallback(res.subscriber);
      }
      setDoneEmail(email.trim());
      setEmail("");
      setName("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not complete subscription.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      id="subscribe"
      className={`rounded-md border border-slate-200 bg-white ${
        compact ? "p-5 sm:p-6" : "p-6 sm:p-8"
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded border border-slate-200 bg-slate-50 text-[#0f172a]">
          <Mail className="h-4 w-4" />
        </div>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#047857]">
            Daily Editorial Dispatch
          </p>
          <h2 className="font-editorial mt-1 text-xl font-bold text-[#0f172a] sm:text-2xl">
            {title}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
            {subtitle}
          </p>
        </div>
      </div>

      {doneEmail ? (
        <div className="mt-5 flex items-start gap-3 rounded border border-emerald-200 bg-emerald-50/70 p-4 text-sm text-emerald-950">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" />
          <div>
            <p className="font-semibold">
              Subscription confirmed for {doneEmail}
            </p>
            <p className="mt-1 text-xs text-emerald-800">
              A confirmation message has been sent. You can also explore recent issues in the{" "}
              <Link to="/newsletter" className="font-semibold underline">
                Newsletter Archive
              </Link>
              .
            </p>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Email Address *
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="w-full rounded border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">
                Name (Optional)
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Alex Morgan"
                className="w-full rounded border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#1d4ed8] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <p className="mb-2 text-xs font-semibold text-slate-700">
              Topic Preferences
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PREF_OPTIONS.map((opt) => {
                const checked = categories.includes(opt.id);
                return (
                  <label
                    key={opt.id}
                    className={`flex cursor-pointer items-center gap-2 rounded border px-3 py-2 text-xs font-medium transition-colors ${
                      checked
                        ? "border-[#0f172a] bg-slate-50 text-[#0f172a]"
                        : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleCat(opt.id)}
                      className="h-3.5 w-3.5 accent-[#0f172a]"
                    />
                    <span>{opt.label}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <label className="flex cursor-pointer items-start gap-2.5 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="mt-0.5 h-3.5 w-3.5 accent-[#0f172a]"
            />
            <span>
              I agree to receive VIET AI newsletter editions via email and accept the{" "}
              <Link to="/privacy" className="font-semibold text-[#1d4ed8] underline">
                Privacy Policy
              </Link>
              . One-click unsubscribe is included in every email.
            </span>
          </label>

          {errorMsg && (
            <p className="text-xs font-medium text-[#b91c1c]">{errorMsg}</p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60"
            >
              {submitting ? "Subscribing..." : "Subscribe Free"}
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              to="/newsletter"
              className="text-xs font-semibold text-[#1d4ed8] hover:underline"
            >
              Read past editions →
            </Link>
          </div>
        </form>
      )}
    </section>
  );
}

export function PublicationFooter() {
  const year = new Date().getFullYear();
  return (
    <footer className="border-t border-slate-200 bg-[#0f172a] text-slate-300">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/newsletter" className="font-editorial text-2xl font-bold text-white">
              VIET AI
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-400">
              Independent financial journalism and daily market briefings covering digital assets, public equities, technology, and global macroeconomics.
            </p>
            <p className="mt-3 text-xs text-slate-400">
              Editorial &amp; Support:{" "}
              <a
                href="mailto:support@vietai.dev"
                className="font-medium text-white underline"
              >
                support@vietai.dev
              </a>
            </p>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Editorial Desks
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/crypto-news" className="hover:text-white">
                  Crypto News
                </Link>
              </li>
              <li>
                <Link to="/stock-market" className="hover:text-white">
                  Stock Market
                </Link>
              </li>
              <li>
                <Link to="/investing" className="hover:text-white">
                  Investing &amp; Insights
                </Link>
              </li>
              <li>
                <Link to="/business-economy" className="hover:text-white">
                  Business &amp; Economy
                </Link>
              </li>
              <li>
                <Link to="/newsletter" className="hover:text-white">
                  Newsletter Archive
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Publication
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/about" className="hover:text-white">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="hover:text-white">
                  Contact &amp; Press
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="hover:text-white">
                  Privacy Policy
                </Link>
              </li>
              <li>
                <Link to="/terms" className="hover:text-white">
                  Terms &amp; Conditions
                </Link>
              </li>
              <li>
                <Link to="/newsletter" className="hover:text-white">
                  Manage Subscription
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-400">
              Trading &amp; Member Portal
            </h3>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link to="/" className="hover:text-white">
                  Main Trading Platform
                </Link>
              </li>
              <li>
                <Link to="/auth" className="hover:text-white">
                  Sign In / Create Account
                </Link>
              </li>
              <li>
                <Link to="/learn" className="hover:text-white">
                  Learning Center
                </Link>
              </li>
              <li>
                <Link to="/faq" className="hover:text-white">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-white">
                  Help Center
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-slate-800 pt-6 text-xs leading-relaxed text-slate-400">
          <p>
            Disclaimer: Content published by VIET AI is for informational and educational purposes only and should not be construed as personalized financial, investment, legal, or tax advice. Cryptocurrency and equity markets carry substantial risk.
          </p>
          <p className="mt-2 text-slate-500">
            © {year} VIET AI Financial Media &amp; Trading Platform. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
