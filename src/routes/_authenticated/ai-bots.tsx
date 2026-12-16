import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useStore, type Bot } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { toast } from "sonner";
import { PurchaseDialog } from "@/components/purchase-dialog";
import { ActiveServicesCarousel, type CarouselServiceItem } from "@/components/active-services-carousel";
import { ServiceAccessDialog, ServiceRestrictedBanner } from "@/components/service-access-dialog";
import {
  Activity,
  ArrowUpRight,
  Bot as BotIcon,
  Clock,
  Cpu,
  Search,
  ShieldCheck,
  TrendingUp,
  Users,
  Zap,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/ai-bots")({
  head: () => ({ meta: [
    { title: "AI Trading Bots — VIET AI" },
    { name: "description", content: "Activate AI-driven trading bots and let them earn for you." },
    { property: "og:title", content: "AI Trading Bots — VIET AI" },
    { property: "og:description", content: "Activate AI-driven trading bots on VIET AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

type RiskFilter = "all" | "low" | "medium" | "high";

function Page() {
  const allBots = useStore((s) => s.bots);
  const user = useStore((s) => s.currentUser())!;
  const allActivations = useStore((s) => s.botActivations);
  const activateBot = useStore((s) => s.activateBot);
  const deactivateBot = useStore((s) => s.deactivateBot);
  const canAccessService = useStore((s) => s.canAccessService);
  const serviceLockStatus = useStore((s) => s.serviceLockStatus);
  const access = canAccessService("aiBots", user.id);

  const [riskFilter, setRiskFilter] = useState<RiskFilter>("all");
  const [query, setQuery] = useState("");
  const [restrictedOpen, setRestrictedOpen] = useState(false);
  useEffect(() => {
    if (!access.allowed) setRestrictedOpen(true);
  }, [access.allowed]);

  const bots = useMemo(() => allBots.filter((b) => b.active), [allBots]);
  const activeActivations = useMemo(
    () => allActivations.filter((a) => a.userId === user.id && a.active),
    [allActivations, user.id],
  );

  const totalInvested = useMemo(
    () => activeActivations.reduce((sum, a) => sum + a.invested, 0),
    [activeActivations],
  );
  const totalEarnings = useMemo(
    () => activeActivations.reduce((sum, a) => sum + a.earnings, 0),
    [activeActivations],
  );

  const filteredBots = useMemo(() => {
    const q = query.trim().toLowerCase();
    return bots.filter((b) => {
      if (riskFilter !== "all" && b.risk !== riskFilter) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.description.toLowerCase().includes(q);
    });
  }, [bots, riskFilter, query]);

  const riskCounts = useMemo(
    () => ({
      all: bots.length,
      low: bots.filter((b) => b.risk === "low").length,
      medium: bots.filter((b) => b.risk === "medium").length,
      high: bots.filter((b) => b.risk === "high").length,
    }),
    [bots],
  );

  const carouselItems: CarouselServiceItem[] = activeActivations.map((a) => {
    const bot = allBots.find((b) => b.id === a.botId);
    const targetProfit = bot ? (a.invested * bot.roi) / 100 : 0;
    const progressPct = targetProfit > 0 ? Math.min(100, Math.round((a.earnings / targetProfit) * 100)) : 0;
    return {
      id: a.id,
      title: bot?.name ?? "Trading Bot",
      subtitle: `Started ${new Date(a.activatedAt).toLocaleDateString()}${bot ? ` · ${bot.roi}% / ${bot.durationDays}d` : ""}`,
      invested: a.invested,
      profitLabel: "Earnings",
      profit: a.earnings,
      paused: a.paused,
      progressPct: targetProfit > 0 ? progressPct : undefined,
      progressCaption: targetProfit > 0 ? `Cycle target (${fmtUsd(targetProfit)})` : undefined,
      lockStatus: serviceLockStatus("aiBots", a.activatedAt),
      stopLabel: "Stop & Withdraw",
    };
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <div className="mb-1.5 inline-flex items-center gap-2 rounded-md border border-primary/25 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-primary">
            <Cpu className="h-3.5 w-3.5" /> Automated Execution Engines
          </div>
          <h1 className="font-[Space_Grotesk] text-2xl font-bold tracking-tight md:text-3xl">AI Trading Bots</h1>
          <p className="text-sm text-muted-foreground">Deploy algorithmic trading engines across global crypto, equity, and FX liquidity 24/7.</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-flex h-2 w-2 rounded-full bg-success" />
          <span>{bots.length} strategies online</span>
        </div>
      </div>

      {!access.allowed && (
        <ServiceRestrictedBanner
          serviceLabel="AI Trading Bots"
          reason={access.reason}
          onOpenPopup={() => setRestrictedOpen(true)}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Active Engines</span>
            <Activity className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-[Space_Grotesk] text-2xl font-bold tabular-nums">{activeActivations.length}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Currently executing trades</div>
        </Card>
        <Card className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Capital Deployed</span>
            <ShieldCheck className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-[Space_Grotesk] text-2xl font-bold tabular-nums">{fmtUsd(totalInvested)}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Allocated across active bots</div>
        </Card>
        <Card className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Accumulated Profit</span>
            <TrendingUp className="h-4 w-4 text-success" />
          </div>
          <div className="mt-2 font-[Space_Grotesk] text-2xl font-bold tabular-nums text-success">+{fmtUsd(totalEarnings)}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Real-time bot yield</div>
        </Card>
        <Card className="glass-card p-4">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Available Strategies</span>
            <BotIcon className="h-4 w-4 text-primary" />
          </div>
          <div className="mt-2 font-[Space_Grotesk] text-2xl font-bold tabular-nums">{bots.length}</div>
          <div className="mt-0.5 text-[11px] text-muted-foreground">Low, medium & high yield</div>
        </Card>
      </div>

      <ActiveServicesCarousel
        heading="Live Running Engines"
        subheading="Swipe across active bots to monitor returns or stop and withdraw."
        items={carouselItems}
        onStop={(id) => {
          if (!access.allowed) {
            setRestrictedOpen(true);
            return;
          }
          const res = deactivateBot(id);
          if (res.forfeited && res.forfeitedProfit > 0) {
            toast.warning(`Bot stopped early — ${fmtUsd(res.forfeitedProfit)} profit forfeited, ${fmtUsd(res.returned)} principal returned.`);
          } else {
            toast.success("Bot deactivated, funds returned");
          }
        }}
      />

      <div className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(["all", "low", "medium", "high"] as RiskFilter[]).map((risk) => {
              const active = riskFilter === risk;
              const label = risk === "all" ? "All Strategies" : `${risk.charAt(0).toUpperCase() + risk.slice(1)} Risk`;
              return (
                <Button
                  key={risk}
                  type="button"
                  size="sm"
                  variant={active ? "default" : "outline"}
                  className={active ? "gradient-primary text-primary-foreground" : "border-border/60 text-muted-foreground"}
                  onClick={() => setRiskFilter(risk)}
                >
                  {label} <span className="ml-1.5 opacity-75">({riskCounts[risk]})</span>
                </Button>
              );
            })}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search bots..."
              className="h-9 pl-8 text-sm"
            />
          </div>
        </div>

        {filteredBots.length === 0 ? (
          <Card className="glass-card p-10 text-center text-sm text-muted-foreground">
            No AI trading bots match your current filter.
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredBots.map((b) => (
              <BotCard
                key={b.id}
                bot={b}
                runningCount={activeActivations.filter((a) => a.botId === b.id).length}
                onActivate={activateBot}
                allowed={access.allowed}
                onBlocked={() => setRestrictedOpen(true)}
              />
            ))}
          </div>
        )}
      </div>

      <ServiceAccessDialog
        open={restrictedOpen}
        onOpenChange={setRestrictedOpen}
        serviceLabel="AI Trading Bots"
        reason={access.reason}
      />
    </div>
  );
}

function BotCard({
  bot,
  runningCount,
  onActivate,
  allowed,
  onBlocked,
}: {
  bot: Bot;
  runningCount: number;
  onActivate: (id: string, amt: number) => { ok: boolean; error?: string };
  allowed: boolean;
  onBlocked: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [amt, setAmt] = useState(bot.minInvestment);

  const riskTheme =
    bot.risk === "low"
      ? { accent: "bg-success", badge: "border-success/40 bg-success/10 text-success", tone: "success" as const }
      : bot.risk === "medium"
        ? { accent: "bg-warning", badge: "border-warning/40 bg-warning/10 text-warning", tone: "warning" as const }
        : { accent: "bg-destructive", badge: "border-destructive/40 bg-destructive/10 text-destructive", tone: "warning" as const };

  const dailyPct = bot.durationDays > 0 ? bot.roi / bot.durationDays : bot.roi;

  return (
    <Card className="glass-card relative flex flex-col justify-between overflow-hidden p-5 transition hover:border-primary/40">
      <div className={`absolute inset-x-0 top-0 h-1 ${riskTheme.accent}`} />

      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl gradient-primary shadow-sm">
              <BotIcon className="h-5 w-5 text-primary-foreground" />
            </div>
            <div>
              <div className="font-[Space_Grotesk] text-lg font-bold tracking-tight leading-snug">{bot.name}</div>
              <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                <Users className="h-3.5 w-3.5 text-primary" />
                <span className="font-semibold text-foreground">{(bot.users ?? 0).toLocaleString()}</span> active investors
              </div>
            </div>
          </div>
          <Badge variant="outline" className={`risk-flash shrink-0 ${riskTheme.badge}`}>
            {bot.risk.toUpperCase()}
          </Badge>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{bot.description}</p>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-xs">
          <div className="rounded-lg border border-border/50 bg-muted/25 p-2.5">
            <Zap className="mx-auto mb-1 h-3.5 w-3.5 text-primary" />
            <div className="text-[11px] text-muted-foreground">Target ROI</div>
            <div className="font-bold tabular-nums text-success">+{bot.roi}%</div>
          </div>
          <div className="rounded-lg border border-border/50 bg-muted/25 p-2.5">
            <Clock className="mx-auto mb-1 h-3.5 w-3.5 text-primary" />
            <div className="text-[11px] text-muted-foreground">Cycle</div>
            <div className="font-bold tabular-nums">{bot.durationDays}d</div>
          </div>
          <div className="rounded-lg border border-border/50 bg-muted/25 p-2.5">
            <ShieldCheck className="mx-auto mb-1 h-3.5 w-3.5 text-primary" />
            <div className="text-[11px] text-muted-foreground">Min Entry</div>
            <div className="font-bold tabular-nums">{fmtUsd(bot.minInvestment, 0)}</div>
          </div>
        </div>
      </div>

      <div className="mt-4 pt-3 border-t border-border/40">
        <div className="mb-3 flex items-center justify-between text-xs">
          <span className="text-muted-foreground">Est. daily yield</span>
          <span className="font-medium tabular-nums text-foreground">
            ~{dailyPct.toFixed(2)}% / day
            {runningCount > 0 && <span className="ml-2 text-success">· {runningCount} active</span>}
          </span>
        </div>
        <Button
          className="w-full gradient-primary text-primary-foreground"
          onClick={() => (allowed ? setOpen(true) : onBlocked())}
        >
          Activate Bot <ArrowUpRight className="ml-1.5 h-4 w-4" />
        </Button>
      </div>

      <PurchaseDialog
        open={open}
        onOpenChange={setOpen}
        icon={<BotIcon className="h-5 w-5" />}
        title={`Invest in ${bot.name}`}
        subtitle={`${bot.risk.toUpperCase()} risk · ${bot.roi}% ROI in ${bot.durationDays} days`}
        amountLabel="Investment Amount"
        amountSuffix="USD"
        amount={amt}
        onAmountChange={setAmt}
        note={`Minimum investment ${fmtUsd(bot.minInvestment, 0)}`}
        rows={[
          { label: "Projected profit", value: `+${fmtUsd((amt * bot.roi) / 100)}`, tone: "success" },
          { label: "Total at maturity", value: fmtUsd(amt + (amt * bot.roi) / 100) },
          { label: "Contract duration", value: `${bot.durationDays} days` },
          { label: "Risk level", value: bot.risk.toUpperCase(), tone: riskTheme.tone },
        ]}
        confirmLabel="Continue"
        onConfirm={() => {
          const r = onActivate(bot.id, amt);
          if (!r.ok) toast.error(r.error!); else { toast.success(`${bot.name} activated`); setOpen(false); }
        }}
      />
    </Card>
  );
}