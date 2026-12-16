import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  useStore,
  type MarketServiceCategory,
  type MarketServiceItem,
} from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ServiceAccessDialog,
  ServiceRestrictedBanner,
} from "@/components/service-access-dialog";
import { Logo } from "@/components/logo";
import { toast } from "sonner";
import {
  ArrowDownRight,
  ArrowUpRight,
  BarChart2,
  CandlestickChart,
  ChevronRight,
  Copy,
  Flame,
  Heart,
  Layers,
  MessageSquarePlus,
  Search,
  Sparkles,
  TrendingUp,
  Trophy,
  Wallet,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/mirror-market")({
  head: () => ({
    meta: [
      { title: "Mirror Market — VIET AI" },
      {
        name: "description",
        content:
          "Spot tokens, perpetuals, live order flow, and interactive technical charts inside VIET AI Mirror Market.",
      },
      { property: "og:title", content: "Mirror Market — VIET AI" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MirrorMarketPage,
});

type LeftTab = "tokens" | "perps" | "leaderboard" | "feed";
type ChartTimeframe = "1m" | "5m" | "15m" | "1h";
type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y";
type ChartMode = "price" | "mcap";
type ActivityTab = "holders" | "swaps" | "thesis";

type Candle = {
  idx: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

function safeNum(v: unknown, fallback = 0): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
}

function safeTime(iso: unknown): string {
  if (typeof iso !== "string" || !iso) return "Just now";
  const d = new Date(iso);
  return Number.isFinite(d.getTime()) ? d.toLocaleTimeString() : "Just now";
}

function formatCompactUsd(v: unknown): string {
  const n = safeNum(v, 0);
  const abs = Math.abs(n);
  if (abs >= 1e12) return `$${(n / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `$${(n / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `$${(n / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `$${(n / 1e3).toFixed(1)}K`;
  return `$${n.toFixed(2)}`;
}

function formatSpotPrice(v: unknown): string {
  const p = safeNum(v, 0);
  if (p >= 1000) return `$${p.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  if (p >= 1) return `$${p.toFixed(2)}`;
  if (p >= 0.01) return `$${p.toFixed(4)}`;
  return `$${p.toFixed(7)}`;
}

function buildCandles(
  market: MarketServiceItem,
  tf: ChartTimeframe,
  range: ChartRange,
): Candle[] {
  const count = 42;
  let seed = 17;
  const key = `${market.id ?? "mkt"}-${tf}-${range}`;
  for (let i = 0; i < key.length; i++) {
    seed = (seed * 31 + key.charCodeAt(i)) % 100003;
  }
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };

  const volScale =
    tf === "1m" ? 0.008 : tf === "5m" ? 0.014 : tf === "15m" ? 0.022 : 0.032;
  const rangeMult =
    range === "1D" ? 1 : range === "1W" ? 1.5 : range === "1M" ? 2.1 : range === "3M" ? 2.8 : 3.4;

  const anchor = Math.max(1e-8, safeNum(market.price, 1));
  const pct24h = safeNum(market.pct24h, 0);
  const netBias = pct24h >= 0 ? 0.46 : 0.54;
  const denom = Math.max(0.15, 1 + (pct24h / 100) * 0.45);
  const raw: Omit<Candle, "idx" | "label">[] = [];
  let cursor = anchor / denom;

  for (let i = 0; i < count; i++) {
    const open = cursor;
    const move = (rand() - netBias) * volScale * rangeMult;
    const close =
      i === count - 1 ? anchor : Math.max(anchor * 0.35, open * (1 + move));
    const wickUp = rand() * volScale * rangeMult * 0.55;
    const wickDn = rand() * volScale * rangeMult * 0.55;
    const high = Math.max(open, close) * (1 + wickUp);
    const low = Math.min(open, close) * (1 - wickDn);
    const volume = Math.round((0.35 + rand() * 1.4) * (Math.max(1000, safeNum(market.vol24h, 100_000)) / count));
    raw.push({ open, high, low, close, volume });
    cursor = close;
  }

  return raw.map((c, i) => ({
    ...c,
    idx: i,
    label: `${String((i * 2) % 24).padStart(2, "0")}:${tf === "1m" ? String((i * 5) % 60).padStart(2, "0") : "00"}`,
  }));
}

function MirrorMarketPage() {
  const navigate = useNavigate();
  const user = useStore((s) => s.currentUser());
  const uid = user?.id ?? "";
  const wallet = useStore((s) => (uid ? s.wallets[uid] : undefined)) ?? {
    balance: 0,
    totalProfit: 0,
    totalDeposit: 0,
    totalWithdrawal: 0,
    bonus: 0,
  };
  const rawMarketServices = useStore((s) => s.marketServices);
  const rawPositions = useStore((s) => s.marketPositions);
  const rawMarketSwaps = useStore((s) => s.marketSwaps);
  const rawMarketTheses = useStore((s) => s.marketTheses);
  const marketServices = useMemo(
    () => (Array.isArray(rawMarketServices) ? rawMarketServices.filter((m) => !!m && typeof m === "object") : []),
    [rawMarketServices],
  );
  const allPositions = useMemo(
    () => (Array.isArray(rawPositions) ? rawPositions.filter((p) => !!p && typeof p === "object") : []),
    [rawPositions],
  );
  const marketSwaps = useMemo(
    () => (Array.isArray(rawMarketSwaps) ? rawMarketSwaps.filter((sw) => !!sw && typeof sw === "object") : []),
    [rawMarketSwaps],
  );
  const marketTheses = useMemo(
    () => (Array.isArray(rawMarketTheses) ? rawMarketTheses.filter((th) => !!th && typeof th === "object") : []),
    [rawMarketTheses],
  );
  const tradeAnotherMarket = useStore((s) => s.tradeAnotherMarket);
  const closeAnotherMarketPosition = useStore((s) => s.closeAnotherMarketPosition);
  const postAnotherMarketThesis = useStore((s) => s.postAnotherMarketThesis);
  const likeAnotherMarketThesis = useStore((s) => s.likeAnotherMarketThesis);
  const canAccessService = useStore((s) => s.canAccessService);

  const access = uid ? canAccessService("anotherMarket", uid) : { allowed: true, reason: "" };
  const [restrictedOpen, setRestrictedOpen] = useState(false);

  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const activeMarkets = useMemo(
    () => marketServices.filter((m) => m.active !== false),
    [marketServices],
  );

  const [selectedId, setSelectedId] = useState<string>(
    () => activeMarkets[0]?.id ?? "",
  );
  const selected = useMemo(
    () => activeMarkets.find((m) => m.id === selectedId) ?? activeMarkets[0] ?? null,
    [activeMarkets, selectedId],
  );

  const [searchQuery, setSearchQuery] = useState("");
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const [leftTab, setLeftTab] = useState<LeftTab>("tokens");
  const [categoryFilter, setCategoryFilter] = useState<"All" | MarketServiceCategory>("All");
  const [splitLayout, setSplitLayout] = useState<"bottom" | "right">("bottom");

  const [timeframe, setTimeframe] = useState<ChartTimeframe>("15m");
  const [chartRange, setChartRange] = useState<ChartRange>("1D");
  const [chartMode, setChartMode] = useState<ChartMode>("price");
  const [showIndicators, setShowIndicators] = useState(true);
  const [hoverCandleIdx, setHoverCandleIdx] = useState<number | null>(null);

  const [activityTab, setActivityTab] = useState<ActivityTab>("thesis");
  const [thesisOnly, setThesisOnly] = useState(false);
  const [followingOnly, setFollowingOnly] = useState(false);
  const [thesisInput, setThesisInput] = useState("");
  const [thesisStance, setThesisStance] = useState<"bullish" | "bearish">("bullish");

  const [orderSide, setOrderSide] = useState<"buy" | "sell">("buy");
  const [orderAmount, setOrderAmount] = useState("100");
  const [orderLeverage, setOrderLeverage] = useState(5);
  const [posKindFilter, setPosKindFilter] = useState<"all" | "token" | "perp">("all");
  const [posStatusFilter, setPosStatusFilter] = useState<"open" | "closed">("open");

  const myPositions = useMemo(
    () => allPositions.filter((p) => p.userId === uid),
    [allPositions, uid],
  );
  const myOpenPositions = useMemo(
    () => myPositions.filter((p) => p.active),
    [myPositions],
  );
  const portfolioValue = useMemo(
    () => myOpenPositions.reduce((sum, p) => sum + p.currentValue, 0),
    [myOpenPositions],
  );
  const portfolioPnl = useMemo(
    () => myOpenPositions.reduce((sum, p) => sum + (p.currentValue - p.amountUsd), 0),
    [myOpenPositions],
  );

  const visibleMarkets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return activeMarkets.filter((m) => {
      if (leftTab === "tokens" && m.kind !== "token") return false;
      if (leftTab === "perps" && m.kind !== "perp") return false;
      if (categoryFilter !== "All" && m.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        String(m.symbol ?? "").toLowerCase().includes(q) ||
        String(m.name ?? "").toLowerCase().includes(q) ||
        String(m.pair ?? "").toLowerCase().includes(q) ||
        String(m.contractAddress ?? "").toLowerCase().includes(q)
      );
    });
  }, [activeMarkets, leftTab, categoryFilter, searchQuery]);

  const leaderboardMarkets = useMemo(
    () => [...activeMarkets].sort((a, b) => safeNum(b.pct24h) - safeNum(a.pct24h)),
    [activeMarkets],
  );

  const candles = useMemo(
    () => (selected ? buildCandles(selected, timeframe, chartRange) : []),
    [selected, timeframe, chartRange],
  );

  const filteredPositions = useMemo(
    () =>
      myPositions.filter((p) => {
        if (posStatusFilter === "open" && !p.active) return false;
        if (posStatusFilter === "closed" && p.active) return false;
        if (posKindFilter !== "all" && p.kind !== posKindFilter) return false;
        return true;
      }),
    [myPositions, posKindFilter, posStatusFilter],
  );

  const visibleTheses = useMemo(() => {
    return marketTheses.filter((t) => {
      if (thesisOnly && selected && t.marketId !== selected.id) return false;
      if (followingOnly && t.userId !== uid) return false;
      return true;
    });
  }, [marketTheses, thesisOnly, followingOnly, selected, uid]);

  const visibleSwaps = useMemo(() => {
    if (!selected) return marketSwaps;
    const forPair = marketSwaps.filter((s) => s.marketId === selected.id);
    return forPair.length > 0 ? forPair : marketSwaps;
  }, [marketSwaps, selected]);

  const handleOrder = () => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    if (!selected) {
      toast.error("Select a market first");
      return;
    }
    const amt = Number(orderAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid USD amount");
      return;
    }
    const res = tradeAnotherMarket(
      selected.id,
      orderSide,
      amt,
      selected.kind === "perp" ? orderLeverage : 1,
    );
    if (!res.ok) {
      toast.error(res.error || "Order failed");
      return;
    }
    toast.success(
      `${orderSide === "buy" ? "Bought" : "Sold"} ${selected.symbol} (${fmtUsd(amt)})`,
    );
  };

  const handleClosePosition = (posId: string) => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    const res = closeAnotherMarketPosition(posId);
    if (!res.ok) {
      toast.error(res.error || "Could not close position");
      return;
    }
    toast.success(
      `Position closed · ${fmtUsd(res.returned)} credited (${res.pnl >= 0 ? "+" : ""}${fmtUsd(res.pnl)})`,
    );
  };

  const handlePostThesis = () => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    if (!selected) return;
    const res = postAnotherMarketThesis(selected.id, thesisStance, thesisInput);
    if (!res.ok) {
      toast.error(res.error || "Could not post thesis");
      return;
    }
    setThesisInput("");
    toast.success(`Thesis posted for ${selected.symbol}`);
  };

  const activeCandle =
    hoverCandleIdx !== null ? candles[hoverCandleIdx] : candles[candles.length - 1];

  const chartStats = useMemo(() => {
    if (!candles.length || !selected) return null;
    const factor =
      chartMode === "mcap"
        ? safeNum(selected.mcap, 1_000_000) / Math.max(1e-9, safeNum(selected.price, 1))
        : 1;
    const highs = candles.map((c) => c.high * factor);
    const lows = candles.map((c) => c.low * factor);
    const maxP = Math.max(...highs);
    const minP = Math.min(...lows);
    const span = Math.max(1e-9, maxP - minP);
    const maxVol = Math.max(...candles.map((c) => c.volume), 1);

    const ema9: number[] = [];
    const ema21: number[] = [];
    candles.forEach((c, i) => {
      const val = c.close * factor;
      ema9.push(i === 0 ? val : ema9[i - 1]! * 0.8 + val * 0.2);
      ema21.push(i === 0 ? val : ema21[i - 1]! * 0.909 + val * 0.091);
    });

    return { factor, maxP, minP, span, maxVol, ema9, ema21 };
  }, [candles, selected, chartMode]);

  const buyRatio = selected
    ? Math.round(
        (safeNum(selected.buys24h, 0) /
          Math.max(1, safeNum(selected.buys24h, 0) + safeNum(selected.sells24h, 0))) *
          100,
      )
    : 50;

  if (!user) {
    return (
      <div className="flex min-h-[320px] items-center justify-center text-sm text-muted-foreground">
        Loading Mirror Market…
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="Mirror Market"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}

      {/* Dark Trading Terminal Shell */}
      <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-[#0B0E14] text-slate-100 shadow-2xl">
        {/* Top Terminal Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 bg-[#0F131C] px-4 py-3">
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <Logo compact />
              <span className="rounded-md border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[11px] font-semibold tracking-wide text-emerald-400">
                Mirror Market
              </span>
            </div>

            <div className="relative min-w-[200px] flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && visibleMarkets[0]) {
                    setSelectedId(visibleMarkets[0].id);
                  }
                }}
                placeholder="Search tokens, perps, or contracts..."
                className="h-9 border-slate-800 bg-[#0B0E14] pl-8 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500/40"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                /
              </kbd>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 text-xs">
            <div className="flex items-center gap-4 tabular-nums">
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Cash</div>
                <div className="font-semibold text-slate-100">{fmtUsd(wallet.balance)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Portfolio</div>
                <div className="font-semibold text-slate-100">{fmtUsd(portfolioValue)}</div>
              </div>
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">Open P&amp;L</div>
                <div
                  className={`font-semibold ${
                    portfolioPnl >= 0 ? "text-emerald-400" : "text-rose-400"
                  }`}
                >
                  {portfolioPnl >= 0 ? "+" : ""}
                  {fmtUsd(portfolioPnl)}
                </div>
              </div>
            </div>

            <Button
              size="sm"
              className="h-8 shrink-0 whitespace-nowrap bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
              onClick={() => void navigate({ to: "/deposit" })}
            >
              <Wallet className="mr-1.5 h-3.5 w-3.5" />
              Deposit more
            </Button>
          </div>
        </div>

        {/* Main 3-Column Terminal Workspace */}
        <div
          className={`grid gap-0 divide-y divide-slate-800/80 lg:divide-x lg:divide-y-0 ${
            splitLayout === "right"
              ? "lg:grid-cols-[290px_minmax(0,1fr)_360px]"
              : "lg:grid-cols-[270px_minmax(0,1fr)_320px]"
          }`}
        >
          {/* LEFT PANEL — Markets Watchlist */}
          <aside className="flex flex-col bg-[#0D1118]">
            <div className="grid grid-cols-4 gap-1 border-b border-slate-800/80 p-2 text-[11px] font-medium">
              {(
                [
                  { id: "tokens", label: "Tokens", icon: CandlestickChart },
                  { id: "perps", label: "Perps", icon: Layers },
                  { id: "leaderboard", label: "Top", icon: Trophy },
                  { id: "feed", label: "Feed", icon: Flame },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setLeftTab(t.id)}
                  className={`flex items-center justify-center gap-1 rounded-md py-1.5 whitespace-nowrap transition ${
                    leftTab === t.id
                      ? "bg-slate-800 text-white shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                  }`}
                >
                  <t.icon className="h-3 w-3" />
                  <span>{t.label}</span>
                </button>
              ))}
            </div>

            {(leftTab === "tokens" || leftTab === "perps") && (
              <div className="flex flex-wrap gap-1 border-b border-slate-800/80 px-2.5 py-2">
                {(["All", "Trending", "Memes", "Majors", "AI", "Perps"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap transition ${
                        categoryFilter === cat
                          ? "bg-emerald-500/20 text-emerald-400"
                          : "text-slate-400 hover:bg-slate-800/60 hover:text-slate-200"
                      }`}
                    >
                      {cat}
                    </button>
                  ),
                )}
              </div>
            )}

            <div className="flex-1 overflow-y-auto max-h-[680px] divide-y divide-slate-800/50">
              {leftTab === "feed" ? (
                marketSwaps.slice(0, 14).map((sw) => (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setSelectedId(sw.marketId)}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition hover:bg-slate-800/40"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={`font-semibold ${
                            sw.side === "buy" ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {sw.side === "buy" ? "BUY" : "SELL"}
                        </span>
                        <span className="font-semibold text-slate-100">{sw.symbol}</span>
                      </div>
                      <div className="truncate text-[11px] text-slate-400">
                        @{sw.handle || "trader"} · {safeTime(sw.createdAt)}
                      </div>
                    </div>
                    <div className="text-right tabular-nums">
                      <div className="font-medium text-slate-100">{fmtUsd(safeNum(sw.amountUsd), 0)}</div>
                      <div className="text-[11px] text-slate-400">
                        {formatSpotPrice(sw.price)}
                      </div>
                    </div>
                  </button>
                ))
              ) : (leftTab === "leaderboard" ? leaderboardMarkets : visibleMarkets).length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No markets match your current filter.
                </div>
              ) : (
                (leftTab === "leaderboard" ? leaderboardMarkets : visibleMarkets).map(
                  (m, idx) => {
                    const isSel = selected?.id === m.id;
                    const pct24 = safeNum(m.pct24h);
                    const up = pct24 >= 0;
                    const sym = String(m.symbol ?? "MKT");
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => setSelectedId(m.id)}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition ${
                          isSel
                            ? "bg-emerald-500/10 border-l-2 border-l-emerald-400"
                            : "hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-700/80 bg-slate-800/80 text-[11px] font-bold text-slate-100">
                            {leftTab === "leaderboard"
                              ? `#${idx + 1}`
                              : sym.slice(0, 3)}
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-slate-100">
                                {sym}
                              </span>
                              <span className="text-[10px] font-medium text-slate-400">
                                {m.chain || "ETH"}
                              </span>
                            </div>
                            <div className="truncate text-[11px] text-slate-400">
                              MCap {formatCompactUsd(m.mcap)}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <div className="text-xs font-semibold text-slate-100">
                            {formatSpotPrice(m.price)}
                          </div>
                          <div
                            className={`text-[11px] font-medium ${
                              up ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {up ? "+" : ""}
                            {pct24.toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  },
                )
              )}
            </div>

            <div className="flex items-center justify-between border-t border-slate-800/80 px-3 py-2 text-[11px] text-slate-400">
              <span>{activeMarkets.length} markets live</span>
              <div className="flex items-center gap-1 rounded-md border border-slate-800 bg-[#0B0E14] p-0.5">
                <button
                  type="button"
                  onClick={() => setSplitLayout("bottom")}
                  className={`rounded px-2 py-0.5 transition ${
                    splitLayout === "bottom" ? "bg-slate-800 text-white" : "text-slate-400"
                  }`}
                >
                  Split bottom
                </button>
                <button
                  type="button"
                  onClick={() => setSplitLayout("right")}
                  className={`rounded px-2 py-0.5 transition ${
                    splitLayout === "right" ? "bg-slate-800 text-white" : "text-slate-400"
                  }`}
                >
                  Split right
                </button>
              </div>
            </div>
          </aside>

          {/* CENTER PANEL — Interactive Chart & Community Stream */}
          <section className="flex min-w-0 flex-col bg-[#0B0E14]">
            {selected ? (
              <>
                {/* Pair Header & Stats */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 font-bold text-emerald-400">
                      {String(selected.symbol ?? "MKT").slice(0, 3)}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="font-[Space_Grotesk] text-lg font-bold tracking-tight text-white">
                          {selected.pair}
                        </h1>
                        <span className="text-xs text-slate-400">
                          {selected.name} · {selected.chain}
                        </span>
                        {selected.kind === "perp" && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                            Up to {selected.maxLeverage ?? 25}x
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-3 text-xs tabular-nums">
                        <span className="text-base font-bold text-white">
                          {formatSpotPrice(selected.price)}
                        </span>
                        <span
                          className={`inline-flex items-center font-semibold ${
                            safeNum(selected.pct24h) >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {safeNum(selected.pct24h) >= 0 ? (
                            <ArrowUpRight className="mr-0.5 h-3.5 w-3.5" />
                          ) : (
                            <ArrowDownRight className="mr-0.5 h-3.5 w-3.5" />
                          )}
                          {safeNum(selected.pct24h) >= 0 ? "+" : ""}
                          {safeNum(selected.pct24h).toFixed(2)}% (24h)
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-4 gap-4 text-xs tabular-nums">
                    <div>
                      <div className="text-[10px] text-slate-400">MCap</div>
                      <div className="font-semibold text-slate-100">
                        {formatCompactUsd(selected.mcap)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Liquidity</div>
                      <div className="font-semibold text-slate-100">
                        {formatCompactUsd(selected.liquidity)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">24h Vol</div>
                      <div className="font-semibold text-slate-100">
                        {formatCompactUsd(selected.vol24h)}
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400">Holders</div>
                      <div className="font-semibold text-slate-100">
                        {safeNum(selected.holders).toLocaleString()}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Chart Toolbar */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0D1118] px-4 py-2 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {(["1m", "5m", "15m", "1h"] as ChartTimeframe[]).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`rounded px-2 py-1 font-medium transition ${
                          timeframe === tf
                            ? "bg-slate-800 text-white"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {tf}
                      </button>
                    ))}
                    <span className="mx-1 h-4 w-px bg-slate-800" />
                    <button
                      type="button"
                      onClick={() => setShowIndicators((v) => !v)}
                      className={`inline-flex items-center gap-1 rounded px-2.5 py-1 font-medium transition ${
                        showIndicators
                          ? "bg-sky-500/20 text-sky-300"
                          : "text-slate-400 hover:text-slate-200"
                      }`}
                    >
                      <TrendingUp className="h-3.5 w-3.5" />
                      Indicators
                    </button>
                    <div className="ml-1 flex rounded border border-slate-800 bg-[#0B0E14] p-0.5">
                      {(["price", "mcap"] as ChartMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => setChartMode(mode)}
                          className={`rounded px-2 py-0.5 capitalize transition ${
                            chartMode === mode
                              ? "bg-slate-800 text-white"
                              : "text-slate-400"
                          }`}
                        >
                          {mode === "mcap" ? "MCap" : "Price"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-1">
                    {(["1D", "1W", "1M", "3M", "1Y"] as ChartRange[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setChartRange(r)}
                        className={`rounded px-2 py-1 font-medium transition ${
                          chartRange === r
                            ? "bg-emerald-500/20 text-emerald-400"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                </div>

                {/* OHLC Hover Strip */}
                {activeCandle && chartStats && (
                  <div className="flex flex-wrap items-center gap-4 border-b border-slate-800/60 bg-[#0B0E14] px-4 py-1.5 text-[11px] tabular-nums text-slate-400">
                    <span className="font-semibold text-slate-200">
                      {selected.pair} · {timeframe}
                    </span>
                    <span>
                      O{" "}
                      <strong className="text-slate-200">
                        {chartMode === "mcap"
                          ? formatCompactUsd(activeCandle.open * chartStats.factor)
                          : formatSpotPrice(activeCandle.open)}
                      </strong>
                    </span>
                    <span>
                      H{" "}
                      <strong className="text-emerald-400">
                        {chartMode === "mcap"
                          ? formatCompactUsd(activeCandle.high * chartStats.factor)
                          : formatSpotPrice(activeCandle.high)}
                      </strong>
                    </span>
                    <span>
                      L{" "}
                      <strong className="text-rose-400">
                        {chartMode === "mcap"
                          ? formatCompactUsd(activeCandle.low * chartStats.factor)
                          : formatSpotPrice(activeCandle.low)}
                      </strong>
                    </span>
                    <span>
                      C{" "}
                      <strong
                        className={
                          activeCandle.close >= activeCandle.open
                            ? "text-emerald-400"
                            : "text-rose-400"
                        }
                      >
                        {chartMode === "mcap"
                          ? formatCompactUsd(activeCandle.close * chartStats.factor)
                          : formatSpotPrice(activeCandle.close)}
                      </strong>
                    </span>
                    <span>
                      Vol{" "}
                      <strong className="text-slate-200">
                        {formatCompactUsd(activeCandle.volume)}
                      </strong>
                    </span>
                  </div>
                )}

                {/* Interactive SVG Candlestick & Volume Chart */}
                <div className="relative h-[300px] w-full bg-[#090C12] px-2 pt-2">
                  {chartStats && (
                    <svg
                      viewBox="0 0 800 280"
                      className="h-full w-full select-none"
                      onMouseLeave={() => setHoverCandleIdx(null)}
                    >
                      {/* Grid lines */}
                      {[0.2, 0.4, 0.6, 0.8].map((t) => {
                        const y = 16 + t * 200;
                        const labelVal = chartStats.maxP - t * chartStats.span;
                        return (
                          <g key={t}>
                            <line
                              x1="8"
                              y1={y}
                              x2="725"
                              y2={y}
                              stroke="#1e293b"
                              strokeDasharray="3 4"
                              strokeWidth="1"
                            />
                            <text
                              x="732"
                              y={y + 3}
                              fill="#64748b"
                              fontSize="10"
                              fontFamily="monospace"
                            >
                              {chartMode === "mcap"
                                ? formatCompactUsd(labelVal)
                                : formatSpotPrice(labelVal)}
                            </text>
                          </g>
                        );
                      })}

                      {/* EMA Indicator Overlays */}
                      {showIndicators && (
                        <>
                          <polyline
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="1.5"
                            strokeOpacity="0.85"
                            points={chartStats.ema9
                              .map((v, i) => {
                                const x = 20 + i * (695 / candles.length);
                                const y =
                                  16 +
                                  ((chartStats.maxP - v) / chartStats.span) * 200;
                                return `${x.toFixed(1)},${y.toFixed(1)}`;
                              })
                              .join(" ")}
                          />
                          <polyline
                            fill="none"
                            stroke="#a855f7"
                            strokeWidth="1.5"
                            strokeOpacity="0.75"
                            points={chartStats.ema21
                              .map((v, i) => {
                                const x = 20 + i * (695 / candles.length);
                                const y =
                                  16 +
                                  ((chartStats.maxP - v) / chartStats.span) * 200;
                                return `${x.toFixed(1)},${y.toFixed(1)}`;
                              })
                              .join(" ")}
                          />
                        </>
                      )}

                      {/* Candlesticks + Volume Histogram */}
                      {candles.map((c, i) => {
                        const slotW = 695 / candles.length;
                        const x = 14 + i * slotW + slotW / 2;
                        const o = c.open * chartStats.factor;
                        const h = c.high * chartStats.factor;
                        const l = c.low * chartStats.factor;
                        const cl = c.close * chartStats.factor;
                        const yHigh =
                          16 + ((chartStats.maxP - h) / chartStats.span) * 200;
                        const yLow =
                          16 + ((chartStats.maxP - l) / chartStats.span) * 200;
                        const yOpen =
                          16 + ((chartStats.maxP - o) / chartStats.span) * 200;
                        const yClose =
                          16 + ((chartStats.maxP - cl) / chartStats.span) * 200;
                        const isGreen = cl >= o;
                        const color = isGreen ? "#10b981" : "#f43f5e";
                        const bodyTop = Math.min(yOpen, yClose);
                        const bodyH = Math.max(2, Math.abs(yClose - yOpen));
                        const volH = Math.max(
                          3,
                          (c.volume / chartStats.maxVol) * 42,
                        );
                        const isHovered = hoverCandleIdx === i;

                        return (
                          <g
                            key={c.idx}
                            onMouseEnter={() => setHoverCandleIdx(i)}
                            className="cursor-crosshair"
                          >
                            {isHovered && (
                              <line
                                x1={x}
                                y1="10"
                                x2={x}
                                y2="270"
                                stroke="#475569"
                                strokeDasharray="2 3"
                              />
                            )}
                            <rect
                              x={x - slotW * 0.35}
                              y={270 - volH}
                              width={Math.max(3, slotW * 0.7)}
                              height={volH}
                              fill={color}
                              fillOpacity={isHovered ? 0.45 : 0.22}
                              rx="1"
                            />
                            <line
                              x1={x}
                              y1={yHigh}
                              x2={x}
                              y2={yLow}
                              stroke={color}
                              strokeWidth="1.4"
                            />
                            <rect
                              x={x - Math.max(3, slotW * 0.32)}
                              y={bodyTop}
                              width={Math.max(6, slotW * 0.64)}
                              height={bodyH}
                              fill={color}
                              rx="1"
                            />
                          </g>
                        );
                      })}

                      {/* Current live price horizontal dashed line & pill */}
                      {(() => {
                        const livePrice = safeNum(selected.price, 1);
                        const liveVal = livePrice * chartStats.factor;
                        const rawY = 16 + ((chartStats.maxP - liveVal) / chartStats.span) * 200;
                        const yLive = Number.isFinite(rawY) ? Math.max(14, Math.min(218, rawY)) : 116;
                        const badgeText =
                          chartMode === "mcap"
                            ? formatCompactUsd(liveVal)
                            : formatSpotPrice(livePrice);
                        return (
                          <g>
                            <line
                              x1="8"
                              y1={yLive}
                              x2="725"
                              y2={yLive}
                              stroke="#10b981"
                              strokeDasharray="4 3"
                              strokeWidth="1.2"
                            />
                            <rect
                              x="727"
                              y={yLive - 10}
                              width="70"
                              height="20"
                              rx="4"
                              fill="#10b981"
                            />
                            <text
                              x="762"
                              y={yLive + 3}
                              textAnchor="middle"
                              fill="#020617"
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="monospace"
                            >
                              {badgeText.slice(0, 10)}
                            </text>
                          </g>
                        );
                      })()}
                    </svg>
                  )}
                </div>

                {/* Bottom Interactive Holders / Swaps / Thesis Panel */}
                <div className="border-t border-slate-800/80 bg-[#0D1118]">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 py-2">
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: "holders", label: "Holders" },
                          { id: "swaps", label: "Swaps" },
                          { id: "thesis", label: "Thesis" },
                        ] as const
                      ).map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActivityTab(tab.id)}
                          className={`rounded-md px-3 py-1 text-xs font-semibold transition ${
                            activityTab === tab.id
                              ? "bg-slate-800 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    {activityTab === "thesis" && (
                      <div className="flex items-center gap-3 text-[11px] text-slate-400">
                        <label className="flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={thesisOnly}
                            onChange={(e) => setThesisOnly(e.target.checked)}
                            className="accent-emerald-500"
                          />
                          {selected.symbol} only
                        </label>
                        <label className="flex cursor-pointer items-center gap-1.5">
                          <input
                            type="checkbox"
                            checked={followingOnly}
                            onChange={(e) => setFollowingOnly(e.target.checked)}
                            className="accent-emerald-500"
                          />
                          My notes only
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="max-h-[290px] overflow-y-auto p-4">
                    {activityTab === "thesis" && (
                      <div className="space-y-3">
                        <div className="flex flex-wrap gap-2">
                          <div className="flex rounded-lg border border-slate-800 bg-[#0B0E14] p-0.5 text-xs">
                            <button
                              type="button"
                              onClick={() => setThesisStance("bullish")}
                              className={`rounded-md px-2.5 py-1 font-medium transition ${
                                thesisStance === "bullish"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "text-slate-400"
                              }`}
                            >
                              Bullish
                            </button>
                            <button
                              type="button"
                              onClick={() => setThesisStance("bearish")}
                              className={`rounded-md px-2.5 py-1 font-medium transition ${
                                thesisStance === "bearish"
                                  ? "bg-rose-500/20 text-rose-400"
                                  : "text-slate-400"
                              }`}
                            >
                              Bearish
                            </button>
                          </div>
                          <Input
                            value={thesisInput}
                            onChange={(e) => setThesisInput(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handlePostThesis();
                            }}
                            placeholder={`Share your ${selected.symbol} trade thesis...`}
                            className="h-9 flex-1 border-slate-800 bg-[#0B0E14] text-xs text-slate-100 placeholder:text-slate-500"
                          />
                          <Button
                            size="sm"
                            className="h-9 shrink-0 whitespace-nowrap bg-emerald-500 text-xs font-semibold text-slate-950 hover:bg-emerald-400"
                            onClick={handlePostThesis}
                          >
                            <MessageSquarePlus className="mr-1.5 h-3.5 w-3.5" />
                            Post
                          </Button>
                        </div>

                        <div className="space-y-2">
                          {visibleTheses.map((th) => (
                            <div
                              key={th.id}
                              className="rounded-lg border border-slate-800/80 bg-[#0B0E14] p-3 text-xs"
                            >
                              <div className="flex items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <span className="font-semibold text-slate-100">
                                    @{th.handle}
                                  </span>
                                  <span className="text-slate-400">{th.symbol}</span>
                                  <span
                                    className={`font-semibold uppercase ${
                                      th.stance === "bullish"
                                        ? "text-emerald-400"
                                        : "text-rose-400"
                                    }`}
                                  >
                                    {th.stance}
                                  </span>
                                </div>
                                <span className="text-[11px] text-slate-500">
                                  {safeTime(th.createdAt)}
                                </span>
                              </div>
                              <p className="mt-1.5 leading-relaxed text-slate-300">
                                {th.body}
                              </p>
                              <div className="mt-2 flex items-center gap-3">
                                <button
                                  type="button"
                                  onClick={() => likeAnotherMarketThesis(th.id)}
                                  className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-rose-400"
                                >
                                  <Heart className="h-3 w-3" /> {safeNum(th.likes)}
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {activityTab === "swaps" && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-slate-800 text-[11px] text-slate-400">
                              <th className="py-1.5 text-left">Trader</th>
                              <th className="py-1.5 text-left">Pair</th>
                              <th className="py-1.5 text-left">Side</th>
                              <th className="py-1.5 text-right">Amount</th>
                              <th className="py-1.5 text-right">Price</th>
                              <th className="py-1.5 text-right">Time</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-800/60 tabular-nums">
                            {visibleSwaps.slice(0, 15).map((sw) => (
                              <tr key={sw.id}>
                                <td className="py-2 text-slate-200">@{sw.handle || "trader"}</td>
                                <td className="py-2 font-medium text-slate-100">{sw.symbol}</td>
                                <td
                                  className={`py-2 font-semibold uppercase ${
                                    sw.side === "buy" ? "text-emerald-400" : "text-rose-400"
                                  }`}
                                >
                                  {sw.side}
                                </td>
                                <td className="py-2 text-right text-slate-100">
                                  {fmtUsd(safeNum(sw.amountUsd))}
                                </td>
                                <td className="py-2 text-right text-slate-300">
                                  {formatSpotPrice(sw.price)}
                                </td>
                                <td className="py-2 text-right text-slate-400">
                                  {safeTime(sw.createdAt)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}

                    {activityTab === "holders" && (
                      <div className="space-y-2 text-xs">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                          <span>Top Liquidity &amp; Vault Holders ({safeNum(selected.holders).toLocaleString()})</span>
                          <span>Contract: {selected.contractAddress}</span>
                        </div>
                        {[
                          { label: "VIET AI Liquidity Vault", share: "18.4%", value: safeNum(selected.liquidity) * 0.55 },
                          { label: "Institutional Market Maker Pool", share: "11.2%", value: safeNum(selected.liquidity) * 0.31 },
                          { label: "Quant Treasury Escrow", share: "6.8%", value: safeNum(selected.liquidity) * 0.14 },
                          { label: "Active Member Allocations", share: "4.1%", value: Math.max(25000, portfolioValue) },
                        ].map((row) => (
                          <div
                            key={row.label}
                            className="flex items-center justify-between rounded-lg border border-slate-800/70 bg-[#0B0E14] px-3 py-2 tabular-nums"
                          >
                            <span className="font-medium text-slate-200">{row.label}</span>
                            <div className="flex items-center gap-4">
                              <span className="text-slate-400">{row.share}</span>
                              <span className="font-semibold text-emerald-400">
                                {formatCompactUsd(row.value)}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            ) : (
              <div className="p-12 text-center text-sm text-slate-400">
                No active markets available yet. Add a market in Admin → Mirror Market.
              </div>
            )}
          </section>

          {/* RIGHT PANEL — Order Ticket, Your Positions, About */}
          <aside className="flex flex-col divide-y divide-slate-800/80 bg-[#0D1118]">
            {/* Trade Ticket */}
            <div className="space-y-3 p-4">
              <div className="grid grid-cols-2 gap-1 rounded-lg border border-slate-800 bg-[#0B0E14] p-1 text-xs font-semibold">
                <button
                  type="button"
                  onClick={() => setOrderSide("buy")}
                  className={`rounded-md py-2 transition ${
                    orderSide === "buy"
                      ? "bg-emerald-500 text-slate-950 shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Buy {selected?.symbol ?? ""}
                </button>
                <button
                  type="button"
                  onClick={() => setOrderSide("sell")}
                  className={`rounded-md py-2 transition ${
                    orderSide === "sell"
                      ? "bg-rose-500 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  Sell {selected?.symbol ?? ""}
                </button>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span>Amount (USD)</span>
                  <span className="tabular-nums">Avail: {fmtUsd(wallet.balance)}</span>
                </div>
                <Input
                  type="number"
                  min={1}
                  step="any"
                  value={orderAmount}
                  onChange={(e) => setOrderAmount(e.target.value)}
                  className="h-10 border-slate-800 bg-[#0B0E14] font-mono text-sm text-white"
                />
                <div className="grid grid-cols-5 gap-1.5">
                  {[
                    { label: "$10", v: 10 },
                    { label: "$100", v: 100 },
                    { label: "$500", v: 500 },
                    { label: "$1k", v: 1000 },
                    { label: "Max", v: Math.max(0, Math.floor(wallet.balance)) },
                  ].map((q) => (
                    <button
                      key={q.label}
                      type="button"
                      onClick={() => setOrderAmount(String(q.v))}
                      className="rounded border border-slate-800 bg-[#0B0E14] py-1 text-[11px] font-medium text-slate-300 transition hover:border-slate-700 hover:text-white"
                    >
                      {q.label}
                    </button>
                  ))}
                </div>
              </div>

              {selected?.kind === "perp" && (
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] text-slate-400">
                    <span>Leverage</span>
                    <span className="font-semibold text-indigo-300">{orderLeverage}x</span>
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {[2, 5, 10, 20, selected.maxLeverage ?? 25]
                      .filter((v, i, arr) => arr.indexOf(v) === i)
                      .map((lev) => (
                        <button
                          key={lev}
                          type="button"
                          onClick={() => setOrderLeverage(lev)}
                          className={`rounded border py-1 text-[11px] font-semibold transition ${
                            orderLeverage === lev
                              ? "border-indigo-500/60 bg-indigo-500/20 text-indigo-300"
                              : "border-slate-800 bg-[#0B0E14] text-slate-400"
                          }`}
                        >
                          {lev}x
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {selected && (
                <div className="space-y-1 rounded-lg border border-slate-800/80 bg-[#0B0E14] p-2.5 text-[11px] tabular-nums">
                  <div className="flex justify-between text-slate-400">
                    <span>Estimated size</span>
                    <span className="font-medium text-slate-200">
                      {(
                        ((Number(orderAmount) || 0) *
                          (selected.kind === "perp" ? orderLeverage : 1)) /
                        Math.max(1e-9, safeNum(selected.price, 1))
                      ).toFixed(4)}{" "}
                      {selected.symbol}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>Est. daily yield</span>
                    <span className="font-medium text-emerald-400">
                      ~{safeNum(selected.dailyYieldPct, 1.5).toFixed(2)}% / day
                    </span>
                  </div>
                </div>
              )}

              <Button
                className={`h-10 w-full whitespace-nowrap font-semibold ${
                  orderSide === "buy"
                    ? "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                    : "bg-rose-500 text-white hover:bg-rose-400"
                }`}
                onClick={handleOrder}
              >
                {orderSide === "buy" ? "Buy" : "Sell"} {selected?.symbol ?? "Asset"}
              </Button>
            </div>

            {/* Your Positions */}
            <div className="space-y-2.5 p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-white">Your positions</span>
                <div className="flex items-center gap-1 rounded border border-slate-800 bg-[#0B0E14] p-0.5 text-[10px]">
                  {(["open", "closed"] as const).map((st) => (
                    <button
                      key={st}
                      type="button"
                      onClick={() => setPosStatusFilter(st)}
                      className={`rounded px-2 py-0.5 capitalize ${
                        posStatusFilter === st
                          ? "bg-slate-800 text-white"
                          : "text-slate-400"
                      }`}
                    >
                      {st}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-1 text-[11px]">
                {(["all", "token", "perp"] as const).map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setPosKindFilter(k)}
                    className={`rounded px-2 py-0.5 capitalize ${
                      posKindFilter === k
                        ? "bg-slate-800 text-white"
                        : "text-slate-400 hover:text-slate-200"
                    }`}
                  >
                    {k === "all" ? "All" : k === "token" ? "Tokens" : "Perps"}
                  </button>
                ))}
              </div>

              <div className="max-h-[210px] space-y-2 overflow-y-auto">
                {filteredPositions.length === 0 ? (
                  <div className="rounded-lg border border-slate-800/70 bg-[#0B0E14] p-4 text-center text-[11px] text-slate-500">
                    No {posStatusFilter} positions yet. Place a trade above to open one.
                  </div>
                ) : (
                  filteredPositions.map((pos) => {
                    const pnl = pos.currentValue - pos.amountUsd;
                    return (
                      <div
                        key={pos.id}
                        className="rounded-lg border border-slate-800/80 bg-[#0B0E14] p-2.5 text-xs tabular-nums"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span
                              className={`text-[10px] font-bold uppercase ${
                                pos.side === "buy" ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {pos.side}
                            </span>
                            <span className="font-semibold text-white">{pos.symbol}</span>
                            {pos.leverage > 1 && (
                              <span className="text-[10px] text-indigo-300">
                                {pos.leverage}x
                              </span>
                            )}
                            {pos.paused && (
                              <span className="rounded bg-amber-500/20 px-1 text-[10px] text-amber-300">
                                Paused
                              </span>
                            )}
                          </div>
                          {pos.active && (
                            <button
                              type="button"
                              onClick={() => handleClosePosition(pos.id)}
                              className="rounded border border-slate-700 px-2 py-0.5 text-[10px] font-medium text-slate-200 hover:bg-slate-800"
                            >
                              Close
                            </button>
                          )}
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                          <span>Entry {formatSpotPrice(pos.entryPrice)}</span>
                          <span className="text-slate-200">{fmtUsd(pos.currentValue)}</span>
                          <span
                            className={
                              pnl >= 0 ? "text-emerald-400" : "text-rose-400"
                            }
                          >
                            {pnl >= 0 ? "+" : ""}
                            {fmtUsd(pnl)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* About Active Asset */}
            {selected && (
              <div className="space-y-3 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-white">About {selected.symbol}</span>
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(selected.contractAddress);
                      toast.success("Contract copied");
                    }}
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-400 hover:text-slate-200"
                  >
                    {selected.contractAddress} <Copy className="h-3 w-3" />
                  </button>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-400">
                  {selected.description}
                </p>

                <div className="grid grid-cols-4 gap-1.5 text-center tabular-nums">
                  {[
                    { label: "5m", val: safeNum(selected.pct5m) },
                    { label: "1h", val: safeNum(selected.pct1h) },
                    { label: "6h", val: safeNum(selected.pct6h) },
                    { label: "24h", val: safeNum(selected.pct24h) },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-md border border-slate-800/80 bg-[#0B0E14] py-1.5"
                    >
                      <div className="text-[10px] text-slate-500">{stat.label}</div>
                      <div
                        className={`font-semibold ${
                          stat.val >= 0 ? "text-emerald-400" : "text-rose-400"
                        }`}
                      >
                        {stat.val >= 0 ? "+" : ""}
                        {stat.val.toFixed(2)}%
                      </div>
                    </div>
                  ))}
                </div>

                <div className="space-y-1.5 tabular-nums">
                  <div className="flex justify-between text-[11px]">
                    <span className="text-emerald-400">
                      Buys {safeNum(selected.buys24h).toLocaleString()} ({buyRatio}%)
                    </span>
                    <span className="text-rose-400">
                      Sells {safeNum(selected.sells24h).toLocaleString()} ({100 - buyRatio}%)
                    </span>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="bg-emerald-500 transition-all"
                      style={{ width: `${buyRatio}%` }}
                    />
                    <div
                      className="bg-rose-500 transition-all"
                      style={{ width: `${100 - buyRatio}%` }}
                    />
                  </div>
                  <div className="flex justify-between pt-1 text-[11px] text-slate-400">
                    <span>24h Vol: {formatCompactUsd(selected.vol24h)}</span>
                    <span>Traders: {safeNum(selected.traders24h).toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}
          </aside>
        </div>

        {/* Quiet Bottom Ticker & Legal Strip */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800/80 bg-[#0F131C] px-4 py-2 text-[11px] text-slate-400">
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            {activeMarkets.slice(0, 5).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <span className="font-semibold text-slate-200">{m.symbol}</span>
                <span>{formatSpotPrice(m.price)}</span>
                <span className={safeNum(m.pct24h) >= 0 ? "text-emerald-400" : "text-rose-400"}>
                  {safeNum(m.pct24h) >= 0 ? "+" : ""}
                  {safeNum(m.pct24h).toFixed(1)}%
                </span>
              </button>
            ))}
          </div>
          <div className="flex items-center gap-3">
            <Link to="/privacy" className="hover:text-slate-200">
              Privacy
            </Link>
            <span>·</span>
            <Link to="/terms" className="hover:text-slate-200">
              Terms
            </Link>
            <span>·</span>
            <Link to="/support" className="hover:text-slate-200">
              Help
            </Link>
          </div>
        </div>
      </div>

      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel="Mirror Market"
        reason={access.reason}
      />
    </div>
  );
}
