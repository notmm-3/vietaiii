import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  useStore,
  type MarketLeaderboardTrader,
  type MarketServiceCategory,
  type MarketServiceItem,
} from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SidebarContext } from "@/components/ui/sidebar-context";
import {
  ServiceAccessDialog,
  ServiceRestrictedBanner,
} from "@/components/service-access-dialog";
import { TokenSymbolIcon, UserProfileAvatar } from "@/components/mirror-avatars";
import { toast } from "sonner";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BadgeCheck,
  Calendar,
  CandlestickChart,
  ChevronLeft,
  ChevronRight,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Flame,
  Heart,
  Layers,
  Lock,
  Maximize2,
  MessageSquarePlus,
  Repeat2,
  RotateCw,
  Search,
  Share2,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  X,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/mirror-market")({
  head: () => ({
    meta: [
      { title: "Mirror Market — VIET AI" },
      {
        name: "description",
        content:
          "Spot tokens, unseen micro-caps, perpetuals, live leaderboard traders, holders, and interactive trade replays inside VIET AI Mirror Market.",
      },
      { property: "og:title", content: "Mirror Market — VIET AI" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: MirrorMarketPage,
});

type LeftTab = "tokens" | "perps" | "leaderboard" | "feed";
type CategoryChip = "All" | "New" | MarketServiceCategory;
type ChartTimeframe = "1m" | "5m" | "15m" | "1h";
type ChartRange = "1D" | "1W" | "1M" | "3M" | "1Y";
type ReplayRange = "1H" | "4H" | "1D" | "7D" | "1M" | "ALL";
type ChartMode = "price" | "mcap";
type ActivityTab = "holders" | "swaps" | "thesis";
type LeaderboardRange = "24h" | "7d" | "30d" | "All";
type LeaderboardSubTab = "traders" | "positions";

type Candle = {
  idx: number;
  label: string;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
};

type HolderTransaction = {
  id: string;
  side: "buy" | "sell";
  dateLabel: string;
  usdAmount: number;
  tokensAmount: number;
  mcapAtFill: number;
  candleIdx: number;
  markerKind: "buy-pin" | "avatar";
};

type TokenHolderEntry = {
  id: string;
  trader: MarketLeaderboardTrader;
  positionUsd: number;
  tokenUnits: number;
  pnlUsd: number;
  roiPct: number;
  avgEntryMcap: number;
  avgEntryPrice: number;
  investedUsd: number;
  thesisLikes: number;
  thesisSnippet: string;
  thesisAuthor: string;
  thesisAuthorAvatarId: string;
  transactions: HolderTransaction[];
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
  const sign = n < 0 ? "-" : "";
  if (abs >= 1e12) return `${sign}$${(abs / 1e12).toFixed(2)}T`;
  if (abs >= 1e9) return `${sign}$${(abs / 1e9).toFixed(2)}B`;
  if (abs >= 1e6) return `${sign}$${(abs / 1e6).toFixed(2)}M`;
  if (abs >= 1e3) return `${sign}$${(abs / 1e3).toFixed(1)}K`;
  return `${sign}$${abs.toFixed(2)}`;
}

function formatExactUsd(v: unknown): string {
  const n = safeNum(v, 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  return `${sign}$${abs.toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatCompactCount(v: unknown): string {
  const n = Math.max(0, safeNum(v, 0));
  if (n >= 1e6) return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(Math.round(n));
}

function formatSpotPrice(v: unknown): string {
  const p = safeNum(v, 0);
  if (p >= 1000) {
    return `$${p.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }
  if (p >= 1) return `$${p.toFixed(2)}`;
  if (p >= 0.01) return `$${p.toFixed(4)}`;
  if (p >= 0.0001) return `$${p.toFixed(6)}`;
  return `$${p.toFixed(7)}`;
}

function traderPnlForRange(
  tr: MarketLeaderboardTrader,
  range: LeaderboardRange,
): number {
  if (range === "24h") return safeNum(tr.pnl24h);
  if (range === "7d") return safeNum(tr.pnl7d);
  if (range === "30d") return safeNum(tr.pnl30d);
  return safeNum(tr.pnlAll);
}

function buildCandles(
  market: MarketServiceItem,
  tf: ChartTimeframe | ReplayRange,
  range: ChartRange | ReplayRange,
  count = 120,
): Candle[] {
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
    tf === "1m" || tf === "1H"
      ? 0.012
      : tf === "5m" || tf === "4H"
        ? 0.018
        : tf === "15m" || tf === "1D"
          ? 0.025
          : 0.036;
  const rangeMult =
    range === "1D" || range === "1H" || range === "4H"
      ? 1
      : range === "1W" || range === "7D"
        ? 1.5
        : range === "1M"
          ? 2.1
          : 2.9;

  const anchor = Math.max(1e-8, safeNum(market.price, 1));
  const pct24h = safeNum(market.pct24h, 0);
  const netBias = pct24h >= 0 ? 0.45 : 0.54;
  const denom = Math.max(0.15, 1 + (pct24h / 100) * 0.45);
  const raw: Omit<Candle, "idx" | "label">[] = [];
  let cursor = anchor / denom;

  for (let i = 0; i < count; i++) {
    const open = cursor;
    const move = (rand() - netBias) * volScale * rangeMult;
    const close =
      i === count - 1 ? anchor : Math.max(anchor * 0.35, open * (1 + move));
    const wickUp = rand() * volScale * rangeMult * 0.6;
    const wickDn = rand() * volScale * rangeMult * 0.6;
    const high = Math.max(open, close) * (1 + wickUp);
    const low = Math.min(open, close) * (1 - wickDn);
    const volume = Math.round(
      (0.35 + rand() * 1.4) *
        (Math.max(1000, safeNum(market.vol24h, 100_000)) / count),
    );
    raw.push({ open, high, low, close, volume });
    cursor = close;
  }

  return raw.map((c, i) => ({
    ...c,
    idx: i,
    label: `${String((i * 2) % 24).padStart(2, "0")}:${tf === "1m" ? String((i * 5) % 60).padStart(2, "0") : "00"}`,
  }));
}

function buildSmoothCurvePath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0]!.x} ${points[0]!.y}`;
  let d = `M ${points[0]!.x.toFixed(1)} ${points[0]!.y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i]!;
    const p1 = points[i + 1]!;
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx.toFixed(1)} ${p0.y.toFixed(1)}, ${cx.toFixed(1)} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

function buildTokenHolders(
  market: MarketServiceItem,
  traders: MarketLeaderboardTrader[],
  theses: { userId: string; handle: string; marketId: string; body: string; likes: number }[],
): TokenHolderEntry[] {
  const sym = market.symbol.toUpperCase();
  const basePrice = Math.max(1e-7, safeNum(market.price, 0.01));
  const baseMcap = Math.max(100_000, safeNum(market.mcap, 1_000_000));

  const prioritized = [...traders].sort((a, b) => {
    const aHas = a.heldSymbols.some((s) => s.toUpperCase() === sym) || a.topTrades.some((t) => t.marketId === market.id) ? 1 : 0;
    const bHas = b.heldSymbols.some((s) => s.toUpperCase() === sym) || b.topTrades.some((t) => t.marketId === market.id) ? 1 : 0;
    if (aHas !== bHas) return bHas - aHas;
    return safeNum(b.equityValue) - safeNum(a.equityValue);
  });

  const times = [
    "Dec 14, 5:21AM",
    "Dec 14, 5:20AM",
    "Dec 14, 5:18AM",
    "Dec 10, 2:23PM",
    "Dec 5, 4:20PM",
    "Dec 5, 4:05PM",
    "Dec 3, 11:42AM",
    "Nov 29, 9:14PM",
    "Nov 27, 6:08PM",
    "Nov 23, 3:55PM",
    "Nov 19, 1:12PM",
    "Nov 15, 12:00PM",
  ];

  const defaultSnippets = [
    `Accumulating ${market.symbol} spot while on-chain liquidity depth climbs steadily.`,
    `Kinetiq Q4 investor call at 10 AM EST. Numbers under surface keep going up. Not selling anything.`,
    `Precompiles Race · early treasury inflows tracking ${market.symbol} breakout.`,
    `Hype cycle rotation into ${market.symbol} — watching higher lows hold cleanly.`,
    `Scaling dips quietly ahead of ecosystem integrations on ${market.chain}.`,
  ];

  return prioritized.slice(0, 12).map((tr, idx) => {
    const isEdward = tr.id === "tr-edwardyyy" && sym === "MONTRA";
    const isWalls = tr.id === "tr-inyourwalls" && sym === "MONTRA";
    const matchTrade = tr.topTrades.find((t) => t.marketId === market.id || t.symbol.toUpperCase() === sym);
    const seedVal = tr.handle.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + idx * 19;

    const positionUsd = isWalls
      ? 169436.8
      : isEdward
        ? 162942.87
        : Number((Math.max(12400, (tr.equityValue * (0.28 - idx * 0.015)) * (0.8 + (seedVal % 5) * 0.08))).toFixed(2));

    const roiPct = isWalls
      ? 93.79
      : isEdward
        ? 25.3
        : matchTrade
          ? Number((matchTrade.roiPct * 0.35).toFixed(2))
          : idx === 2
            ? -35.96
            : Number((18 + ((seedVal % 75) + 4.2)).toFixed(2));

    const investedUsd = Number((positionUsd / Math.max(0.35, 1 + roiPct / 100)).toFixed(2));
    const pnlUsd = Number((positionUsd - investedUsd).toFixed(2));
    const avgEntryPrice = Number((basePrice / Math.max(0.35, 1 + roiPct / 100)).toFixed(6));
    const avgEntryMcap = Math.round(baseMcap * (basePrice > 0 ? avgEntryPrice / basePrice : 0.8));
    const tokenUnits = Math.round(positionUsd / basePrice);

    const matchedThesis =
      theses.find((th) => th.marketId === market.id && (th.userId === tr.id || th.handle.toLowerCase() === tr.handle.toLowerCase())) ??
      theses.find((th) => th.marketId === market.id);
    const thesisAuthorTr = matchedThesis
      ? traders.find((t) => t.handle.toLowerCase() === matchedThesis.handle.toLowerCase())
      : undefined;

    const txCount = isEdward ? 25 : 14 + (seedVal % 12);
    const transactions: HolderTransaction[] = Array.from({ length: txCount }, (_, k) => {
      const candleIdx = Math.max(3, Math.min(39, Math.round(4 + (k / Math.max(1, txCount - 1)) * 34)));
      const isSell = k % 5 === 2 && k > 4;
      const usdAmount =
        isEdward && k < 7
          ? [2898.55, 2498.75, 9995.0, 6496.75, 349.69, 1749.13, 225.07][k]!
          : Number((220 + ((seedVal * (k + 3)) % 9800) + k * 95).toFixed(2));
      const mcapAtFill = Math.round(avgEntryMcap * (0.78 + ((k * 7) % 11) * 0.09));
      const tokensAmount = Math.round(usdAmount / Math.max(1e-6, avgEntryPrice * (0.85 + (k % 5) * 0.08)));
      return {
        id: `${tr.id}-${market.id}-tx-${k}`,
        side: isSell ? "sell" : "buy",
        dateLabel: times[k % times.length]!,
        usdAmount,
        tokensAmount,
        mcapAtFill,
        candleIdx,
        markerKind: isSell || k % 4 === 1 ? "avatar" : "buy-pin",
      };
    });

    return {
      id: `${market.id}-${tr.id}`,
      trader: tr,
      positionUsd,
      tokenUnits,
      pnlUsd,
      roiPct,
      avgEntryMcap,
      avgEntryPrice,
      investedUsd,
      thesisLikes: matchedThesis?.likes ?? (8 + (seedVal % 48)),
      thesisSnippet: matchedThesis?.body ?? defaultSnippets[idx % defaultSnippets.length]!,
      thesisAuthor: matchedThesis?.handle ?? (idx === 1 ? "trxnd" : tr.handle),
      thesisAuthorAvatarId: thesisAuthorTr?.avatarId ?? "matrix-node",
      transactions,
    };
  });
}

function MirrorMarketPage() {
  const navigate = useNavigate();
  const sidebarCtx = useContext(SidebarContext);
  const user = useStore((s) => s.currentUser());
  const uid = user?.id ?? "";
  const wallet = useStore((s) => (uid ? s.wallets[uid] : undefined)) ?? {
    balance: 0,
    totalProfit: 0,
    totalDeposit: 0,
    totalWithdrawal: 0,
    bonus: 0,
  };
  const mirrorThesisLocked = useStore((s) => !!s.settings.mirrorThesisLocked);
  const mirrorMarketName = useStore((s) => s.settings.mirrorMarketName?.trim() || "Mirror Market");
  const rawMarketServices = useStore((s) => s.marketServices);
  const rawPositions = useStore((s) => s.marketPositions);
  const rawMarketSwaps = useStore((s) => s.marketSwaps);
  const rawMarketTheses = useStore((s) => s.marketTheses);
  const rawMarketClans = useStore((s) => s.marketClans);
  const rawMarketTraders = useStore((s) => s.marketTraders);

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.title = `${mirrorMarketName} — VIET AI`;
    }
  }, [mirrorMarketName]);

  const marketServices = useMemo(
    () =>
      Array.isArray(rawMarketServices)
        ? rawMarketServices.filter((m) => !!m && typeof m === "object")
        : [],
    [rawMarketServices],
  );
  const allPositions = useMemo(
    () =>
      Array.isArray(rawPositions)
        ? rawPositions.filter((p) => !!p && typeof p === "object")
        : [],
    [rawPositions],
  );
  const marketSwaps = useMemo(
    () =>
      Array.isArray(rawMarketSwaps)
        ? rawMarketSwaps.filter((sw) => !!sw && typeof sw === "object")
        : [],
    [rawMarketSwaps],
  );
  const marketTheses = useMemo(
    () =>
      Array.isArray(rawMarketTheses)
        ? rawMarketTheses.filter((th) => !!th && typeof th === "object")
        : [],
    [rawMarketTheses],
  );
  const marketClans = useMemo(
    () =>
      Array.isArray(rawMarketClans)
        ? [...rawMarketClans]
            .filter((c) => !!c && typeof c === "object")
            .sort((a, b) => safeNum(b.pnlUsd) - safeNum(a.pnlUsd))
        : [],
    [rawMarketClans],
  );
  const marketTraders = useMemo(
    () =>
      Array.isArray(rawMarketTraders)
        ? rawMarketTraders.filter((t) => !!t && typeof t === "object")
        : [],
    [rawMarketTraders],
  );

  const tradeAnotherMarket = useStore((s) => s.tradeAnotherMarket);
  const closeAnotherMarketPosition = useStore((s) => s.closeAnotherMarketPosition);
  const postAnotherMarketThesis = useStore((s) => s.postAnotherMarketThesis);
  const likeAnotherMarketThesis = useStore((s) => s.likeAnotherMarketThesis);
  const toggleFollowMarketTrader = useStore((s) => s.toggleFollowMarketTrader);
  const tipMarketTrader = useStore((s) => s.tipMarketTrader);
  const tick = useStore((s) => s.tick);
  const canAccessService = useStore((s) => s.canAccessService);

  const access = uid
    ? canAccessService("anotherMarket", uid)
    : { allowed: true, reason: "" };
  const [restrictedOpen, setRestrictedOpen] = useState(false);

  // Auto-close sidebar menu on entry so Mirror Market fills the desktop view cleanly
  useEffect(() => {
    sidebarCtx?.setOpen(false);
    sidebarCtx?.setOpenMobile(false);
  }, [sidebarCtx]);

  // Keep Mirror Market active with randomized non-consistent timing (swaps stay hours apart)
  useEffect(() => {
    let cancelled = false;
    let timerId: number | undefined;
    const scheduleNext = () => {
      const delayMs = 18_000 + Math.round(Math.random() * 28_000);
      timerId = window.setTimeout(() => {
        if (cancelled) return;
        tick();
        scheduleNext();
      }, delayMs);
    };
    scheduleNext();
    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [tick]);

  // Mobile portrait & landscape mode detection + safe native orientation lock attempt
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [isSmallLandscape, setIsSmallLandscape] = useState(false);
  const [forceLandscape, setForceLandscape] = useState(true);
  useEffect(() => {
    const check = () => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      setIsPortraitMobile(vw < 768 && vh > vw);
      setIsSmallLandscape(vw > vh && (vw < 1024 || vh < 620));
    };
    check();
    window.addEventListener("resize", check);
    try {
      const orientation = screen.orientation as { lock?: (mode: string) => Promise<void> } | undefined;
      if (window.innerWidth < 768 && orientation?.lock) {
        void orientation.lock("landscape").catch(() => {});
      }
    } catch {
      // Orientation lock unsupported in non-fullscreen browsers — fallback CSS landscape handles it
    }
    return () => window.removeEventListener("resize", check);
  }, []);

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
    () =>
      activeMarkets.find((m) => m.id === selectedId) ?? activeMarkets[0] ?? null,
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
  const [categoryFilter, setCategoryFilter] = useState<CategoryChip>("All");
  const [splitLayout, setSplitLayout] = useState<"bottom" | "right">("bottom");

  // Leaderboard states
  const [lbSubTab, setLbSubTab] = useState<LeaderboardSubTab>("traders");
  const [lbRange, setLbRange] = useState<LeaderboardRange>("24h");
  const [selectedClanId, setSelectedClanId] = useState<string>("all");
  const [showAllClans, setShowAllClans] = useState(false);
  const [selectedTraderId, setSelectedTraderId] = useState<string>(
    () => marketTraders[0]?.id ?? "tr-inyourwalls",
  );
  const [profileRange, setProfileRange] = useState<"24h" | "7d" | "30d">("24h");
  const [hoverEquityIdx, setHoverEquityIdx] = useState<number | null>(null);
  const [sendAmount, setSendAmount] = useState("100");
  const [sendNote, setSendNote] = useState("");

  // Candlestick & trade states
  const [timeframe, setTimeframe] = useState<ChartTimeframe>("15m");
  const [chartRange, setChartRange] = useState<ChartRange>("1D");
  const [chartMode, setChartMode] = useState<ChartMode>("mcap");
  const [showIndicators, setShowIndicators] = useState(true);
  const [hoverCandleIdx, setHoverCandleIdx] = useState<number | null>(null);
  const [hoverChartYNorm, setHoverChartYNorm] = useState<number | null>(null);
  const [visibleCandleCount, setVisibleCandleCount] = useState(42);
  const [chartPanOffset, setChartPanOffset] = useState(0);
  const [yZoomFactor, setYZoomFactor] = useState(1);
  const [chartHeightPx, setChartHeightPx] = useState(290);
  const [isDraggingChart, setIsDraggingChart] = useState(false);

  const [activityTab, setActivityTab] = useState<ActivityTab>("holders");
  const [thesisOnly, setThesisOnly] = useState(false);
  const [followingOnly, setFollowingOnly] = useState(false);
  const [thesisInput, setThesisInput] = useState("");
  const [thesisStance, setThesisStance] = useState<"bullish" | "bearish">("bullish");

  // Holder Trade Replay Modal / Center Screen state
  const [replayHolderKey, setReplayHolderKey] = useState<string | null>(null);
  const [replayRange, setReplayRange] = useState<ReplayRange>("1D");
  const [replayShowSwaps, setReplayShowSwaps] = useState(true);
  const [replayShowThesis, setReplayShowThesis] = useState(true);
  const [replayTxPage, setReplayTxPage] = useState(1);
  const [replayHoverIdx, setReplayHoverIdx] = useState<number | null>(null);

  // Scrollable center view + adjustable Chart Height & bottom Holders / Swaps / Thesis panel
  const centerChartScrollRef = useRef<HTMLDivElement>(null);
  const chartStageRef = useRef<HTMLDivElement>(null);
  const chartSvgWrapRef = useRef<HTMLDivElement>(null);
  const chartSvgRef = useRef<SVGSVGElement>(null);
  const [chartBoxSize, setChartBoxSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 290,
  });
  const [activityPanelHeight, setActivityPanelHeight] = useState<number>(255);
  const [hasUserResizedPanel, setHasUserResizedPanel] = useState(false);
  const [hasUserResizedChart, setHasUserResizedChart] = useState(false);
  const [isResizingPanel, setIsResizingPanel] = useState(false);

  useEffect(() => {
    setChartPanOffset(0);
    setHoverCandleIdx(null);
    setHoverChartYNorm(null);
  }, [selected?.id, timeframe, chartRange]);

  useEffect(() => {
    const el = chartStageRef.current;
    if (!el) return;
    const syncBounds = () => {
      const stageH = el.clientHeight;
      if (stageH <= 0) return;
      const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
      const minChart = compact ? 165 : 220;
      const minPanel = 46;
      const defaultChart = compact
        ? Math.max(185, Math.min(290, Math.round(stageH * 0.68)))
        : Math.max(280, Math.min(440, Math.round(stageH * 0.6)));
      const defaultPanel = compact
        ? Math.max(76, stageH - defaultChart)
        : Math.max(170, stageH - defaultChart);

      if (!hasUserResizedChart && !hasUserResizedPanel) {
        setChartHeightPx(defaultChart);
        setActivityPanelHeight(defaultPanel);
      } else {
        setChartHeightPx((prev) => Math.max(minChart, Math.min(920, prev)));
        setActivityPanelHeight((prev) =>
          Math.max(minPanel, Math.min(Math.max(260, stageH + 180), prev)),
        );
      }
    };
    syncBounds();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(syncBounds);
    ro.observe(el);
    return () => ro.disconnect();
  }, [hasUserResizedPanel, hasUserResizedChart, selected?.id, isSmallLandscape, isPortraitMobile, forceLandscape]);

  useEffect(() => {
    const wrap = chartSvgWrapRef.current;
    if (!wrap) return;
    const updateChartBox = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w > 0 && h > 0) {
        setChartBoxSize((prev) => (prev.width === w && prev.height === h ? prev : { width: w, height: h }));
      }
    };
    updateChartBox();
    if (typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(updateChartBox);
    ro.observe(wrap);
    return () => ro.disconnect();
  }, [selected?.id, leftTab, replayHolderKey, chartHeightPx, activityPanelHeight, isSmallLandscape, isPortraitMobile, forceLandscape]);

  const toVisualPoint = (ev: { clientX: number; clientY: number }) =>
    isPortraitMobile && forceLandscape
      ? { x: ev.clientY, y: -ev.clientX }
      : { x: ev.clientX, y: ev.clientY };

  const adjustChartHeight = (deltaPx: number) => {
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const minChart = compact ? 155 : 200;
    setHasUserResizedChart(true);
    setChartHeightPx((prev) => {
      const next = Math.round(Math.max(minChart, Math.min(920, prev + deltaPx)));
      if (deltaPx > 0 && centerChartScrollRef.current) {
        centerChartScrollRef.current.scrollTop += Math.round(deltaPx * 0.55);
      }
      return next;
    });
  };

  const toggleBigChart = () => {
    const stageH = chartStageRef.current?.clientHeight ?? 560;
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const bigTarget = compact
      ? Math.max(280, Math.round(stageH * 0.86))
      : Math.max(520, Math.round(stageH * 0.88));
    setHasUserResizedChart(true);
    setHasUserResizedPanel(true);
    if (chartHeightPx >= bigTarget - 40) {
      const resetChart = compact
        ? Math.max(185, Math.min(280, Math.round(stageH * 0.68)))
        : Math.max(280, Math.min(420, Math.round(stageH * 0.58)));
      setChartHeightPx(resetChart);
      setActivityPanelHeight(compact ? Math.max(80, stageH - resetChart) : Math.max(180, stageH - resetChart));
    } else {
      setChartHeightPx(bigTarget);
      setActivityPanelHeight(48);
      if (centerChartScrollRef.current) {
        centerChartScrollRef.current.scrollTop += 64;
      }
    }
  };

  const startChartHeightDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const startPt = toVisualPoint(e);
    const startH = chartHeightPx;
    let lastY = startPt.y;
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const minChart = compact ? 155 : 200;
    setHasUserResizedChart(true);
    setIsResizingPanel(true);

    const onMove = (ev: PointerEvent) => {
      const pt = toVisualPoint(ev);
      const dy = pt.y - lastY;
      lastY = pt.y;
      const nextH = Math.round(Math.max(minChart, Math.min(920, startH + (pt.y - startPt.y))));
      setChartHeightPx(nextH);
      if (dy > 0 && centerChartScrollRef.current) {
        centerChartScrollRef.current.scrollTop += Math.round(dy * 0.45);
      }
    };
    const onUp = () => {
      setIsResizingPanel(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const adjustPanelHeight = (deltaPx: number) => {
    const stageH = chartStageRef.current?.clientHeight ?? 600;
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const minChart = compact ? 155 : 200;
    const maxPanel = Math.max(240, stageH + 140);
    setHasUserResizedPanel(true);
    setHasUserResizedChart(true);
    const nextPanel = Math.round(Math.max(46, Math.min(maxPanel, activityPanelHeight + deltaPx)));
    const actualDelta = nextPanel - activityPanelHeight;
    setActivityPanelHeight(nextPanel);
    setChartHeightPx((prev) => Math.round(Math.max(minChart, Math.min(920, prev - actualDelta))));
    if (actualDelta > 0 && centerChartScrollRef.current) {
      centerChartScrollRef.current.scrollTop += Math.round(actualDelta * 0.5);
    }
  };

  const togglePanelExpand = () => {
    const stageH = chartStageRef.current?.clientHeight ?? 600;
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const minChart = compact ? 155 : 190;
    const expandedPanel = Math.max(220, stageH - minChart);
    setHasUserResizedPanel(true);
    setHasUserResizedChart(true);
    if (activityPanelHeight <= 80) {
      const balancedChart = compact
        ? Math.max(185, Math.min(280, Math.round(stageH * 0.68)))
        : Math.max(280, Math.min(420, Math.round(stageH * 0.58)));
      setChartHeightPx(balancedChart);
      setActivityPanelHeight(Math.max(80, stageH - balancedChart));
    } else if (activityPanelHeight > expandedPanel - 40) {
      // Collapse panel down so user gets a much bigger chart
      setActivityPanelHeight(46);
      setChartHeightPx(Math.max(minChart + 90, Math.min(920, stageH - 46)));
    } else {
      setActivityPanelHeight(expandedPanel);
      setChartHeightPx(minChart);
    }
  };

  const startPanelDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    const startPt = toVisualPoint(e);
    const startPanelH = activityPanelHeight;
    const startChartH = chartHeightPx;
    let lastY = startPt.y;
    const stageH = chartStageRef.current?.clientHeight ?? 600;
    const compact = isSmallLandscape || (isPortraitMobile && forceLandscape);
    const minChart = compact ? 155 : 190;
    const maxPanel = Math.max(240, stageH + 140);
    setHasUserResizedPanel(true);
    setHasUserResizedChart(true);
    setIsResizingPanel(true);

    const onMove = (ev: PointerEvent) => {
      const pt = toVisualPoint(ev);
      const dyUp = lastY - pt.y;
      lastY = pt.y;
      // Dragging handle DOWN shrinks panel toward 46px and grows chart bigger; dragging UP grows panel
      const rawNextPanel = startPanelH + (startPt.y - pt.y);
      const nextPanel = Math.round(Math.max(46, Math.min(maxPanel, rawNextPanel)));
      const panelDelta = nextPanel - startPanelH;
      const nextChart = Math.round(Math.max(minChart, Math.min(920, startChartH - panelDelta)));
      setActivityPanelHeight(nextPanel);
      setChartHeightPx(nextChart);
      // Push header/toolbar above the chart upward when expanding panel upward
      if (dyUp > 0 && centerChartScrollRef.current) {
        centerChartScrollRef.current.scrollTop += Math.round(dyUp * 0.4);
      }
    };
    const onUp = () => {
      setIsResizingPanel(false);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);
  };

  const resetChartView = () => {
    setVisibleCandleCount(42);
    setChartPanOffset(0);
    setYZoomFactor(1);
    setHoverCandleIdx(null);
    setHoverChartYNorm(null);
  };

  // Right-corner hideable "Users Trades" floating button + panel
  const [cornerHidden, setCornerHidden] = useState(false);
  const [cornerTradesOpen, setCornerTradesOpen] = useState(false);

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
    () => myOpenPositions.reduce((sum, p) => sum + safeNum(p.currentValue), 0),
    [myOpenPositions],
  );
  const portfolioPnl = useMemo(
    () =>
      myOpenPositions.reduce(
        (sum, p) => sum + (safeNum(p.currentValue) - safeNum(p.amountUsd)),
        0,
      ),
    [myOpenPositions],
  );

  // Filter tokens/perps with unseen/unknown/new micro-cap coins available across every option
  const visibleMarkets = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = activeMarkets.filter((m) => {
      if (leftTab === "perps" && m.kind !== "perp" && categoryFilter === "All") {
        return false;
      }
      if (leftTab === "tokens" && categoryFilter !== "All" && categoryFilter !== "Perps") {
        if (categoryFilter === "New") {
          if (!m.isNew && m.mcap > 25_000_000) return false;
        } else if (m.category !== categoryFilter) {
          return false;
        }
      } else if (categoryFilter !== "All") {
        if (categoryFilter === "New") {
          if (!m.isNew && m.mcap > 25_000_000) return false;
        } else if (m.category !== categoryFilter) {
          return false;
        }
      }

      if (!q) return true;
      return (
        String(m.symbol ?? "").toLowerCase().includes(q) ||
        String(m.name ?? "").toLowerCase().includes(q) ||
        String(m.pair ?? "").toLowerCase().includes(q) ||
        String(m.contractAddress ?? "").toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const aNew = a.isNew ? 1 : 0;
      const bNew = b.isNew ? 1 : 0;
      if (aNew !== bNew) return bNew - aNew;
      if (categoryFilter === "All" || categoryFilter === "Trending" || categoryFilter === "New") {
        const aMicro = safeNum(a.mcap) < 50_000_000 ? 1 : 0;
        const bMicro = safeNum(b.mcap) < 50_000_000 ? 1 : 0;
        if (aMicro !== bMicro) return bMicro - aMicro;
      }
      return 0;
    });
  }, [activeMarkets, leftTab, categoryFilter, searchQuery]);

  const rankedTraders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return [...marketTraders]
      .filter((tr) => {
        if (selectedClanId !== "all" && tr.clanId !== selectedClanId) return false;
        if (!q) return true;
        return (
          tr.name.toLowerCase().includes(q) ||
          tr.handle.toLowerCase().includes(q) ||
          tr.heldSymbols.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => traderPnlForRange(b, lbRange) - traderPnlForRange(a, lbRange));
  }, [marketTraders, selectedClanId, searchQuery, lbRange]);

  const selectedTrader = useMemo(() => {
    return (
      marketTraders.find((t) => t.id === selectedTraderId) ??
      rankedTraders[0] ??
      marketTraders[0] ??
      null
    );
  }, [marketTraders, rankedTraders, selectedTraderId]);

  const selectedTraderGlobalRank = useMemo(() => {
    if (!selectedTrader) return 1;
    const sortedAll = [...marketTraders].sort(
      (a, b) => traderPnlForRange(b, lbRange) - traderPnlForRange(a, lbRange),
    );
    const idx = sortedAll.findIndex((t) => t.id === selectedTrader.id);
    return idx >= 0 ? idx + 1 : 1;
  }, [marketTraders, selectedTrader, lbRange]);

  const userLivePnl = portfolioPnl + safeNum(wallet.totalProfit);
  const userRankDisplay = useMemo(() => {
    if (userLivePnl <= 0 && myOpenPositions.length === 0) return "-";
    const betterCount = marketTraders.filter(
      (t) => traderPnlForRange(t, lbRange) > userLivePnl,
    ).length;
    return String(betterCount + 1);
  }, [marketTraders, userLivePnl, myOpenPositions.length, lbRange]);

  const leaderboardPositions = useMemo(() => {
    return marketTraders.flatMap((tr) =>
      tr.topTrades.slice(0, 2).map((tt, idx) => ({
        id: `${tr.id}-${tt.marketId}-${idx}`,
        traderId: tr.id,
        traderName: tr.name,
        traderHandle: tr.handle,
        avatarId: tr.avatarId,
        marketId: tt.marketId,
        symbol: tt.symbol,
        pnlUsd: tt.pnlUsd,
        roiPct: tt.roiPct,
      })),
    );
  }, [marketTraders]);

  const tokenHolders = useMemo(() => {
    if (!selected) return [];
    return buildTokenHolders(selected, marketTraders, marketTheses);
  }, [selected, marketTraders, marketTheses]);

  const activeReplayHolder = useMemo(() => {
    if (!replayHolderKey) return null;
    return tokenHolders.find((h) => h.id === replayHolderKey) ?? null;
  }, [replayHolderKey, tokenHolders]);

  // Combined live user trades for the hideable right-corner panel
  const cornerUserTrades = useMemo(() => {
    const fromSwaps = marketSwaps.slice(0, 24).map((sw) => {
      const tr = marketTraders.find(
        (t) => t.id === sw.userId || t.handle.toLowerCase() === sw.handle.toLowerCase(),
      );
      return {
        id: sw.id,
        handle: sw.handle || "trader",
        avatarId: tr?.avatarId ?? "default-pink",
        traderId: tr?.id ?? null,
        marketId: sw.marketId,
        symbol: sw.symbol,
        side: sw.side,
        amountUsd: safeNum(sw.amountUsd),
        price: safeNum(sw.price),
        time: safeTime(sw.createdAt),
      };
    });
    return fromSwaps;
  }, [marketSwaps, marketTraders]);

  const candles = useMemo(
    () => (selected ? buildCandles(selected, timeframe, chartRange, 120) : []),
    [selected, timeframe, chartRange],
  );

  const clampedPan = Math.max(
    0,
    Math.min(chartPanOffset, Math.max(0, candles.length - visibleCandleCount)),
  );
  const candleEndIdx = candles.length - clampedPan;
  const candleStartIdx = Math.max(0, candleEndIdx - visibleCandleCount);
  const visibleCandles = useMemo(
    () => candles.slice(candleStartIdx, candleEndIdx),
    [candles, candleStartIdx, candleEndIdx],
  );

  const replayCandles = useMemo(
    () => (selected ? buildCandles(selected, replayRange, replayRange, 42) : []),
    [selected, replayRange],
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

  const handleOrder = (overrideSide?: "buy" | "sell") => {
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
    const sideToUse = overrideSide ?? orderSide;
    const res = tradeAnotherMarket(
      selected.id,
      sideToUse,
      amt,
      selected.kind === "perp" ? orderLeverage : 1,
    );
    if (!res.ok) {
      toast.error(res.error || "Order failed");
      return;
    }
    toast.success(
      `${sideToUse === "buy" ? "Bought" : "Sold"} ${selected.symbol} (${fmtUsd(amt)})`,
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
    if (mirrorThesisLocked) {
      toast.error("Thesis is locked by admin.");
      return;
    }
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

  const handleTipTrader = () => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    if (!selectedTrader) return;
    const amt = Number(sendAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      toast.error("Enter a valid USD amount");
      return;
    }
    const res = tipMarketTrader(selectedTrader.id, amt, sendNote);
    if (!res.ok) {
      toast.error(res.error || "Transfer failed");
      return;
    }
    setSendNote("");
    toast.success(`Sent ${fmtUsd(amt)} to @${selectedTrader.handle}`);
  };

  const jumpToMarket = (marketId: string) => {
    setReplayHolderKey(null);
    const target = activeMarkets.find((m) => m.id === marketId);
    if (target) {
      setSelectedId(target.id);
      setLeftTab(target.kind === "perp" ? "perps" : "tokens");
    } else if (activeMarkets[0]) {
      setSelectedId(activeMarkets[0].id);
      setLeftTab("tokens");
    }
  };

  const openHolderReplay = (holder: TokenHolderEntry) => {
    setReplayHolderKey(holder.id);
    setReplayTxPage(1);
    setReplayHoverIdx(null);
    setLeftTab("leaderboard");
    setSelectedTraderId(holder.trader.id);
  };

  const activeCandle =
    hoverCandleIdx !== null
      ? visibleCandles[hoverCandleIdx] ?? visibleCandles[visibleCandles.length - 1]
      : visibleCandles[visibleCandles.length - 1];

  const chartStats = useMemo(() => {
    if (!candles.length || !visibleCandles.length || !selected) return null;
    const factor =
      chartMode === "mcap"
        ? safeNum(selected.mcap, 1_000_000) / Math.max(1e-9, safeNum(selected.price, 1))
        : 1;
    const fullEma9: number[] = [];
    const fullEma21: number[] = [];
    candles.forEach((c, i) => {
      const val = c.close * factor;
      fullEma9.push(i === 0 ? val : fullEma9[i - 1]! * 0.8 + val * 0.2);
      fullEma21.push(i === 0 ? val : fullEma21[i - 1]! * 0.909 + val * 0.091);
    });
    const ema9 = fullEma9.slice(candleStartIdx, candleEndIdx);
    const ema21 = fullEma21.slice(candleStartIdx, candleEndIdx);

    const highs = visibleCandles.map((c) => c.high * factor);
    const lows = visibleCandles.map((c) => c.low * factor);
    const rawMaxP = Math.max(...highs);
    const rawMinP = Math.min(...lows);
    const rawMid = (rawMaxP + rawMinP) / 2;
    const rawSpan = Math.max(1e-9, rawMaxP - rawMinP);
    const scaledHalf = rawSpan / (2 * Math.max(0.45, Math.min(2.6, yZoomFactor)));
    const maxP = rawMid + scaledHalf;
    const minP = Math.max(1e-9, rawMid - scaledHalf);
    const span = Math.max(1e-9, maxP - minP);
    const maxVol = Math.max(...visibleCandles.map((c) => c.volume), 1);

    return { factor, maxP, minP, span, maxVol, ema9, ema21 };
  }, [candles, visibleCandles, candleStartIdx, candleEndIdx, yZoomFactor, selected, chartMode]);

  const replayChartStats = useMemo(() => {
    if (!replayCandles.length || !selected) return null;
    const factor =
      safeNum(selected.mcap, 1_000_000) / Math.max(1e-9, safeNum(selected.price, 1));
    const highs = replayCandles.map((c) => c.high * factor);
    const lows = replayCandles.map((c) => c.low * factor);
    const maxP = Math.max(...highs);
    const minP = Math.min(...lows);
    const span = Math.max(1e-9, maxP - minP);
    return { factor, maxP, minP, span };
  }, [replayCandles, selected]);

  const traderChart = useMemo(() => {
    if (!selectedTrader) return null;
    const series =
      selectedTrader.equitySeries.length >= 2
        ? selectedTrader.equitySeries
        : [selectedTrader.equityValue * 0.75, selectedTrader.equityValue];
    const mult =
      profileRange === "24h" ? 1 : profileRange === "7d" ? 0.94 : 0.86;
    const vals = series.map((v, idx) =>
      idx === series.length - 1 ? selectedTrader.equityValue : v * mult,
    );
    const minV = Math.min(...vals) * 0.96;
    const maxV = Math.max(...vals) * 1.03;
    const span = Math.max(1, maxV - minV);
    const pts = vals.map((v, i) => ({
      x: 18 + (i / Math.max(1, vals.length - 1)) * 764,
      y: 22 + ((maxV - v) / span) * 196,
      val: v,
    }));
    const linePath = buildSmoothCurvePath(pts);
    const areaPath = `${linePath} L ${pts[pts.length - 1]!.x.toFixed(1)} 232 L ${pts[0]!.x.toFixed(1)} 232 Z`;
    return { pts, linePath, areaPath };
  }, [selectedTrader, profileRange]);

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
        Loading {mirrorMarketName}…
      </div>
    );
  }

  const landscapeActive = isPortraitMobile && forceLandscape;
  const compactLandscape = landscapeActive || isSmallLandscape;
  const showingReplayView = !!activeReplayHolder && !!selected;
  const showingLeaderboardView = !showingReplayView && leftTab === "leaderboard" && !!selectedTrader;

  const pageSize = 7;
  const totalTxPages = activeReplayHolder
    ? Math.max(1, Math.ceil(activeReplayHolder.transactions.length / pageSize))
    : 1;
  const clampedTxPage = Math.min(replayTxPage, totalTxPages);
  const pagedTransactions = activeReplayHolder
    ? activeReplayHolder.transactions.slice(
        (clampedTxPage - 1) * pageSize,
        clampedTxPage * pageSize,
      )
    : [];

  return (
    <div
      className={
        landscapeActive
          ? "fixed left-1/2 top-1/2 z-50 flex h-[100vw] w-[100vh] -translate-x-1/2 -translate-y-1/2 rotate-90 flex-col overflow-hidden bg-[#0B0E14] text-slate-100"
          : isSmallLandscape
            ? "-mx-3 -my-4 md:-m-6 flex flex-col h-[calc(100vh-3.5rem)] lg:h-[calc(100vh-4rem)] overflow-hidden bg-[#0B0E14] text-slate-100"
            : "-mx-3 -my-4 md:-m-6 flex flex-col min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] bg-[#0B0E14] text-slate-100"
      }
    >
      {!access.allowed && (
        <div className="border-b border-rose-500/30 bg-[#120D13] px-4 py-2">
          <ServiceRestrictedBanner
            serviceLabel={mirrorMarketName}
            reason={access.reason}
            onOpenPopup={() => setRestrictedOpen(true)}
          />
        </div>
      )}

      {/* Full-Bleed Dark Trading Terminal Shell */}
      <div className="relative flex flex-1 min-h-0 flex-col bg-[#0B0E14]">
        {/* Top Terminal Bar */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0F131C] ${
            compactLandscape ? "px-2.5 py-1" : "px-4 py-2"
          }`}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold tracking-wide text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                {mirrorMarketName}
              </span>
              <button
                type="button"
                onClick={() => {
                  setReplayHolderKey(null);
                  setLeftTab("tokens");
                }}
                className={`text-xs font-medium transition whitespace-nowrap ${
                  leftTab !== "leaderboard"
                    ? "text-white"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Discover
              </button>
              <button
                type="button"
                onClick={() => {
                  setReplayHolderKey(null);
                  setLeftTab("leaderboard");
                }}
                className={`text-xs font-medium transition whitespace-nowrap ${
                  leftTab === "leaderboard"
                    ? "text-emerald-400"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Leaderboard
              </button>
            </div>

            <div className="relative min-w-[140px] flex-1 max-w-md mx-auto">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <Input
                ref={searchRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    if (leftTab === "leaderboard" && rankedTraders[0]) {
                      setReplayHolderKey(null);
                      setSelectedTraderId(rankedTraders[0].id);
                    } else if (visibleMarkets[0]) {
                      setReplayHolderKey(null);
                      setSelectedId(visibleMarkets[0].id);
                    }
                  }
                }}
                placeholder="Search unseen tokens, memecoins, traders..."
                className="h-8 border-slate-800 bg-[#0B0E14] pl-8 pr-9 text-xs text-slate-100 placeholder:text-slate-500 focus-visible:ring-emerald-500/40"
              />
              <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 font-mono text-[10px] text-slate-400">
                /
              </kbd>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs">
            {isPortraitMobile && (
              <button
                type="button"
                onClick={() => setForceLandscape((v) => !v)}
                className="inline-flex items-center gap-1 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-[11px] font-medium text-slate-200 hover:bg-slate-800"
                title="Toggle mobile landscape view"
              >
                <RotateCw className="h-3 w-3" />
                {forceLandscape ? "Portrait" : "Landscape"}
              </button>
            )}

            <div className="flex items-center gap-3 tabular-nums">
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

        {/* Main 3-Column Full-Screen Terminal Workspace */}
        <div
          className={`grid flex-1 min-h-0 gap-0 ${
            landscapeActive
              ? "grid-cols-[175px_minmax(0,1fr)_185px] sm:grid-cols-[195px_minmax(0,1fr)_205px] divide-x divide-y-0 overflow-hidden"
              : isSmallLandscape
                ? "grid-cols-[180px_minmax(0,1fr)_190px] sm:grid-cols-[205px_minmax(0,1fr)_215px] divide-x divide-y-0 overflow-hidden"
                : splitLayout === "right"
                  ? "divide-y divide-slate-800/80 lg:divide-x lg:divide-y-0 lg:overflow-hidden lg:grid-cols-[300px_minmax(0,1fr)_360px]"
                  : "divide-y divide-slate-800/80 lg:divide-x lg:divide-y-0 lg:overflow-hidden lg:grid-cols-[285px_minmax(0,1fr)_330px]"
          }`}
        >
          {/* LEFT PANEL — Tokens / Perps / Leaderboard / Feed */}
          <aside className="flex min-h-0 flex-col bg-[#0D1118] h-full">
            <div className="grid shrink-0 grid-cols-4 gap-1 border-b border-slate-800/80 p-2 text-[11px] font-medium">
              {(
                [
                  { id: "tokens", label: "Tokens", icon: CandlestickChart },
                  { id: "perps", label: "Perps", icon: Layers },
                  { id: "leaderboard", label: "Leaderboard", icon: Trophy },
                  { id: "feed", label: "Feed", icon: Flame },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setReplayHolderKey(null);
                    setLeftTab(t.id);
                  }}
                  className={`flex items-center justify-center gap-1 rounded-md px-1 py-1.5 whitespace-nowrap transition ${
                    leftTab === t.id
                      ? "bg-slate-800 text-white shadow-sm"
                      : "text-slate-400 hover:bg-slate-800/50 hover:text-slate-200"
                  }`}
                >
                  <t.icon className="h-3 w-3 shrink-0" />
                  <span className="truncate">{t.label}</span>
                </button>
              ))}
            </div>

            {/* Category filter strip */}
            {(leftTab === "tokens" || leftTab === "perps") && (
              <div className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-slate-800/80 px-2.5 py-2">
                {(["All", "Trending", "New", "Memes", "AI", "Majors", "Perps"] as const).map(
                  (cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategoryFilter(cat)}
                      className={`rounded-md px-2 py-1 text-[11px] font-medium whitespace-nowrap shrink-0 transition ${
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

            {/* Left Scrollable Body */}
            <div className="flex-1 min-h-0 overflow-y-auto">
              {leftTab === "leaderboard" ? (
                <div className="flex flex-col divide-y divide-slate-800/70">
                  {/* Clans Grid */}
                  <div className="p-2.5 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="font-semibold text-white">Clans</span>
                        <span className="rounded bg-indigo-500/25 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                          New
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowAllClans((v) => !v)}
                        className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 hover:text-white"
                      >
                        {showAllClans ? "Collapse" : "View all"}
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-1.5">
                      {(showAllClans ? marketClans : marketClans.slice(0, 6)).map(
                        (clan, idx) => {
                          const isClanSelected = selectedClanId === clan.id;
                          return (
                            <button
                              key={clan.id}
                              type="button"
                              onClick={() =>
                                setSelectedClanId((prev) =>
                                  prev === clan.id ? "all" : clan.id,
                                )
                              }
                              className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 text-left transition ${
                                isClanSelected
                                  ? "border-emerald-500/60 bg-emerald-500/10"
                                  : "border-slate-800/80 bg-[#0B0E14] hover:border-slate-700"
                              }`}
                            >
                              <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-[10px] font-bold text-white">
                                {clan.name.slice(0, 2).toUpperCase()}
                                <span
                                  className="absolute -bottom-1 -right-1 flex h-3.5 w-3.5 items-center justify-center rounded-full text-[8px] font-bold text-slate-950"
                                  style={{ backgroundColor: clan.accent }}
                                >
                                  {idx + 1}
                                </span>
                              </div>
                              <div className="min-w-0 flex-1 tabular-nums">
                                <div className="truncate text-[11px] font-semibold text-slate-100">
                                  {clan.name}
                                </div>
                                <div className="flex items-center gap-1 text-[10px]">
                                  <span className="inline-flex items-center gap-0.5 text-slate-400">
                                    <Users className="h-2.5 w-2.5" />
                                    {clan.members}
                                  </span>
                                  <span className="truncate font-semibold text-emerald-400">
                                    +{formatCompactUsd(clan.pnlUsd)}
                                  </span>
                                </div>
                              </div>
                            </button>
                          );
                        },
                      )}
                    </div>
                  </div>

                  {/* Traders | Positions + Timeframe Filters */}
                  <div className="space-y-2 p-2.5">
                    <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0B0E14] p-0.5 text-[11px]">
                      {(
                        [
                          { id: "traders", label: "Traders" },
                          { id: "positions", label: "Positions" },
                        ] as const
                      ).map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          onClick={() => setLbSubTab(st.id)}
                          className={`flex-1 rounded-md py-1 font-semibold transition ${
                            lbSubTab === st.id
                              ? "bg-slate-800 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center justify-between gap-1 text-[11px]">
                      <div className="flex items-center gap-1 min-w-0">
                        <select
                          aria-label="Filter by clan"
                          value={selectedClanId}
                          onChange={(e) => setSelectedClanId(e.target.value)}
                          className="h-7 rounded-md border border-slate-800 bg-[#0B0E14] px-2 text-[11px] font-medium text-slate-200 outline-none"
                        >
                          <option value="all">All</option>
                          {marketClans.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                        {selectedClanId !== "all" && (
                          <button
                            type="button"
                            onClick={() => setSelectedClanId("all")}
                            className="rounded p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
                            title="Clear clan filter"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>

                      <div className="flex items-center gap-0.5 rounded-md border border-slate-800 bg-[#0B0E14] p-0.5">
                        {(["24h", "7d", "30d", "All"] as LeaderboardRange[]).map((tf) => (
                          <button
                            key={tf}
                            type="button"
                            onClick={() => setLbRange(tf)}
                            className={`rounded px-1.5 py-0.5 font-medium transition ${
                              lbRange === tf
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {tf}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Your Rank Strip with Default Pink Profile Image */}
                    <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0B0E14] px-2.5 py-2 text-xs tabular-nums">
                      <div className="flex items-center gap-2">
                        <UserProfileAvatar
                          avatarId={user.avatarId ?? "default-pink"}
                          name={user.fullName}
                          size={28}
                          className="ring-1 ring-pink-500/40"
                        />
                        <div>
                          <div className="text-[10px] text-slate-400">Your rank</div>
                          <div className="font-bold text-white">#{userRankDisplay}</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400">PnL</div>
                        <div
                          className={`font-semibold ${
                            userLivePnl > 0
                              ? "text-emerald-400"
                              : userLivePnl < 0
                                ? "text-rose-400"
                                : "text-slate-400"
                          }`}
                        >
                          {userLivePnl !== 0
                            ? `${userLivePnl >= 0 ? "+" : ""}${formatCompactUsd(userLivePnl)}`
                            : "--"}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Ranked Traders or Live Leaderboard Positions */}
                  {lbSubTab === "traders" ? (
                    <div className="divide-y divide-slate-800/50">
                      {rankedTraders.map((tr, idx) => {
                        const isSel = selectedTrader?.id === tr.id;
                        const pnlVal = traderPnlForRange(tr, lbRange);
                        const isFollowing = tr.followedByUserIds.includes(uid);
                        return (
                          <div
                            key={tr.id}
                            onClick={() => {
                              setReplayHolderKey(null);
                              setSelectedTraderId(tr.id);
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") {
                                setReplayHolderKey(null);
                                setSelectedTraderId(tr.id);
                              }
                            }}
                            className={`flex cursor-pointer items-center justify-between gap-2 px-3 py-2.5 transition ${
                              isSel
                                ? "bg-emerald-500/10 border-l-2 border-l-emerald-400"
                                : "hover:bg-slate-800/40"
                            }`}
                          >
                            <div className="flex min-w-0 items-center gap-2">
                              <span className="w-4 shrink-0 text-[11px] font-medium tabular-nums text-slate-400">
                                {idx + 1}.
                              </span>
                              <UserProfileAvatar
                                avatarId={tr.avatarId}
                                name={tr.name}
                                size={32}
                                className="ring-1 ring-white/15"
                              />
                              <div className="min-w-0">
                                <div className="flex items-center gap-1">
                                  <span className="truncate text-xs font-semibold text-white">
                                    {tr.name}
                                  </span>
                                  {tr.verified && (
                                    <BadgeCheck className="h-3 w-3 shrink-0 text-sky-400" />
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleFollowMarketTrader(tr.id);
                                  }}
                                  className={`mt-0.5 rounded px-2 py-0.5 text-[10px] font-semibold transition ${
                                    isFollowing
                                      ? "bg-emerald-500/20 text-emerald-300"
                                      : "bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white"
                                  }`}
                                >
                                  {isFollowing ? "Following" : "Follow"}
                                </button>
                              </div>
                            </div>

                            <div className="shrink-0 text-right tabular-nums">
                              <div
                                className={`text-xs font-semibold ${
                                  pnlVal >= 0 ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {pnlVal >= 0 ? "+" : ""}
                                {formatExactUsd(pnlVal)}
                              </div>
                              <div className="mt-1 flex items-center justify-end gap-1">
                                {tr.heldSymbols.slice(0, 2).map((sym) => (
                                  <span
                                    key={sym}
                                    className="inline-flex items-center gap-0.5 rounded bg-slate-800/90 px-1 py-0.5 text-[9px] font-semibold text-slate-300"
                                  >
                                    <TokenSymbolIcon symbol={sym} size={11} />
                                    {sym.slice(0, 4)}
                                  </span>
                                ))}
                                {tr.heldSymbols.length > 2 && (
                                  <span className="rounded bg-slate-800 px-1 py-0.5 text-[9px] text-slate-400">
                                    {tr.heldSymbols.length}+
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-800/50">
                      {leaderboardPositions.slice(0, 18).map((lp) => (
                        <button
                          key={lp.id}
                          type="button"
                          onClick={() => jumpToMarket(lp.marketId)}
                          className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition hover:bg-slate-800/40"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <UserProfileAvatar avatarId={lp.avatarId} name={lp.traderName} size={28} />
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5 truncate text-xs font-semibold text-white">
                                <TokenSymbolIcon symbol={lp.symbol} size={14} />
                                {lp.symbol}
                              </div>
                              <div className="truncate text-[10px] text-slate-400">
                                @{lp.traderHandle}
                              </div>
                            </div>
                          </div>
                          <div className="shrink-0 text-right tabular-nums">
                            <div className="text-xs font-semibold text-emerald-400">
                              +{formatCompactUsd(lp.pnlUsd)}
                            </div>
                            <div className="text-[10px] text-emerald-400/80">
                              +{lp.roiPct.toFixed(1)}%
                            </div>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ) : leftTab === "feed" ? (
                <div className="divide-y divide-slate-800/50">
                  {marketSwaps.slice(0, 28).map((sw) => {
                    const tr = marketTraders.find(
                      (t) => t.id === sw.userId || t.handle.toLowerCase() === sw.handle.toLowerCase(),
                    );
                    return (
                      <button
                        key={sw.id}
                        type="button"
                        onClick={() => {
                          setReplayHolderKey(null);
                          setSelectedId(sw.marketId);
                        }}
                        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-xs transition hover:bg-slate-800/40"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <UserProfileAvatar
                            avatarId={tr?.avatarId ?? "default-pink"}
                            name={sw.handle}
                            size={26}
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-semibold ${
                                  sw.side === "buy" ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {sw.side === "buy" ? "BUY" : "SELL"}
                              </span>
                              <TokenSymbolIcon symbol={sw.symbol} size={14} />
                              <span className="font-semibold text-slate-100">{sw.symbol}</span>
                            </div>
                            <div className="truncate text-[11px] text-slate-400">
                              @{sw.handle || "trader"} · {safeTime(sw.createdAt)}
                            </div>
                          </div>
                        </div>
                        <div className="text-right tabular-nums">
                          <div className="font-medium text-slate-100">
                            {fmtUsd(safeNum(sw.amountUsd), 0)}
                          </div>
                          <div className="text-[11px] text-slate-400">
                            {formatSpotPrice(sw.price)}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : visibleMarkets.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No markets match your current filter.
                </div>
              ) : (
                <div className="divide-y divide-slate-800/50">
                  {visibleMarkets.map((m) => {
                    const isSel = selected?.id === m.id;
                    const pct24 = safeNum(m.pct24h);
                    const up = pct24 >= 0;
                    const sym = String(m.symbol ?? "MKT");
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => {
                          setReplayHolderKey(null);
                          setSelectedId(m.id);
                        }}
                        className={`flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left transition ${
                          isSel
                            ? "bg-emerald-500/10 border-l-2 border-l-emerald-400"
                            : "hover:bg-slate-800/40"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          <TokenSymbolIcon symbol={sym} size={32} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-semibold text-slate-100">
                                {sym}
                              </span>
                              {m.isNew && (
                                <span className="rounded bg-emerald-500/15 px-1 py-0.2 text-[9px] font-bold text-emerald-400">
                                  NEW
                                </span>
                              )}
                            </div>
                            <div className="truncate text-[11px] tabular-nums text-slate-400">
                              {formatSpotPrice(m.price)}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <div className="text-xs font-semibold text-slate-100">
                            {formatCompactUsd(m.mcap)} MC
                          </div>
                          <div
                            className={`text-[11px] font-medium ${
                              up ? "text-emerald-400" : "text-rose-400"
                            }`}
                          >
                            {up ? "▲ " : "▼ "}
                            {Math.abs(pct24).toFixed(2)}%
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex shrink-0 items-center justify-between border-t border-slate-800/80 px-3 py-2 text-[11px] text-slate-400">
              <span>
                {leftTab === "leaderboard"
                  ? `${marketTraders.length} active traders`
                  : `${activeMarkets.length} markets live`}
              </span>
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

          {/* CENTER PANEL — Either Holder Trade Replay OR Trader Profile OR Trading Chart Terminal */}
          <section className="flex min-w-0 flex-col min-h-0 overflow-hidden bg-[#0B0E14] h-full">
            {showingReplayView && activeReplayHolder && selected ? (
              <div className="flex flex-1 min-h-0 flex-col overflow-y-auto bg-[#0B0E14]">
                {/* Replay Top Header: Avatar + Name > | Share | Follow | Close */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 bg-[#0F131C] px-4 py-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      const tid = activeReplayHolder.trader.id;
                      setReplayHolderKey(null);
                      setLeftTab("leaderboard");
                      setSelectedTraderId(tid);
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white hover:text-emerald-400"
                  >
                    <UserProfileAvatar
                      avatarId={activeReplayHolder.trader.avatarId}
                      name={activeReplayHolder.trader.name}
                      size={28}
                    />
                    <span>{activeReplayHolder.trader.name}</span>
                    <ChevronRight className="h-4 w-4 text-slate-400" />
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setChartRange("1M")}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                      title="Expand timeframe"
                    >
                      <Maximize2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(window.location.href);
                        toast.success(`Shared ${activeReplayHolder.trader.name}'s ${selected.symbol} position`);
                      }}
                      className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-700 bg-slate-900 px-3 text-xs font-medium text-slate-200 hover:bg-slate-800"
                    >
                      <Share2 className="h-3.5 w-3.5" />
                      Share
                    </button>
                    <Button
                      size="sm"
                      onClick={() => toggleFollowMarketTrader(activeReplayHolder.trader.id)}
                      className={`h-8 whitespace-nowrap font-semibold ${
                        activeReplayHolder.trader.followedByUserIds.includes(uid)
                          ? "bg-slate-800 text-emerald-400 hover:bg-slate-700"
                          : "bg-indigo-500 text-white hover:bg-indigo-400"
                      }`}
                    >
                      {activeReplayHolder.trader.followedByUserIds.includes(uid)
                        ? "Following"
                        : "Follow"}
                    </Button>
                    <button
                      type="button"
                      onClick={() => setReplayHolderKey(null)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                      title="Close position replay"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Replay Token Sub-Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/70 px-4 py-3">
                  <div className="flex items-center gap-3">
                    <TokenSymbolIcon symbol={selected.symbol} size={34} />
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-[Space_Grotesk] text-base font-bold text-white">
                          {selected.symbol}
                        </span>
                        <BadgeCheck className="h-3.5 w-3.5 text-indigo-400" />
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(selected.contractAddress);
                            toast.success("Contract copied");
                          }}
                          className="inline-flex items-center gap-1 font-mono text-xs text-slate-400 hover:text-slate-200"
                        >
                          {selected.contractAddress} <Copy className="h-3 w-3" />
                        </button>
                      </div>
                      <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                        <span className="inline-flex items-center gap-1 rounded bg-indigo-500/20 px-1.5 py-0.5 font-semibold text-indigo-300">
                          Open
                          <span className="h-1.5 w-1.5 rounded-full bg-indigo-400" />
                        </span>
                        <span className="text-slate-400">{selected.chain} · {selected.name}</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <div className="font-[Space_Grotesk] text-base font-bold text-white">
                      {formatCompactUsd(selected.mcap)} MC
                    </div>
                    <div
                      className={`text-xs font-semibold ${
                        safeNum(selected.pct24h) >= 0 ? "text-emerald-400" : "text-rose-400"
                      }`}
                    >
                      {safeNum(selected.pct24h) >= 0 ? "▲ " : "▼ "}
                      {Math.abs(safeNum(selected.pct24h)).toFixed(2)}%
                    </div>
                  </div>
                </div>

                {/* Position Replay Candlestick Chart + Green B Buy Pins + User Avatar Pins */}
                <div className="relative h-[300px] w-full shrink-0 bg-[#090C12] px-3 pt-2">
                  {replayChartStats && (
                    <svg
                      viewBox="0 0 800 265"
                      className="h-full w-full select-none"
                      onMouseLeave={() => setReplayHoverIdx(null)}
                    >
                      {[0.18, 0.42, 0.66, 0.88].map((t) => {
                        const y = 18 + t * 195;
                        const labelVal = replayChartStats.maxP - t * replayChartStats.span;
                        return (
                          <g key={t}>
                            <line
                              x1="10"
                              y1={y}
                              x2="722"
                              y2={y}
                              stroke="#1e293b"
                              strokeDasharray="3 4"
                              strokeWidth="1"
                            />
                            <text
                              x="728"
                              y={y + 3}
                              fill="#64748b"
                              fontSize="10"
                              fontFamily="monospace"
                            >
                              {formatCompactUsd(labelVal)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Dashed Avg. Entry Reference Line */}
                      {(() => {
                        const rawY =
                          18 +
                          ((replayChartStats.maxP - activeReplayHolder.avgEntryMcap) /
                            replayChartStats.span) *
                            195;
                        const yEntry = Math.max(20, Math.min(208, Number.isFinite(rawY) ? rawY : 138));
                        return (
                          <g>
                            <line
                              x1="10"
                              y1={yEntry}
                              x2="722"
                              y2={yEntry}
                              stroke="#94a3b8"
                              strokeDasharray="2 3"
                              strokeWidth="1.2"
                            />
                            <text
                              x="16"
                              y={yEntry - 5}
                              fill="#cbd5e1"
                              fontSize="10"
                              fontFamily="sans-serif"
                            >
                              Avg. entry
                            </text>
                            <rect x="726" y={yEntry - 9} width="68" height="18" rx="4" fill="#64748b" />
                            <text
                              x="760"
                              y={yEntry + 3}
                              textAnchor="middle"
                              fill="#f8fafc"
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="monospace"
                            >
                              {formatCompactUsd(activeReplayHolder.avgEntryMcap)}
                            </text>
                          </g>
                        );
                      })()}

                      {/* Candles */}
                      {replayCandles.map((c, i) => {
                        const slotW = 695 / replayCandles.length;
                        const x = 14 + i * slotW + slotW / 2;
                        const o = c.open * replayChartStats.factor;
                        const h = c.high * replayChartStats.factor;
                        const l = c.low * replayChartStats.factor;
                        const cl = c.close * replayChartStats.factor;
                        const yHigh = 18 + ((replayChartStats.maxP - h) / replayChartStats.span) * 195;
                        const yLow = 18 + ((replayChartStats.maxP - l) / replayChartStats.span) * 195;
                        const yOpen = 18 + ((replayChartStats.maxP - o) / replayChartStats.span) * 195;
                        const yClose = 18 + ((replayChartStats.maxP - cl) / replayChartStats.span) * 195;
                        const isGreen = cl >= o;
                        const color = isGreen ? "#10b981" : "#f97316";
                        const bodyTop = Math.min(yOpen, yClose);
                        const bodyH = Math.max(2, Math.abs(yClose - yOpen));
                        return (
                          <g
                            key={c.idx}
                            onMouseEnter={() => setReplayHoverIdx(i)}
                            className="cursor-crosshair"
                          >
                            {replayHoverIdx === i && (
                              <line
                                x1={x}
                                y1="12"
                                x2={x}
                                y2="238"
                                stroke="#475569"
                                strokeDasharray="2 3"
                              />
                            )}
                            <line x1={x} y1={yHigh} x2={x} y2={yLow} stroke={color} strokeWidth="1.4" />
                            <rect
                              x={x - Math.max(2.5, slotW * 0.3)}
                              y={bodyTop}
                              width={Math.max(5, slotW * 0.6)}
                              height={bodyH}
                              fill={color}
                              rx="1"
                            />
                          </g>
                        );
                      })}

                      {/* Current MC Badge */}
                      {(() => {
                        const rawY =
                          18 +
                          ((replayChartStats.maxP - safeNum(selected.mcap)) / replayChartStats.span) *
                            195;
                        const yNow = Math.max(18, Math.min(208, Number.isFinite(rawY) ? rawY : 112));
                        return (
                          <g>
                            <line
                              x1="10"
                              y1={yNow}
                              x2="722"
                              y2={yNow}
                              stroke="#10b981"
                              strokeDasharray="3 3"
                              strokeWidth="1"
                            />
                            <rect x="726" y={yNow - 9} width="68" height="18" rx="4" fill="#10b981" />
                            <text
                              x="760"
                              y={yNow + 3}
                              textAnchor="middle"
                              fill="#020617"
                              fontSize="10"
                              fontWeight="700"
                              fontFamily="monospace"
                            >
                              {formatCompactUsd(selected.mcap)}
                            </text>
                          </g>
                        );
                      })()}

                      {/* Buy "B" Pins + User Avatar Markers Plotted On Candles */}
                      {replayShowSwaps &&
                        activeReplayHolder.transactions.slice(0, 18).map((tx, idx) => {
                          const c = replayCandles[tx.candleIdx] ?? replayCandles[replayCandles.length - 1];
                          if (!c) return null;
                          const slotW = 695 / replayCandles.length;
                          const x = 14 + tx.candleIdx * slotW + slotW / 2;
                          const val = c.high * replayChartStats.factor;
                          const baseY = 18 + ((replayChartStats.maxP - val) / replayChartStats.span) * 195;
                          const y = Math.max(16, Math.min(216, baseY - 12 - (idx % 3) * 18));
                          return tx.markerKind === "buy-pin" ? (
                            <g key={tx.id} className="pointer-events-none">
                              <circle
                                cx={x}
                                cy={y}
                                r="9"
                                fill="#10b981"
                                stroke="#064e3b"
                                strokeWidth="1.5"
                              />
                              <text
                                x={x}
                                y={y + 3.5}
                                textAnchor="middle"
                                fill="#ffffff"
                                fontSize="9.5"
                                fontWeight="800"
                              >
                                B
                              </text>
                            </g>
                          ) : (
                            <g key={tx.id} className="pointer-events-none">
                              <circle cx={x} cy={y} r="10.5" fill="#ec4899" stroke="#ffffff" strokeWidth="1.2" />
                              <foreignObject x={x - 9} y={y - 9} width="18" height="18">
                                <UserProfileAvatar
                                  avatarId={activeReplayHolder.trader.avatarId}
                                  name={activeReplayHolder.trader.name}
                                  size={18}
                                />
                              </foreignObject>
                            </g>
                          );
                        })}
                    </svg>
                  )}
                </div>

                {/* Replay Timeframe + Swaps/Thesis Checkboxes */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-y border-slate-800/80 bg-[#0D1118] px-4 py-2 text-xs">
                  <div className="flex items-center gap-1">
                    {(["1H", "4H", "1D", "7D", "1M", "ALL"] as ReplayRange[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setReplayRange(r)}
                        className={`rounded-md px-2.5 py-1 font-medium transition ${
                          replayRange === r
                            ? "bg-slate-800 text-white"
                            : "text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-4 text-xs text-slate-300">
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={replayShowSwaps}
                        onChange={(e) => setReplayShowSwaps(e.target.checked)}
                        className="accent-indigo-500"
                      />
                      Swaps
                    </label>
                    <label className="flex cursor-pointer items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={replayShowThesis}
                        onChange={(e) => setReplayShowThesis(e.target.checked)}
                        className="accent-indigo-500"
                      />
                      Thesis
                    </label>
                  </div>
                </div>

                {/* Reposted Thesis Card Below Replay Chart (Respects Admin Lock!) */}
                {replayShowThesis && (
                  <div className="p-4">
                    {mirrorThesisLocked ? (
                      <div className="flex min-h-[170px] flex-col items-center justify-center rounded-xl border border-slate-800/80 bg-[#090B10]">
                        <Lock className="h-9 w-9 text-slate-400" />
                        <div className="mt-2 text-xs font-medium text-slate-500">
                          Thesis Locked
                        </div>
                      </div>
                    ) : (
                      <div className="rounded-xl border border-slate-800/80 bg-[#0D1118] p-4 space-y-2.5 text-xs">
                        <div className="flex items-center gap-2 text-slate-400">
                          <UserProfileAvatar
                            avatarId={activeReplayHolder.trader.avatarId}
                            name={activeReplayHolder.trader.name}
                            size={20}
                          />
                          <span className="font-semibold text-slate-200">
                            {activeReplayHolder.trader.name}
                          </span>
                          <Repeat2 className="h-3.5 w-3.5" />
                          <span>reposted · 1d</span>
                        </div>

                        <div className="rounded-lg border border-slate-800/90 bg-[#0B0E14] p-3.5 space-y-2">
                          <div className="flex items-center gap-2">
                            <UserProfileAvatar
                              avatarId={activeReplayHolder.thesisAuthorAvatarId}
                              name={activeReplayHolder.thesisAuthor}
                              size={24}
                            />
                            <span className="font-semibold text-white">
                              {activeReplayHolder.thesisAuthor}
                            </span>
                            <span className="text-slate-500">1d</span>
                          </div>
                          <p className="leading-relaxed text-slate-200">
                            {activeReplayHolder.thesisSnippet}
                          </p>
                          <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-700 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300">
                            <span className="font-bold">𝕏</span>
                            <span>@{selected.symbol.toLowerCase()}_xyz&apos;s post</span>
                            <ExternalLink className="h-3 w-3" />
                          </div>
                          <div className="flex items-center gap-4 pt-1 text-[11px] text-slate-400 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <Heart className="h-3.5 w-3.5" /> {activeReplayHolder.thesisLikes}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Repeat2 className="h-3.5 w-3.5" /> 1
                            </span>
                            <span>2,709 views</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : showingLeaderboardView && selectedTrader ? (
              <div className="flex flex-1 min-h-0 flex-col overflow-y-auto">
                {/* Profile Cover Photo Banner (sits strictly behind avatar row so nothing is blocked) */}
                <div className="relative z-0 h-28 w-full overflow-hidden border-b border-slate-800/70 bg-[radial-gradient(circle_at_20%_25%,rgba(16,185,129,0.22),transparent_48%),radial-gradient(circle_at_80%_20%,rgba(99,102,241,0.22),transparent_45%),linear-gradient(120deg,#0D131F_0%,#111B29_52%,#0B1018_100%)]">
                  <div className="absolute right-4 top-3 z-0 flex items-center gap-1.5 rounded-md border border-emerald-500/30 bg-[#0B0E14]/80 px-2.5 py-1 text-[11px] font-medium text-emerald-400 backdrop-blur-sm">
                    <Sparkles className="h-3 w-3" />
                    Live Leaderboard Profile
                  </div>
                </div>

                {/* Avatar + Identity + Stats Row */}
                <div className="relative z-10 px-5 pb-4">
                  <div className="flex flex-wrap items-end justify-between gap-4 -mt-10">
                    <div className="flex items-end gap-3.5">
                      <UserProfileAvatar
                        avatarId={selectedTrader.avatarId}
                        name={selectedTrader.name}
                        size={78}
                        className="relative z-10 ring-4 ring-[#0B0E14] shadow-xl"
                      />
                      <div className="pb-1">
                        <div className="flex items-center gap-2">
                          <h1 className="font-[Space_Grotesk] text-xl font-bold text-white">
                            {selectedTrader.name}
                          </h1>
                          {selectedTrader.verified && (
                            <BadgeCheck className="h-4 w-4 text-sky-400" />
                          )}
                        </div>
                        <div className="text-xs text-slate-400">
                          @{selectedTrader.handle}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-5 tabular-nums">
                      <div className="text-center">
                        <div className="text-sm font-bold text-white">
                          {selectedTrader.mutuals}
                        </div>
                        <div className="text-[11px] text-slate-400">Mutuals</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold text-white">
                          {selectedTrader.following}
                        </div>
                        <div className="text-[11px] text-slate-400">Following</div>
                      </div>
                      <div className="text-center">
                        <div className="text-sm font-bold text-white">
                          {formatCompactCount(selectedTrader.followers)}
                        </div>
                        <div className="text-[11px] text-slate-400">Followers</div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard?.writeText(window.location.href);
                            toast.success(`Copied @${selectedTrader.handle} profile link`);
                          }}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-700 bg-slate-900 text-slate-300 hover:bg-slate-800 hover:text-white"
                          title="Share trader"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                        </button>
                        <Button
                          size="sm"
                          onClick={() => toggleFollowMarketTrader(selectedTrader.id)}
                          className={`h-8 whitespace-nowrap font-semibold ${
                            selectedTrader.followedByUserIds.includes(uid)
                              ? "bg-slate-800 text-emerald-400 hover:bg-slate-700"
                              : "bg-indigo-500 text-white hover:bg-indigo-400"
                          }`}
                        >
                          {selectedTrader.followedByUserIds.includes(uid) ? (
                            <>
                              <UserCheck className="mr-1.5 h-3.5 w-3.5" />
                              Following
                            </>
                          ) : (
                            <>
                              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
                              Follow
                            </>
                          )}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Bio & Badges */}
                  <p className="mt-3 text-xs text-slate-200">{selectedTrader.bio}</p>
                  <div className="mt-2.5 flex flex-wrap items-center gap-4 text-[11px] text-slate-400">
                    <span className="inline-flex items-center gap-1 font-semibold text-indigo-400">
                      <Trophy className="h-3.5 w-3.5" />
                      Top {selectedTraderGlobalRank <= 10 ? 10 : 100} (#{selectedTraderGlobalRank})
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {selectedTrader.avgHoldLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Repeat2 className="h-3.5 w-3.5" />
                      {selectedTrader.tradesCount.toLocaleString()} trades
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5" />
                      {selectedTrader.joinedLabel}
                    </span>
                  </div>

                  {/* #1 Trade .. #5 Trade Strip with Token Icons */}
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 xl:grid-cols-5">
                    {selectedTrader.topTrades.slice(0, 5).map((tt, idx) => (
                      <button
                        key={`${tt.marketId}-${idx}`}
                        type="button"
                        onClick={() => jumpToMarket(tt.marketId)}
                        className="rounded-lg border border-slate-800/90 bg-[#0F131C] p-2.5 text-left transition hover:border-emerald-500/50 hover:bg-[#131926]"
                      >
                        <div className="flex items-center justify-between text-[10px]">
                          <span
                            className={`font-semibold ${
                              idx === 0 ? "text-amber-400" : "text-slate-400"
                            }`}
                          >
                            #{idx + 1} Trade
                          </span>
                          <span className="font-mono text-slate-400">{tt.symbol}</span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-1.5 tabular-nums">
                          <TokenSymbolIcon symbol={tt.symbol} size={18} />
                          <span className="text-xs font-bold text-emerald-400 truncate">
                            +{formatExactUsd(tt.pnlUsd)}
                          </span>
                        </div>
                        <div className="mt-0.5 text-[10px] font-medium tabular-nums text-emerald-400/80">
                          ▲ {tt.roiPct.toFixed(2)}%
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Trader Portfolio Value & Smooth Green Equity Curve */}
                <div className="border-t border-slate-800/80 px-5 py-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="tabular-nums">
                      <div className="font-[Space_Grotesk] text-3xl font-bold tracking-tight text-white">
                        {hoverEquityIdx !== null && traderChart?.pts[hoverEquityIdx]
                          ? formatExactUsd(traderChart.pts[hoverEquityIdx]!.val)
                          : formatExactUsd(selectedTrader.equityValue)}
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs font-semibold">
                        <span
                          className={
                            traderPnlForRange(selectedTrader, profileRange) >= 0
                              ? "text-emerald-400"
                              : "text-rose-400"
                          }
                        >
                          {traderPnlForRange(selectedTrader, profileRange) >= 0 ? "+" : ""}
                          {formatExactUsd(traderPnlForRange(selectedTrader, profileRange))}
                        </span>
                        <span className="text-slate-400">{profileRange}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-[#0F131C] p-0.5 text-xs">
                      {(["24h", "7d", "30d"] as const).map((r) => (
                        <button
                          key={r}
                          type="button"
                          onClick={() => setProfileRange(r)}
                          className={`rounded-md px-2.5 py-1 font-medium transition ${
                            profileRange === r
                              ? "bg-slate-800 text-white"
                              : "text-slate-400 hover:text-slate-200"
                          }`}
                        >
                          {r}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Smooth Green Area Chart */}
                  <div className="mt-3 h-[240px] w-full">
                    {traderChart && (
                      <svg
                        viewBox="0 0 800 240"
                        className="h-full w-full select-none"
                        onMouseLeave={() => setHoverEquityIdx(null)}
                      >
                        <defs>
                          <linearGradient id="lbEquityFill" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#10b981" stopOpacity="0.28" />
                            <stop offset="100%" stopColor="#10b981" stopOpacity="0.01" />
                          </linearGradient>
                        </defs>

                        <path d={traderChart.areaPath} fill="url(#lbEquityFill)" />
                        <path
                          d={traderChart.linePath}
                          fill="none"
                          stroke="#10b981"
                          strokeWidth="2.6"
                          strokeLinecap="round"
                        />

                        {traderChart.pts.map((pt, idx) => (
                          <g
                            key={idx}
                            onMouseEnter={() => setHoverEquityIdx(idx)}
                            className="cursor-crosshair"
                          >
                            <rect
                              x={pt.x - 24}
                              y="0"
                              width="48"
                              height="240"
                              fill="transparent"
                            />
                            {hoverEquityIdx === idx && (
                              <>
                                <line
                                  x1={pt.x}
                                  y1="14"
                                  x2={pt.x}
                                  y2="232"
                                  stroke="#334155"
                                  strokeDasharray="3 3"
                                />
                                <circle
                                  cx={pt.x}
                                  cy={pt.y}
                                  r="5"
                                  fill="#10b981"
                                  stroke="#0B0E14"
                                  strokeWidth="2"
                                />
                              </>
                            )}
                          </g>
                        ))}
                      </svg>
                    )}
                  </div>

                  {/* Cash + Token Holdings Summary */}
                  <div className="mt-3 grid gap-3 border-t border-slate-800/70 pt-3 sm:grid-cols-2">
                    <div className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-[#0F131C] px-3 py-2.5 text-xs tabular-nums">
                      <span className="text-slate-400">Total cash</span>
                      <span className="font-semibold text-white">
                        {formatExactUsd(selectedTrader.totalCash)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-slate-800/80 bg-[#0F131C] px-3 py-2.5 text-xs">
                      <span className="text-slate-400 shrink-0">Active coins</span>
                      <div className="flex flex-wrap justify-end gap-1">
                        {selectedTrader.heldSymbols.slice(0, 4).map((sym) => {
                          const match = activeMarkets.find(
                            (m) => m.symbol.toUpperCase() === sym.toUpperCase(),
                          );
                          return (
                            <button
                              key={sym}
                              type="button"
                              onClick={() => match && jumpToMarket(match.id)}
                              className="inline-flex items-center gap-1 rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-slate-200 hover:bg-emerald-500/20 hover:text-emerald-300"
                            >
                              <TokenSymbolIcon symbol={sym} size={12} />
                              {sym}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ) : selected ? (
              <div
                ref={centerChartScrollRef}
                className="flex flex-1 min-h-0 flex-col overflow-y-auto overscroll-contain"
              >
                {/* Pair Header & Stats */}
                <div
                  className={`flex shrink-0 items-center justify-between gap-2 border-b border-slate-800/80 ${
                    compactLandscape
                      ? "flex-nowrap overflow-x-auto px-2.5 py-1 whitespace-nowrap"
                      : "flex-wrap px-4 py-3"
                  }`}
                >
                  <div className="flex items-center gap-2.5 shrink-0">
                    <TokenSymbolIcon symbol={selected.symbol} size={compactLandscape ? 26 : 40} />
                    <div>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h1 className={`font-[Space_Grotesk] font-bold tracking-tight text-white ${compactLandscape ? "text-sm" : "text-lg"}`}>
                          {selected.pair}
                        </h1>
                        <span className="text-xs text-slate-400">
                          {selected.name} · {selected.chain}
                        </span>
                        {selected.isNew && (
                          <span className="rounded bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-300">
                            New Launch
                          </span>
                        )}
                        {selected.kind === "perp" && (
                          <span className="rounded bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                            Up to {selected.maxLeverage ?? 25}x
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-2.5 text-xs tabular-nums">
                        <span className={`font-bold text-white ${compactLandscape ? "text-xs" : "text-base"}`}>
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

                  <div className={`grid grid-cols-4 shrink-0 text-xs tabular-nums ${compactLandscape ? "gap-2.5 text-[11px]" : "gap-4"}`}>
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
                <div
                  className={`flex shrink-0 items-center justify-between gap-1.5 border-b border-slate-800/80 bg-[#0D1118] text-xs ${
                    compactLandscape
                      ? "flex-nowrap overflow-x-auto px-2.5 py-1 whitespace-nowrap"
                      : "flex-wrap px-4 py-2"
                  }`}
                >
                  <div className="flex items-center gap-1 shrink-0">
                    {(["1m", "5m", "15m", "1h"] as ChartTimeframe[]).map((tf) => (
                      <button
                        key={tf}
                        type="button"
                        onClick={() => setTimeframe(tf)}
                        className={`rounded px-2 py-0.5 font-medium transition ${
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
                      className={`inline-flex items-center gap-1 rounded px-2 py-0.5 font-medium transition ${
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
                    <div className="ml-1 flex items-center rounded border border-slate-800 bg-[#0B0E14] p-0.5">
                      <button
                        type="button"
                        onClick={() => setVisibleCandleCount((n) => Math.max(14, n - 8))}
                        className="rounded px-1.5 py-0.5 text-slate-300 hover:bg-slate-800"
                        title="Zoom in candles"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => setVisibleCandleCount((n) => Math.min(110, n + 8))}
                        className="rounded px-1.5 py-0.5 text-slate-300 hover:bg-slate-800"
                        title="Zoom out candles"
                      >
                        −
                      </button>
                      <button
                        type="button"
                        onClick={resetChartView}
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium text-emerald-400 hover:bg-slate-800"
                        title="Reset pan and scale"
                      >
                        Auto
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {(["1D", "1W", "1M", "3M", "1Y"] as ChartRange[]).map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setChartRange(r)}
                        className={`rounded px-1.5 py-0.5 font-medium transition ${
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

                {/* Chart + Adjustable Bottom Holders / Swaps / Thesis Stage */}
                <div
                  ref={chartStageRef}
                  className={`flex flex-1 ${
                    compactLandscape ? "min-h-[190px]" : "min-h-[340px]"
                  } flex-col bg-[#090C12] ${
                    isResizingPanel || isDraggingChart ? "select-none" : ""
                  }`}
                >
                  {/* Interactive Adjustable Chart Box (pan history, zoom wheel, drag Y-axis, expand bigger on any device) */}
                  <div
                    style={{ height: `${chartHeightPx}px` }}
                    className="flex shrink-0 min-h-[155px] flex-col overflow-hidden bg-[#090C12]"
                  >
                    {/* OHLC Hover Strip + Height / Big Chart Controls */}
                    {activeCandle && chartStats && (
                      <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/60 bg-[#0B0E14] px-3 py-1 text-[11px] tabular-nums text-slate-400">
                        <div className="flex flex-wrap items-center gap-2.5">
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
                          <span className={compactLandscape ? "hidden sm:inline" : ""}>
                            Vol{" "}
                            <strong className="text-slate-200">
                              {formatCompactUsd(activeCandle.volume)}
                            </strong>
                          </span>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => adjustChartHeight(-44)}
                            className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800"
                            title="Smaller chart"
                          >
                            −H
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustChartHeight(56)}
                            className="rounded border border-slate-800 px-1.5 py-0.5 text-[10px] text-slate-300 hover:bg-slate-800"
                            title="Bigger chart"
                          >
                            +H
                          </button>
                          <button
                            type="button"
                            onClick={toggleBigChart}
                            className="inline-flex items-center gap-1 rounded border border-emerald-500/35 bg-emerald-500/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-300 hover:bg-emerald-500/20"
                            title="Toggle bigger chart view"
                          >
                            <Maximize2 className="h-2.5 w-2.5" />
                            <span>Big</span>
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Interactive SVG Candlestick & Volume Chart (1:1 crisp pixel scaling across all devices) */}
                    <div
                      ref={chartSvgWrapRef}
                      className="relative flex-1 min-h-[105px] w-full overflow-hidden bg-[#090C12] px-1.5 pt-1 pb-0.5"
                    >
                      {chartStats && (() => {
                        const svgW = Math.max(360, Math.round(chartBoxSize.width));
                        const svgH = Math.max(125, Math.round(chartBoxSize.height));
                        const axisW = compactLandscape ? 60 : 72;
                        const axisLeft = svgW - axisW;
                        const plotLeft = 8;
                        const candleLeft = 12;
                        const plotSpanX = Math.max(120, axisLeft - candleLeft - 6);
                        const plotTop = 10;
                        const plotBottom = svgH - 6;
                        const volBandH = Math.max(16, Math.round(svgH * 0.16));
                        const candleBottom = Math.max(plotTop + 42, plotBottom - volBandH - 5);
                        const candleSpan = Math.max(42, candleBottom - plotTop);
                        const slotW = plotSpanX / Math.max(1, visibleCandles.length);

                        const mapClientToSvg = (clientX: number, clientY: number) => {
                          const svgEl = chartSvgRef.current;
                          if (!svgEl) return { svgX: 0, svgY: 0, visualWidthPx: 400 };
                          const rect = svgEl.getBoundingClientRect();
                          if (landscapeActive) {
                            // Container is rotated 90deg clockwise
                            const normX = (clientY - rect.top) / Math.max(1, rect.height);
                            const normY = 1 - (clientX - rect.left) / Math.max(1, rect.width);
                            return {
                              svgX: normX * svgW,
                              svgY: normY * svgH,
                              visualWidthPx: Math.max(120, rect.height),
                            };
                          }
                          const normX = (clientX - rect.left) / Math.max(1, rect.width);
                          const normY = (clientY - rect.top) / Math.max(1, rect.height);
                          return {
                            svgX: normX * svgW,
                            svgY: normY * svgH,
                            visualWidthPx: Math.max(120, rect.width),
                          };
                        };

                        const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
                          e.currentTarget.setPointerCapture?.(e.pointerId);
                          const { svgX, visualWidthPx } = mapClientToSvg(e.clientX, e.clientY);
                          const startPt = toVisualPoint(e);
                          const startPan = chartPanOffset;
                          const startYZoom = yZoomFactor;
                          const scalingAxis = svgX >= axisLeft - 4;
                          setIsDraggingChart(true);

                          const onMove = (ev: PointerEvent) => {
                            const pt = toVisualPoint(ev);
                            if (scalingAxis) {
                              const dy = startPt.y - pt.y;
                              const nextZ = Math.max(0.45, Math.min(2.6, startYZoom + dy / 140));
                              setYZoomFactor(nextZ);
                            } else {
                              const dx = pt.x - startPt.x;
                              const pxPerCandle = Math.max(4, (visualWidthPx * 0.82) / Math.max(1, visibleCandleCount));
                              const candleDelta = Math.round(dx / pxPerCandle);
                              const maxPan = Math.max(0, candles.length - visibleCandleCount);
                              setChartPanOffset(Math.max(0, Math.min(maxPan, startPan + candleDelta)));
                            }
                          };
                          const onUp = () => {
                            setIsDraggingChart(false);
                            window.removeEventListener("pointermove", onMove);
                            window.removeEventListener("pointerup", onUp);
                            window.removeEventListener("pointercancel", onUp);
                          };
                          window.addEventListener("pointermove", onMove);
                          window.addEventListener("pointerup", onUp);
                          window.addEventListener("pointercancel", onUp);
                        };

                        const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
                          const { svgX, svgY } = mapClientToSvg(e.clientX, e.clientY);
                          const clampedIdx = Math.max(
                            0,
                            Math.min(visibleCandles.length - 1, Math.floor((svgX - candleLeft) / Math.max(1, slotW))),
                          );
                          setHoverCandleIdx(clampedIdx);
                          const yNorm = Math.max(0, Math.min(1, (svgY - plotTop) / Math.max(1, candleSpan)));
                          setHoverChartYNorm(yNorm);
                        };

                        const handleSvgWheel = (e: React.WheelEvent<SVGSVGElement>) => {
                          e.stopPropagation();
                          const step = e.deltaY < 0 ? -4 : 4;
                          setVisibleCandleCount((prev) => Math.max(14, Math.min(110, prev + step)));
                        };

                        const hoverY = hoverChartYNorm !== null ? plotTop + hoverChartYNorm * candleSpan : null;
                        const hoverVal = hoverChartYNorm !== null ? chartStats.maxP - hoverChartYNorm * chartStats.span : null;

                        return (
                          <svg
                            ref={chartSvgRef}
                            viewBox={`0 0 ${svgW} ${svgH}`}
                            preserveAspectRatio="xMidYMid meet"
                            onPointerDown={handleSvgPointerDown}
                            onPointerMove={handleSvgPointerMove}
                            onWheel={handleSvgWheel}
                            onDoubleClick={resetChartView}
                            onPointerLeave={() => {
                              setHoverCandleIdx(null);
                              setHoverChartYNorm(null);
                            }}
                            className={`h-full w-full touch-none select-none ${
                              isDraggingChart ? "cursor-grabbing" : "cursor-crosshair"
                            }`}
                          >
                            {[0.2, 0.4, 0.6, 0.8].map((t) => {
                              const y = plotTop + t * candleSpan;
                              const labelVal = chartStats.maxP - t * chartStats.span;
                              return (
                                <g key={t}>
                                  <line
                                    x1={plotLeft}
                                    y1={y}
                                    x2={axisLeft}
                                    y2={y}
                                    stroke="#1e293b"
                                    strokeDasharray="3 4"
                                    strokeWidth="1"
                                  />
                                  <text
                                    x={axisLeft + 6}
                                    y={y + 3}
                                    fill="#64748b"
                                    fontSize={compactLandscape ? "9" : "10"}
                                    fontFamily="monospace"
                                    className="cursor-ns-resize"
                                  >
                                    {chartMode === "mcap"
                                      ? formatCompactUsd(labelVal)
                                      : formatSpotPrice(labelVal)}
                                  </text>
                                </g>
                              );
                            })}

                            {/* Drag zone hint on Y-axis */}
                            <rect
                              x={axisLeft}
                              y={plotTop}
                              width={axisW}
                              height={candleSpan}
                              fill="transparent"
                              className="cursor-ns-resize"
                            />

                            {showIndicators && (
                              <>
                                <polyline
                                  fill="none"
                                  stroke="#38bdf8"
                                  strokeWidth="1.5"
                                  strokeOpacity="0.85"
                                  points={chartStats.ema9
                                    .map((v, i) => {
                                      const x = candleLeft + i * slotW + slotW / 2;
                                      const y =
                                        plotTop +
                                        ((chartStats.maxP - v) / chartStats.span) * candleSpan;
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
                                      const x = candleLeft + i * slotW + slotW / 2;
                                      const y =
                                        plotTop +
                                        ((chartStats.maxP - v) / chartStats.span) * candleSpan;
                                      return `${x.toFixed(1)},${y.toFixed(1)}`;
                                    })
                                    .join(" ")}
                                />
                              </>
                            )}

                            {visibleCandles.map((c, i) => {
                              const x = candleLeft + i * slotW + slotW / 2;
                              const o = c.open * chartStats.factor;
                              const h = c.high * chartStats.factor;
                              const l = c.low * chartStats.factor;
                              const cl = c.close * chartStats.factor;
                              const yHigh =
                                plotTop + ((chartStats.maxP - h) / chartStats.span) * candleSpan;
                              const yLow =
                                plotTop + ((chartStats.maxP - l) / chartStats.span) * candleSpan;
                              const yOpen =
                                plotTop + ((chartStats.maxP - o) / chartStats.span) * candleSpan;
                              const yClose =
                                plotTop + ((chartStats.maxP - cl) / chartStats.span) * candleSpan;
                              const isGreen = cl >= o;
                              const color = isGreen ? "#10b981" : "#f43f5e";
                              const bodyTop = Math.min(yOpen, yClose);
                              const bodyH = Math.max(2, Math.abs(yClose - yOpen));
                              const volH = Math.max(
                                2,
                                (c.volume / chartStats.maxVol) * volBandH,
                              );
                              const isHovered = hoverCandleIdx === i;

                              return (
                                <g key={c.idx}>
                                  {isHovered && (
                                    <line
                                      x1={x}
                                      y1="4"
                                      x2={x}
                                      y2={plotBottom}
                                      stroke="#64748b"
                                      strokeDasharray="2 3"
                                    />
                                  )}
                                  <rect
                                    x={x - slotW * 0.35}
                                    y={plotBottom - volH}
                                    width={Math.max(2.5, slotW * 0.7)}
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
                                    x={x - Math.max(2.5, slotW * 0.32)}
                                    y={bodyTop}
                                    width={Math.max(4.5, slotW * 0.64)}
                                    height={bodyH}
                                    fill={color}
                                    rx="1"
                                  />
                                </g>
                              );
                            })}

                            {/* Interactive Horizontal Crosshair & Price Readout */}
                            {hoverY !== null && hoverVal !== null && (
                              <g className="pointer-events-none">
                                <line
                                  x1={plotLeft}
                                  y1={hoverY}
                                  x2={axisLeft}
                                  y2={hoverY}
                                  stroke="#475569"
                                  strokeDasharray="2 3"
                                  strokeWidth="1"
                                />
                                <rect
                                  x={axisLeft + 2}
                                  y={hoverY - 9}
                                  width={axisW - 4}
                                  height="18"
                                  rx="3"
                                  fill="#334155"
                                />
                                <text
                                  x={axisLeft + axisW / 2}
                                  y={hoverY + 3}
                                  textAnchor="middle"
                                  fill="#f8fafc"
                                  fontSize={compactLandscape ? "8.5" : "9.5"}
                                  fontWeight="600"
                                  fontFamily="monospace"
                                >
                                  {(chartMode === "mcap"
                                    ? formatCompactUsd(hoverVal)
                                    : formatSpotPrice(hoverVal)
                                  ).slice(0, 10)}
                                </text>
                              </g>
                            )}

                            {(() => {
                              const livePrice = safeNum(selected.price, 1);
                              const liveVal = livePrice * chartStats.factor;
                              const rawY =
                                plotTop + ((chartStats.maxP - liveVal) / chartStats.span) * candleSpan;
                              const yLive = Number.isFinite(rawY)
                                ? Math.max(plotTop + 2, Math.min(candleBottom - 2, rawY))
                                : plotTop + candleSpan / 2;
                              const badgeText =
                                chartMode === "mcap"
                                  ? formatCompactUsd(liveVal)
                                  : formatSpotPrice(livePrice);
                              return (
                                <g className="pointer-events-none">
                                  <line
                                    x1={plotLeft}
                                    y1={yLive}
                                    x2={axisLeft}
                                    y2={yLive}
                                    stroke="#10b981"
                                    strokeDasharray="4 3"
                                    strokeWidth="1.2"
                                  />
                                  <rect
                                    x={axisLeft + 2}
                                    y={yLive - 10}
                                    width={axisW - 4}
                                    height="20"
                                    rx="4"
                                    fill="#10b981"
                                  />
                                  <text
                                    x={axisLeft + axisW / 2}
                                    y={yLive + 3}
                                    textAnchor="middle"
                                    fill="#020617"
                                    fontSize={compactLandscape ? "9" : "10"}
                                    fontWeight="700"
                                    fontFamily="monospace"
                                  >
                                    {badgeText.slice(0, 10)}
                                  </text>
                                </g>
                              );
                            })()}
                          </svg>
                        );
                      })()}
                    </div>

                    {/* Chart bottom resize handle (drag chart vertically for bigger chart & push header upward) */}
                    <div
                      onPointerDown={startChartHeightDrag}
                      onDoubleClick={toggleBigChart}
                      title="Drag down for bigger chart or double-click"
                      className="group flex h-3.5 w-full shrink-0 cursor-ns-resize touch-none select-none items-center justify-center border-t border-slate-800/60 bg-[#0B0E14] hover:bg-slate-800/50"
                    >
                      <div className="h-0.5 w-10 rounded-full bg-slate-700 transition group-hover:bg-slate-400" />
                    </div>
                  </div>

                  {/* Adjustable Bottom Box for Holders / Swaps / Thesis (syncs with chart height) */}
                  <div
                    style={{ height: `${activityPanelHeight}px` }}
                    className="relative z-20 flex shrink-0 min-h-[46px] flex-col rounded-t-xl border-t border-slate-700/80 bg-[#0D1118] shadow-[0_-12px_32px_rgba(0,0,0,0.65)]"
                  >
                    {/* Centered Pill Drag Handle — drag up for Holders, drag down for a bigger chart */}
                    <div
                      role="slider"
                      tabIndex={0}
                      aria-label="Drag up or down to resize Holders panel and chart"
                      aria-valuemin={46}
                      aria-valuemax={720}
                      aria-valuenow={Math.round(activityPanelHeight)}
                      onPointerDown={startPanelDrag}
                      onDoubleClick={togglePanelExpand}
                      onKeyDown={(e) => {
                        if (e.key === "ArrowUp") {
                          e.preventDefault();
                          adjustPanelHeight(44);
                        } else if (e.key === "ArrowDown") {
                          e.preventDefault();
                          adjustPanelHeight(-44);
                        }
                      }}
                      title="Drag up or down to resize chart and panel (double-click to toggle size)"
                      className="group flex h-6 w-full shrink-0 cursor-ns-resize touch-none select-none items-center justify-center rounded-t-xl hover:bg-slate-800/50 active:bg-slate-800/70"
                    >
                      <div className="h-1.5 w-14 rounded-full bg-slate-500/85 transition group-hover:w-16 group-hover:bg-emerald-400/90" />
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-slate-800/80 px-4 pb-2 pt-0.5">
                      <div className="flex items-center gap-1">
                        {(
                          [
                            {
                              id: "holders",
                              label: `Holders (${safeNum(selected.holders).toLocaleString()})`,
                            },
                            { id: "swaps", label: "Swaps" },
                            {
                              id: "thesis",
                              label: mirrorThesisLocked
                                ? "Thesis (Locked)"
                                : `Thesis (${visibleTheses.length})`,
                            },
                          ] as const
                        ).map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setActivityTab(tab.id);
                              if (activityPanelHeight < 130) {
                                const stageH = chartStageRef.current?.clientHeight ?? 560;
                                setHasUserResizedPanel(true);
                                setActivityPanelHeight(Math.max(220, Math.round(stageH * 0.46)));
                              }
                            }}
                            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition ${
                              activityTab === tab.id
                                ? "bg-slate-800 text-white"
                                : "text-slate-400 hover:text-slate-200"
                            }`}
                          >
                            {tab.id === "thesis" && mirrorThesisLocked && (
                              <Lock className="h-3 w-3 text-amber-400" />
                            )}
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {activityTab === "thesis" && !mirrorThesisLocked && (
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

                    {/* Scrollable Panel Body */}
                    <div className="flex-1 min-h-0 overflow-auto">
                      {/* Thesis Locked Blank Dark Screen With Padlock Icon */}
                      {activityTab === "thesis" && mirrorThesisLocked ? (
                        <div
                          data-testid="thesis-locked-screen"
                          className="flex min-h-[260px] flex-col items-center justify-center bg-[#07090D] p-8"
                        >
                          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-slate-800 bg-[#0D1118]">
                            <Lock className="h-8 w-8 text-slate-300" />
                          </div>
                        </div>
                      ) : (
                        <div className={activityTab === "holders" ? "min-w-full w-max pr-4 pb-4 pt-1" : "p-4"}>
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
                            {visibleTheses.map((th) => {
                              const authorTrader = marketTraders.find(
                                (t) =>
                                  t.id === th.userId ||
                                  t.handle.toLowerCase() === th.handle.toLowerCase(),
                              );
                              return (
                                <div
                                  key={th.id}
                                  className="rounded-lg border border-slate-800/80 bg-[#0B0E14] p-3 text-xs"
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                      <UserProfileAvatar
                                        avatarId={authorTrader?.avatarId ?? "default-pink"}
                                        name={th.handle}
                                        size={22}
                                      />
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
                              );
                            })}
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
                              {visibleSwaps.slice(0, 15).map((sw) => {
                                const tr = marketTraders.find(
                                  (t) =>
                                    t.id === sw.userId ||
                                    t.handle.toLowerCase() === sw.handle.toLowerCase(),
                                );
                                return (
                                  <tr key={sw.id}>
                                    <td className="py-2">
                                      <div className="flex items-center gap-2 text-slate-200">
                                        <UserProfileAvatar
                                          avatarId={tr?.avatarId ?? "default-pink"}
                                          name={sw.handle}
                                          size={20}
                                        />
                                        <span>@{sw.handle || "trader"}</span>
                                      </div>
                                    </td>
                                    <td className="py-2 font-medium text-slate-100">
                                      {sw.symbol}
                                    </td>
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
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}

                      {activityTab === "holders" && (
                        <div className="w-full">
                          <table className="w-full min-w-max border-collapse text-xs">
                            <thead className="sticky top-0 z-20 bg-[#0D1118]">
                              <tr className="border-b border-slate-800/80 text-[11px] text-slate-400">
                                <th className="sticky left-0 z-30 bg-[#0D1118] py-2 pl-4 pr-4 text-left font-medium shadow-[6px_0_12px_-6px_rgba(0,0,0,0.85)]">
                                  Trader
                                </th>
                                <th className="py-2 pl-2 pr-4 text-left font-medium whitespace-nowrap">
                                  Position
                                </th>
                                <th className="py-2 pr-4 text-left font-medium whitespace-nowrap">
                                  PnL
                                </th>
                                <th className="py-2 pr-4 text-left font-medium whitespace-nowrap">
                                  Avg. entry
                                </th>
                                <th className="py-2 pr-2 text-left font-medium whitespace-nowrap">
                                  Thesis
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-800/60 tabular-nums">
                              {tokenHolders.map((h) => {
                                const pnlUp = h.pnlUsd >= 0;
                                return (
                                  <tr
                                    key={h.id}
                                    onClick={() => openHolderReplay(h)}
                                    role="button"
                                    tabIndex={0}
                                    onKeyDown={(e) => {
                                      if (e.key === "Enter") openHolderReplay(h);
                                    }}
                                    className="group cursor-pointer transition hover:bg-slate-800/45"
                                  >
                                    <td className="sticky left-0 z-10 bg-[#0D1118] py-2.5 pl-4 pr-4 whitespace-nowrap shadow-[6px_0_12px_-6px_rgba(0,0,0,0.85)] transition group-hover:bg-[#161D2B]">
                                      <div className="flex items-center gap-2.5">
                                        <UserProfileAvatar
                                          avatarId={h.trader.avatarId}
                                          name={h.trader.name}
                                          size={30}
                                          className="shrink-0 ring-1 ring-white/10"
                                        />
                                        <div className="min-w-0">
                                          <div className="flex items-center gap-1">
                                            <span className="font-semibold text-white">
                                              {h.trader.name}
                                            </span>
                                            {h.trader.verified && (
                                              <BadgeCheck className="h-3 w-3 shrink-0 text-sky-400" />
                                            )}
                                          </div>
                                          <div className="flex items-center gap-1 text-[10px] text-slate-400">
                                            <Clock className="h-2.5 w-2.5" />
                                            <span>{h.trader.avgHoldLabel}</span>
                                          </div>
                                        </div>
                                      </div>
                                    </td>
                                    <td className="py-2.5 pl-2 pr-4 whitespace-nowrap">
                                      <div className="font-semibold text-slate-100">
                                        {formatExactUsd(h.positionUsd)}
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        {formatCompactCount(h.tokenUnits)} {selected.symbol}
                                      </div>
                                    </td>
                                    <td className="py-2.5 pr-4 whitespace-nowrap">
                                      <div
                                        className={`font-semibold ${
                                          pnlUp ? "text-emerald-400" : "text-rose-400"
                                        }`}
                                      >
                                        {pnlUp ? "+" : ""}
                                        {formatExactUsd(h.pnlUsd)}
                                      </div>
                                      <div
                                        className={`text-[10px] font-medium ${
                                          pnlUp ? "text-emerald-400" : "text-rose-400"
                                        }`}
                                      >
                                        {pnlUp ? "▲ " : "▼ "}
                                        {Math.abs(h.roiPct).toFixed(2)}%
                                      </div>
                                    </td>
                                    <td className="py-2.5 pr-4 whitespace-nowrap">
                                      <div className="font-semibold text-slate-100">
                                        {formatCompactUsd(h.avgEntryMcap)} MC
                                      </div>
                                      <div className="text-[10px] text-slate-400">
                                        {formatSpotPrice(h.avgEntryPrice)}
                                      </div>
                                    </td>
                                    <td className="py-2.5 pr-2 whitespace-nowrap">
                                      {mirrorThesisLocked ? (
                                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                          <Lock className="h-3 w-3" /> Locked
                                        </span>
                                      ) : (
                                        <div className="flex items-center gap-3">
                                          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] text-slate-400">
                                            <Heart className="h-3 w-3" /> {h.thesisLikes}
                                          </span>
                                          <span className="text-[11px] text-slate-300">
                                            {h.thesisSnippet}
                                          </span>
                                        </div>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      )}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-12 text-center text-sm text-slate-400">
                No active markets available yet. Add a market in Admin → {mirrorMarketName}.
              </div>
            )}
          </section>

          {/* RIGHT PANEL — Position Replay Sidebar OR Leaderboard Send Card OR Order Ticket */}
          <aside className="flex min-h-0 flex-col divide-y divide-slate-800/80 overflow-y-auto bg-[#0D1118] h-full">
            {showingReplayView && activeReplayHolder && selected ? (
              <div className="flex flex-1 flex-col divide-y divide-slate-800/80">
                {/* Quick Buy / Sell Action Buttons */}
                <div className="space-y-3 p-4">
                  <div className="grid grid-cols-2 gap-2">
                    <Button
                      size="sm"
                      onClick={() => handleOrder("buy")}
                      className="h-9 bg-emerald-600/35 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500 hover:text-slate-950 font-semibold"
                    >
                      Buy
                    </Button>
                    <Button
                      size="sm"
                      onClick={() => handleOrder("sell")}
                      className="h-9 bg-rose-600/35 border border-rose-500/40 text-rose-300 hover:bg-rose-500 hover:text-white font-semibold"
                    >
                      Sell
                    </Button>
                  </div>

                  {/* Holder Position Summary Card */}
                  <div className="rounded-xl border border-slate-800 bg-[#0B0E14] p-3.5 space-y-2.5 tabular-nums">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-[Space_Grotesk] text-lg font-bold text-white">
                          {formatExactUsd(activeReplayHolder.positionUsd)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {formatCompactCount(activeReplayHolder.tokenUnits)} {selected.symbol}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={`text-xs font-semibold ${
                            activeReplayHolder.pnlUsd >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {activeReplayHolder.pnlUsd >= 0 ? "+" : ""}
                          {formatExactUsd(activeReplayHolder.pnlUsd)}
                        </div>
                        <div
                          className={`text-[11px] font-medium ${
                            activeReplayHolder.roiPct >= 0 ? "text-emerald-400" : "text-rose-400"
                          }`}
                        >
                          {activeReplayHolder.roiPct >= 0 ? "▲ " : "▼ "}
                          {Math.abs(activeReplayHolder.roiPct).toFixed(2)}%
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-800/80 pt-2 text-[11px]">
                      <div>
                        <span className="text-slate-500">Avg. entry </span>
                        <span className="font-semibold text-white">
                          {formatCompactUsd(activeReplayHolder.avgEntryMcap)} MC
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-500">Invested </span>
                        <span className="font-semibold text-white">
                          {formatExactUsd(activeReplayHolder.investedUsd)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Paginated Transactions (N) */}
                <div className="flex flex-1 flex-col justify-between p-4">
                  <div>
                    <div className="mb-2.5 flex items-center justify-between text-xs">
                      <span className="font-semibold text-white">
                        Transactions ({activeReplayHolder.transactions.length})
                      </span>
                      <span className="text-[11px] text-slate-400">Min size</span>
                    </div>

                    <div className="space-y-2.5">
                      {pagedTransactions.map((tx) => (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between gap-2 text-xs tabular-nums"
                        >
                          <div>
                            <span
                              className={`inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                                tx.side === "buy"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {tx.side === "buy" ? "Buy" : "Sell"}
                            </span>
                            <div className="mt-0.5 text-[10px] text-slate-500">
                              {tx.dateLabel}
                            </div>
                          </div>
                          <div className="text-right">
                            <div
                              className={`font-semibold ${
                                tx.side === "buy" ? "text-emerald-400" : "text-rose-400"
                              }`}
                            >
                              {tx.side === "buy" ? "+" : "-"}
                              {formatExactUsd(tx.usdAmount)}
                            </div>
                            <div className="text-[10px] text-slate-400">
                              {formatCompactCount(tx.tokensAmount)} at{" "}
                              {formatCompactUsd(tx.mcapAtFill)} MC
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Pagination Footer (< 1 2 3 4 >) */}
                  <div className="mt-4 flex items-center justify-center gap-1.5 border-t border-slate-800/80 pt-3 text-xs tabular-nums">
                    <button
                      type="button"
                      disabled={clampedTxPage <= 1}
                      onClick={() => setReplayTxPage((p) => Math.max(1, p - 1))}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                    >
                      <ChevronLeft className="h-3.5 w-3.5" />
                    </button>
                    {Array.from({ length: totalTxPages }, (_, idx) => idx + 1).map((pg) => (
                      <button
                        key={pg}
                        type="button"
                        onClick={() => setReplayTxPage(pg)}
                        className={`h-7 w-7 rounded font-medium transition ${
                          clampedTxPage === pg
                            ? "bg-slate-800 text-white"
                            : "text-slate-400 hover:text-white"
                        }`}
                      >
                        {pg}
                      </button>
                    ))}
                    <button
                      type="button"
                      disabled={clampedTxPage >= totalTxPages}
                      onClick={() => setReplayTxPage((p) => Math.min(totalTxPages, p + 1))}
                      className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                    >
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ) : showingLeaderboardView && selectedTrader ? (
              <>
                <div className="space-y-3 p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">Send</span>
                    <div className="inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-[#0B0E14] px-2.5 py-1 text-xs">
                      <UserProfileAvatar
                        avatarId={selectedTrader.avatarId}
                        name={selectedTrader.name}
                        size={18}
                      />
                      <span className="font-medium text-slate-200">
                        {selectedTrader.name}
                      </span>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-800 bg-[#0B0E14] p-3">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-2xl font-bold text-slate-400">$</span>
                      <Input
                        type="number"
                        min={1}
                        step="any"
                        value={sendAmount}
                        onChange={(e) => setSendAmount(e.target.value)}
                        placeholder="Enter amount"
                        className="h-9 border-0 bg-transparent text-right font-mono text-lg font-bold text-white focus-visible:ring-0"
                      />
                    </div>
                    <div className="mt-2 grid grid-cols-4 gap-1.5">
                      {[10, 50, 100, 500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSendAmount(String(v))}
                          className="rounded border border-slate-800 bg-[#0F131C] py-1 text-[11px] font-medium text-slate-300 hover:border-slate-700 hover:text-white"
                        >
                          ${v}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between rounded-lg border border-slate-800 bg-[#0B0E14] px-3 py-2 text-xs tabular-nums">
                    <span className="font-medium text-slate-200">$ Cash</span>
                    <span className="text-slate-400">{fmtUsd(wallet.balance)}</span>
                  </div>

                  <div className="space-y-1">
                    <textarea
                      value={sendNote}
                      onChange={(e) => setSendNote(e.target.value.slice(0, 200))}
                      placeholder="Add a note"
                      rows={3}
                      className="w-full resize-none rounded-lg border border-slate-800 bg-[#0B0E14] p-2.5 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500/50 focus:outline-none"
                    />
                    <div className="text-right text-[10px] tabular-nums text-slate-500">
                      {sendNote.length}/200
                    </div>
                  </div>

                  <Button
                    className="h-10 w-full whitespace-nowrap bg-emerald-500 font-semibold text-slate-950 hover:bg-emerald-400"
                    onClick={handleTipTrader}
                  >
                    Send
                  </Button>
                </div>

                {selectedTrader.topTrades[0] && (
                  <div className="space-y-2.5 p-4">
                    <div className="text-xs font-semibold text-white">
                      Mirror Top Position
                    </div>
                    <div className="rounded-lg border border-slate-800 bg-[#0B0E14] p-3 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-white">
                          <TokenSymbolIcon symbol={selectedTrader.topTrades[0].symbol} size={16} />
                          {selectedTrader.topTrades[0].symbol}
                        </span>
                        <span className="font-semibold text-emerald-400 tabular-nums">
                          +{selectedTrader.topTrades[0].roiPct.toFixed(1)}%
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Open live chart &amp; trade {selectedTrader.topTrades[0].symbol} directly.
                      </p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2.5 h-8 w-full border-slate-700 bg-slate-900 text-xs text-slate-100 hover:bg-slate-800"
                        onClick={() => jumpToMarket(selectedTrader.topTrades[0]!.marketId)}
                      >
                        Trade {selectedTrader.topTrades[0].symbol}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* Trade Ticket */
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
                  onClick={() => handleOrder()}
                >
                  {orderSide === "buy" ? "Buy" : "Sell"} {selected?.symbol ?? "Asset"}
                </Button>
              </div>
            )}

            {/* Your Positions */}
            {!showingReplayView && (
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

                <div className="max-h-[200px] space-y-2 overflow-y-auto">
                  {filteredPositions.length === 0 ? (
                    <div className="rounded-lg border border-slate-800/70 bg-[#0B0E14] p-4 text-center text-[11px] text-slate-500">
                      No {posStatusFilter} positions yet.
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
                              <TokenSymbolIcon symbol={pos.symbol} size={14} />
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
                              className={pnl >= 0 ? "text-emerald-400" : "text-rose-400"}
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
            )}

            {/* About Active Asset */}
            {!showingReplayView && !showingLeaderboardView && selected && (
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

        {/* Bottom Live Ticker, Links & Inline Users Trades Control */}
        <div
          className={`flex shrink-0 flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 bg-[#0F131C] text-[11px] text-slate-400 ${
            compactLandscape ? "px-2.5 py-1" : "px-4 py-1.5"
          }`}
        >
          <div className="flex flex-wrap items-center gap-4 tabular-nums">
            {activeMarkets.slice(0, 6).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => jumpToMarket(m.id)}
                className="inline-flex items-center gap-1.5 hover:text-white"
              >
                <TokenSymbolIcon symbol={m.symbol} size={15} />
                <span className="font-semibold text-slate-200">{m.symbol}</span>
                <span>{formatSpotPrice(m.price)}</span>
                <span
                  className={
                    safeNum(m.pct24h) >= 0 ? "text-emerald-400" : "text-rose-400"
                  }
                >
                  {safeNum(m.pct24h) >= 0 ? "+" : ""}
                  {safeNum(m.pct24h).toFixed(1)}%
                </span>
              </button>
            ))}
          </div>

          <div className="relative flex flex-wrap items-center gap-2.5">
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

            <span className="mx-0.5 text-slate-700">|</span>

            {!cornerHidden && cornerTradesOpen && (
              <div className="absolute bottom-full right-0 z-50 mb-2 w-[340px] max-w-[calc(100vw-2rem)] rounded-xl border border-slate-800 bg-[#0F131C]/95 shadow-2xl backdrop-blur-md">
                <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 px-3 py-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-white">
                    <Activity className="h-3.5 w-3.5 text-emerald-400" />
                    <span>Users Trades ({cornerUserTrades.length})</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setCornerTradesOpen(false);
                        setCornerHidden(true);
                      }}
                      className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[10px] text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Hide Users Trades button"
                    >
                      <EyeOff className="h-3 w-3" />
                      Hide
                    </button>
                    <button
                      type="button"
                      onClick={() => setCornerTradesOpen(false)}
                      className="rounded p-0.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                      title="Close panel"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-[280px] divide-y divide-slate-800/60 overflow-y-auto">
                  {cornerUserTrades.map((ut) => (
                    <button
                      key={ut.id}
                      type="button"
                      onClick={() => {
                        const mkt = activeMarkets.find((m) => m.id === ut.marketId);
                        const tr = marketTraders.find((t) => t.id === ut.traderId) ?? marketTraders[0];
                        if (mkt && tr) {
                          setSelectedId(mkt.id);
                          const holdersList = buildTokenHolders(mkt, marketTraders, marketTheses);
                          const matchH = holdersList.find((h) => h.trader.id === tr.id) ?? holdersList[0];
                          if (matchH) {
                            setReplayHolderKey(matchH.id);
                            setReplayTxPage(1);
                          }
                        } else {
                          jumpToMarket(ut.marketId);
                        }
                        setCornerTradesOpen(false);
                      }}
                      className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-xs transition hover:bg-slate-800/50"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <UserProfileAvatar avatarId={ut.avatarId} name={ut.handle} size={24} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-white">@{ut.handle}</span>
                            <span
                              className={`rounded px-1 text-[9px] font-bold uppercase ${
                                ut.side === "buy"
                                  ? "bg-emerald-500/20 text-emerald-400"
                                  : "bg-rose-500/20 text-rose-400"
                              }`}
                            >
                              {ut.side}
                            </span>
                          </div>
                          <div className="flex items-center gap-1 text-[10px] text-slate-400">
                            <TokenSymbolIcon symbol={ut.symbol} size={11} />
                            <span>{ut.symbol}</span>
                            <span>· {ut.time}</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right tabular-nums">
                        <div className="font-semibold text-slate-100">
                          {formatExactUsd(ut.amountUsd)}
                        </div>
                        <div className="text-[10px] text-slate-400">
                          {formatSpotPrice(ut.price)}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {cornerHidden ? (
              <button
                type="button"
                onClick={() => setCornerHidden(false)}
                className="flex h-5 w-5 items-center justify-center rounded-full border border-slate-700/80 bg-[#0B0E14] text-slate-400 opacity-70 transition hover:opacity-100 hover:text-white"
                title="Show Users Trades button"
              >
                <Eye className="h-3 w-3" />
              </button>
            ) : (
              <div className="inline-flex items-center overflow-hidden rounded-full border border-slate-700/90 bg-[#0B0E14]">
                <button
                  type="button"
                  onClick={() => setCornerTradesOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-semibold text-slate-100 transition hover:bg-slate-800/80"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                  <span>{cornerTradesOpen ? "Close Trades" : "Users Trades"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setCornerTradesOpen(false);
                    setCornerHidden(true);
                  }}
                  className="border-l border-slate-800 px-1.5 py-0.5 text-slate-400 transition hover:bg-slate-800/80 hover:text-white"
                  title="Hide Users Trades button"
                >
                  <EyeOff className="h-3 w-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel={mirrorMarketName}
        reason={access.reason}
      />
    </div>
  );
}
