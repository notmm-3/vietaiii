import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { PurchaseDialog } from "@/components/purchase-dialog";
import {
  ActiveServicesCarousel,
  type CarouselServiceItem,
} from "@/components/active-services-carousel";
import {
  ServiceAccessDialog,
  ServiceRestrictedBanner,
} from "@/components/service-access-dialog";
import {
  ArrowUpRight,
  Copy,
  LayoutGrid,
  Plus,
  Search,
  TableProperties,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/copy-trading")({
  head: () => ({
    meta: [
      { title: "Copy Trading — VIET AI" },
      { name: "description", content: "Copy verified expert traders." },
      { property: "og:title", content: "Copy Trading — VIET AI" },
      {
        property: "og:description",
        content:
          "Manage your copy trading positions and view trader profiles on VietAi.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: CopyTrading,
});

type SortBy = "roi" | "winRate" | "minEntry" | "copiers";
type ViewMode = "grid" | "table";

function buildEquityPoints(
  id: string,
  roi: number,
  winRate: number,
  months: number,
) {
  let seed = 0;
  for (let i = 0; i < id.length; i++) seed = (seed * 31 + id.charCodeAt(i)) % 997;
  const steps = 14;
  const pts: { x: number; y: number }[] = [];
  const volatility = Math.max(0.06, (100 - winRate) / 220);
  let val = 100;
  const targetEnd = 100 + Math.max(8, Math.min(roi, 240)) * 0.45;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const base = 100 + (targetEnd - 100) * Math.pow(t, 0.92);
    const wave =
      i === 0 || i === steps
        ? 0
        : Math.sin(i * 1.45 + seed + months) * (targetEnd - 100) * volatility;
    val = Math.max(96, base + wave);
    pts.push({ x: t * 240, y: val });
  }
  const minY = Math.min(...pts.map((p) => p.y));
  const maxY = Math.max(...pts.map((p) => p.y), minY + 1);
  return pts.map((p) => ({
    x: Number(p.x.toFixed(1)),
    y: Number((46 - ((p.y - minY) / (maxY - minY)) * 36).toFixed(1)),
  }));
}

function CopyTrading() {
  const user = useStore((s) => s.currentUser())!;
  const allTraders = useStore((s) => s.traders);
  const allPositions = useStore((s) => s.copyPositions);
  const stopCopy = useStore((s) => s.stopCopy);
  const canAccessService = useStore((s) => s.canAccessService);
  const serviceLockStatus = useStore((s) => s.serviceLockStatus);
  const minDays = useStore((s) => s.settings.serviceMinDays?.copyTrading ?? 0);
  const access = canAccessService("copyTrading", user.id);

  const [restrictedOpen, setRestrictedOpen] = useState(false);
  const [strategyFilter, setStrategyFilter] = useState<string>("All");
  const [sortBy, setSortBy] = useState<SortBy>("roi");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [query, setQuery] = useState("");
  const [dialogTrader, setDialogTrader] = useState<any | null>(null);
  const [dialogAmt, setDialogAmt] = useState<number>(500);

  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const traders = useMemo(
    () => allTraders.filter((t) => t.active),
    [allTraders],
  );
  const positions = useMemo(
    () => allPositions.filter((p) => p.userId === user.id),
    [allPositions, user.id],
  );
  const active = useMemo(
    () => positions.filter((p) => p.active),
    [positions],
  );

  const invested = active.reduce((a, p) => a + p.invested, 0);
  const value = active.reduce((a, p) => a + p.currentValue, 0);
  const pnl = value - invested;

  const strategies = useMemo(() => {
    const uniq = Array.from(
      new Set(traders.map((t) => t.strategy).filter(Boolean)),
    );
    return ["All", ...uniq.slice(0, 6)];
  }, [traders]);

  const filteredTraders = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = traders.filter((t) => {
      if (strategyFilter !== "All" && t.strategy !== strategyFilter) return false;
      if (!q) return true;
      return (
        t.name.toLowerCase().includes(q) ||
        t.strategy.toLowerCase().includes(q) ||
        (t.description ?? "").toLowerCase().includes(q)
      );
    });
    return [...list].sort((a, b) => {
      if (sortBy === "roi") return b.roi - a.roi;
      if (sortBy === "winRate") return b.winRate - a.winRate;
      if (sortBy === "minEntry")
        return (a.minInvestment ?? 100) - (b.minInvestment ?? 100);
      const aCopiers = a.followers ?? 2400 + a.months * 137;
      const bCopiers = b.followers ?? 2400 + b.months * 137;
      return bCopiers - aCopiers;
    });
  }, [traders, strategyFilter, query, sortBy]);

  const carouselItems: CarouselServiceItem[] = active.map((pos) => {
    const trader = allTraders.find((t) => t.id === pos.traderId);
    const lock = serviceLockStatus("copyTrading", pos.startedAt);
    const posPnl = pos.currentValue - pos.invested;
    const progressPct =
      lock.minDays > 0
        ? Math.min(100, (lock.elapsedDays / lock.minDays) * 100)
        : undefined;
    return {
      id: pos.id,
      title: trader?.name ?? "Copied Trader",
      subtitle: `${trader?.strategy ?? "Strategy"} · Started ${new Date(
        pos.startedAt,
      ).toLocaleDateString()}`,
      invested: pos.invested,
      profitLabel: "Net P&L",
      profit: posPnl,
      secondaryLabel: "Current position value",
      secondaryValue: pos.currentValue,
      paused: pos.paused,
      progressPct,
      progressCaption:
        lock.minDays > 0 ? `Minimum hold (${lock.minDays}d)` : undefined,
      lockStatus: lock,
      stopLabel: "Stop Copying",
    };
  });

  const handleStopPosition = (posId: string) => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    const res = stopCopy(posId);
    if (res.forfeited && res.forfeitedProfit > 0) {
      toast.warning(
        `Stopped before lock completion — ${fmtUsd(res.forfeitedProfit)} profit forfeited, ${fmtUsd(res.returned)} principal returned.`,
      );
    } else {
      toast.success(
        `Copy position closed · ${fmtUsd(res.returned)} returned to balance`,
      );
    }
  };

  const openCopyModal = (trader: any) => {
    if (!access.allowed) {
      setRestrictedOpen(true);
      return;
    }
    setDialogTrader(trader);
    setDialogAmt(Math.max(500, trader.minInvestment ?? 500));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-[Space_Grotesk] text-2xl font-bold tracking-tight md:text-3xl">
            Copy Trading Desk
          </h1>
          <p className="text-sm text-muted-foreground">
            Mirror verified quantitative desks with live equity tracking
            {minDays > 0 ? ` · ${minDays}-day minimum profit lock` : ""}.
          </p>
        </div>
        <div className="text-xs font-medium tabular-nums text-muted-foreground">
          {traders.length} verified strategists · {active.length} active
          allocations
        </div>
      </div>

      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="Copy Trading"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}

      {/* Portfolio Allocation KPI Row */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Active Copies" value={String(active.length)} />
        <Stat label="Capital Allocated" value={fmtUsd(invested)} />
        <Stat label="Current Equity" value={fmtUsd(value)} />
        <Stat
          label="Net P&L"
          value={`${pnl >= 0 ? "+" : ""}${fmtUsd(pnl)}`}
          tone={pnl >= 0 ? "success" : "destructive"}
        />
      </div>

      {/* Top Horizontal Slide Carousel for Active Positions */}
      <ActiveServicesCarousel
        heading="Active Copy Systems"
        subheading="Swipe or drag horizontally to inspect live allocations or stop any position."
        items={carouselItems}
        onStop={handleStopPosition}
      />

      {/* Desk Directory Controls */}
      <div className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1 rounded-lg border border-border/60 bg-card/70 p-1">
            {strategies.map((s) => {
              const isSelected = strategyFilter === s;
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => setStrategyFilter(s)}
                  className={`whitespace-nowrap rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    isSelected
                      ? "bg-primary text-primary-foreground shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {s}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-56 sm:flex-none">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search strategist..."
                className="h-9 pl-8 text-xs"
              />
            </div>

            <Select
              value={sortBy}
              onValueChange={(v) => setSortBy(v as SortBy)}
            >
              <SelectTrigger className="h-9 w-[150px] text-xs">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="roi">Highest ROI</SelectItem>
                <SelectItem value="winRate">Top Win Rate</SelectItem>
                <SelectItem value="minEntry">Lowest Min Entry</SelectItem>
                <SelectItem value="copiers">Most Copiers</SelectItem>
              </SelectContent>
            </Select>

            <div className="flex items-center rounded-lg border border-border/60 bg-card/70 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                aria-label="Card grid view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "grid"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode("table")}
                aria-label="Desk table view"
                className={`rounded-md p-1.5 transition-colors ${
                  viewMode === "table"
                    ? "bg-muted text-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <TableProperties className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Empty State */}
        {filteredTraders.length === 0 ? (
          <Card className="border border-border/60 bg-card/80 p-10 text-center">
            <div className="font-[Space_Grotesk] text-base font-semibold">
              No strategists match this filter
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Clear your search query or select All strategies to inspect the
              full desk roster.
            </p>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => {
                setStrategyFilter("All");
                setQuery("");
              }}
            >
              Reset Filters
            </Button>
          </Card>
        ) : viewMode === "grid" ? (
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {filteredTraders.map((t) => {
              const myPos = active.filter((p) => p.traderId === t.id);
              return (
                <TraderDeskCard
                  key={t.id}
                  trader={t}
                  positions={myPos}
                  onCopy={() => openCopyModal(t)}
                />
              );
            })}
          </div>
        ) : (
          <Card className="overflow-hidden border border-border/60 bg-card/85">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/60 bg-muted/30 text-[11px] font-medium text-muted-foreground">
                    <th className="px-4 py-3 text-left">Strategist</th>
                    <th className="px-4 py-3 text-left">Strategy</th>
                    <th className="px-4 py-3 text-right">Total ROI</th>
                    <th className="px-4 py-3 text-right">Est. Monthly</th>
                    <th className="px-4 py-3 text-right">Win Rate</th>
                    <th className="px-4 py-3 text-right">Min Entry</th>
                    <th className="px-4 py-3 text-right">Copiers</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {filteredTraders.map((t) => {
                    const myPos = active.filter((p) => p.traderId === t.id);
                    const myInvested = myPos.reduce((s, p) => s + p.invested, 0);
                    const estMonthly = t.roi / Math.max(1, t.months);
                    const copiers = t.followers ?? 2400 + t.months * 137;
                    return (
                      <tr
                        key={t.id}
                        className="transition-colors hover:bg-muted/25"
                      >
                        <td className="px-4 py-3">
                          <div className="font-medium text-foreground">
                            {t.name}
                          </div>
                          <div className="text-xs text-muted-foreground tabular-nums">
                            {t.months}m track record
                            {myInvested > 0
                              ? ` · Copying ${fmtUsd(myInvested)}`
                              : ""}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs text-muted-foreground">
                          {t.strategy}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold tabular-nums text-success">
                          +{t.roi.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-foreground">
                          +{estMonthly.toFixed(1)}%
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {t.winRate}%
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums">
                          {fmtUsd(t.minInvestment ?? 100, 0)}
                        </td>
                        <td className="px-4 py-3 text-right tabular-nums text-muted-foreground">
                          {copiers.toLocaleString()}
                        </td>
                        <td className="px-4 py-3 text-right">
                          <Button
                            size="sm"
                            variant={myInvested > 0 ? "outline" : "default"}
                            className={
                              myInvested > 0
                                ? "whitespace-nowrap"
                                : "gradient-primary text-primary-foreground whitespace-nowrap"
                            }
                            onClick={() => openCopyModal(t)}
                          >
                            {myInvested > 0 ? "Add Capital" : "Copy"}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
      </div>

      {dialogTrader && (
        <PurchaseDialog
          open={Boolean(dialogTrader)}
          onOpenChange={(v) => {
            if (!v) setDialogTrader(null);
          }}
          icon={<Copy className="h-5 w-5" />}
          title={`Copy ${dialogTrader.name}`}
          subtitle={`${dialogTrader.strategy} · ${dialogTrader.winRate}% win rate`}
          amountLabel="Copy Amount"
          amountSuffix="USD"
          amount={dialogAmt}
          onAmountChange={setDialogAmt}
          note={
            minDays > 0
              ? `Active positions require ${minDays} day(s) before profits can be withdrawn without forfeiture.`
              : "Funds mirror the strategist's allocations proportionally."
          }
          rows={[
            {
              label: "Trader ROI",
              value: `+${dialogTrader.roi.toFixed(1)}%`,
              tone: "success",
            },
            {
              label: "Projected return",
              value: `+${fmtUsd((dialogAmt * dialogTrader.roi) / 100)}`,
              tone: "success",
            },
            {
              label: "Track record",
              value: `${dialogTrader.months} months`,
            },
            ...(minDays > 0
              ? [
                  {
                    label: "Profit lock period",
                    value: `${minDays} days`,
                    tone: "warning" as const,
                  },
                ]
              : []),
            {
              label: "Performance fee",
              value: "10% of profit",
              tone: "warning",
            },
          ]}
          confirmLabel="Start Copying"
          onConfirm={() => {
            const r = useStore
              .getState()
              .startCopy(dialogTrader.id, Number(dialogAmt));
            if (!r.ok) {
              toast.error(r.error!);
              return;
            }
            toast.success(`Copying ${dialogTrader.name} started`);
            setDialogTrader(null);
          }}
        />
      )}

      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel="Copy Trading"
        reason={access.reason}
      />
    </div>
  );
}

function Stat({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: "success" | "destructive";
}) {
  return (
    <Card className="border border-border/60 bg-card/85 p-4">
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div
        className={`mt-1.5 font-[Space_Grotesk] text-2xl font-bold tabular-nums ${
          tone === "success"
            ? "text-success"
            : tone === "destructive"
              ? "text-destructive"
              : ""
        }`}
      >
        {value}
      </div>
    </Card>
  );
}

function TraderDeskCard({
  trader,
  positions,
  onCopy,
}: {
  trader: any;
  positions: any[];
  onCopy: () => void;
}) {
  const initials = trader.name
    .split(" ")
    .map((x: string) => x[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const totalInvested = positions.reduce((s, p) => s + p.invested, 0);
  const totalValue = positions.reduce((s, p) => s + p.currentValue, 0);
  const copiers = trader.followers ?? 2400 + trader.months * 137;
  const estMonthly = trader.roi / Math.max(1, trader.months);

  const curvePts = useMemo(
    () =>
      buildEquityPoints(
        String(trader.id),
        Number(trader.roi),
        Number(trader.winRate),
        Number(trader.months),
      ),
    [trader.id, trader.roi, trader.winRate, trader.months],
  );
  const polyline = curvePts.map((p) => `${p.x},${p.y}`).join(" ");
  const areaPath = `M 0,52 L ${curvePts
    .map((p) => `${p.x},${p.y}`)
    .join(" L ")} L 240,52 Z`;
  const gradId = `eq-${String(trader.id).replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const lastPt = curvePts[curvePts.length - 1] ?? { x: 240, y: 12 };

  return (
    <Card className="flex flex-col justify-between border border-border/60 bg-card/85 p-5 transition-colors hover:border-primary/40">
      <div>
        {/* Strategist Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border/70 bg-muted/40 font-[Space_Grotesk] text-xs font-bold tracking-wide text-foreground">
              {initials}
            </div>
            <div className="min-w-0">
              <div className="truncate font-[Space_Grotesk] text-base font-semibold leading-tight text-foreground">
                {trader.name}
              </div>
              <div className="mt-0.5 truncate text-xs text-muted-foreground">
                {trader.strategy} · {trader.months}m track record
              </div>
            </div>
          </div>

          <div className="shrink-0 text-right">
            <div className="font-[Space_Grotesk] text-lg font-bold tabular-nums text-success">
              +{trader.roi.toFixed(1)}%
            </div>
            <div className="text-[11px] text-muted-foreground">Total ROI</div>
          </div>
        </div>

        {/* Performance Sparkline */}
        <div className="mt-4">
          <svg
            viewBox="0 0 240 54"
            className="h-14 w-full overflow-visible"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--success)" stopOpacity="0.22" />
                <stop offset="100%" stopColor="var(--success)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line
              x1="0"
              y1="48"
              x2="240"
              y2="48"
              stroke="var(--border)"
              strokeDasharray="2 3"
              strokeWidth="1"
            />
            <path d={areaPath} fill={`url(#${gradId})`} />
            <polyline
              fill="none"
              stroke="var(--success)"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={polyline}
            />
            <circle cx={lastPt.x} cy={lastPt.y} r="2.75" fill="var(--success)" />
          </svg>
        </div>

        {trader.description && (
          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
            {trader.description}
          </p>
        )}

        {/* 4-column Desk Stats */}
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border/50 pt-3 text-xs">
          <div>
            <div className="text-[11px] text-muted-foreground">Win Rate</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              {trader.winRate}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Est. / mo</div>
            <div className="mt-0.5 font-semibold tabular-nums text-success">
              +{estMonthly.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-[11px] text-muted-foreground">Min Entry</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              {fmtUsd(trader.minInvestment ?? 100, 0)}
            </div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-muted-foreground">Copiers</div>
            <div className="mt-0.5 font-semibold tabular-nums">
              {copiers.toLocaleString()}
            </div>
          </div>
        </div>
      </div>

      {/* Footer CTA / Live Copy Status */}
      <div className="mt-4 border-t border-border/50 pt-3">
        {totalInvested > 0 ? (
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0 text-xs">
              <div className="font-medium text-success tabular-nums">
                Copying · {fmtUsd(totalInvested)}
              </div>
              <div className="truncate text-[11px] text-muted-foreground tabular-nums">
                Current equity {fmtUsd(totalValue)}
              </div>
            </div>
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="shrink-0 whitespace-nowrap"
              onClick={onCopy}
            >
              <Plus className="mr-1 h-3.5 w-3.5" />
              Add Capital
            </Button>
          </div>
        ) : (
          <Button
            type="button"
            size="sm"
            className="w-full gradient-primary text-primary-foreground whitespace-nowrap"
            onClick={onCopy}
          >
            Copy Strategist <ArrowUpRight className="ml-1.5 h-3.5 w-3.5" />
          </Button>
        )}
      </div>
    </Card>
  );
}