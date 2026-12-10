import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { computeWalletStats, useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { SubmenuButton } from "@/components/submenu-button";
import { EARNING_GROUPS as GROUPS } from "@/lib/earning-groups";
import { isMemberTransaction, memberTransactionTitle } from "@/lib/member-transactions";
import { Bot, Copy, Cpu, Gem, Radio, Zap, CircleDollarSign, PieChart, TrendingUp, Receipt } from "lucide-react";

export const Route = createFileRoute("/_authenticated/earnings")({
  head: () => ({ meta: [
    { title: "Earnings History — VIET AI" },
    { name: "description", content: "Track every dollar you have earned from AI bots, copy trading, mining, gold mining, signals, live trades, loans and investment plans." },
    { property: "og:title", content: "Earnings History — VIET AI" },
    { property: "og:description", content: "A single ledger of your VIET AI performance across every product." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  validateSearch: (search: Record<string, unknown>) => ({
    group: typeof search.group === "string" && (GROUPS as readonly string[]).includes(search.group) ? search.group : undefined,
  }),
  component: Page,
});

type Row = {
  id: string;
  group: string;
  title: string;
  invested: number;
  earned: number;
  status: string;
  date: string;
};


const ICONS: Record<string, typeof Bot> = {
  "AI Bots": Bot,
  "Copy Trading": Copy,
  "Mining": Cpu,
  "Gold Mining": Gem,
  "Premium Signals": Zap,
  "Live Trades": Radio,
  "Investment Plans": PieChart,
  "Loans": CircleDollarSign,
  "Account Statement": Receipt,
};

/** Map a transaction source onto one of the product groups, or the statement group. */
const sourceGroup = (source?: string) => {
  const g = (source ?? "").trim();
  return GROUPS.includes(g as (typeof GROUPS)[number]) && g !== "All" ? g : "Account Statement";
};

function Page() {
  const user = useStore((s) => s.currentUser());
  const s = useStore();
  const group = Route.useSearch().group ?? "All";
  const navigate = useNavigate();
  const setGroup = (g: string) => navigate({ to: "/earnings", search: { group: g === "All" ? undefined : g } });

  const rows = useMemo<Row[]>(() => {
    if (!user) return [];
    const mine = <T extends { userId: string }>(list: T[]) => list.filter((x) => x.userId === user.id);
    const out: Row[] = [];

    for (const a of mine(s.botActivations)) {
      const bot = s.bots.find((b) => b.id === a.botId);
      out.push({ id: a.id, group: "AI Bots", title: bot?.name ?? "AI Bot", invested: a.invested, earned: a.earnings, status: a.active ? "running" : "stopped", date: a.activatedAt });
    }
    for (const p of mine(s.copyPositions)) {
      const tr = s.traders.find((t) => t.id === p.traderId);
      out.push({ id: p.id, group: "Copy Trading", title: tr?.name ?? "Trader", invested: p.invested, earned: p.currentValue - p.invested, status: p.active ? "copying" : "closed", date: p.startedAt });
    }
    for (const c of mine(s.miningContracts)) {
      const plan = s.miningPlans.find((m) => m.id === c.planId);
      const isGold = plan?.kind === "gold";
      out.push({ id: c.id, group: isGold ? "Gold Mining" : "Mining", title: plan?.name ?? "Mining contract", invested: c.invested, earned: c.mined, status: c.active ? "mining" : "ended", date: c.startedAt });
    }
    for (const sub of mine(s.signalSubs)) {
      const sig = s.signals.find((x) => x.id === sub.signalId);
      out.push({ id: sub.id, group: "Premium Signals", title: sig?.name ?? "Signal plan", invested: sig?.price ?? 0, earned: 0, status: sub.active ? "active" : "expired", date: sub.startedAt });
    }
    for (const t of mine(s.trades)) {
      out.push({ id: t.id, group: "Live Trades", title: `${t.asset} ${t.side.toUpperCase()} ×${t.leverage}`, invested: t.amount, earned: t.pnl, status: t.status, date: t.createdAt });
    }
    for (const inv of mine(s.investments)) {
      const plan = s.investmentPlans.find((p) => p.id === inv.planId);
      out.push({ id: inv.id, group: "Investment Plans", title: plan?.name ?? "Investment plan", invested: inv.amount, earned: inv.earnings, status: inv.active ? "active" : "matured", date: inv.startedAt });
    }
    for (const l of mine(s.loans)) {
      out.push({ id: l.id, group: "Loans", title: `Loan · ${l.days} days`, invested: l.amount, earned: -(l.fee + l.interest), status: l.status, date: l.createdAt });
    }
    for (const t of mine(s.transactions)) {
      if (t.type === "withdrawal" || t.type === "deposit") continue;
      if (!isMemberTransaction(t)) continue;
      out.push({
        id: t.id,
        group: sourceGroup(t.source),
        title: memberTransactionTitle(t),
        invested: 0,
        earned: t.status === "rejected" ? 0 : t.amount,
        status: t.status,
        date: t.createdAt,
      });
    }
    return out.sort((a, b) => (a.date < b.date ? 1 : -1));
  }, [s, user?.id]);

  const filtered = group === "All" ? rows : rows.filter((r) => r.group === group);
  const totalEarned = group === "All" && user
    ? computeWalletStats(s, user.id, s.wallets[user.id]).totalProfit
    : filtered.reduce((n, r) => n + r.earned, 0);
  const totalInvested = filtered.reduce((n, r) => n + r.invested, 0);
  const roi = totalInvested > 0 ? (totalEarned / totalInvested) * 100 : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 font-[Space_Grotesk] text-2xl font-bold md:text-3xl"><SubmenuButton url="/earnings" /> Earnings History</h1>
        <p className="text-sm text-muted-foreground">Every product you use, what it cost and what it returned.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total invested</div><div className="mt-1 text-2xl font-bold">{fmtUsd(totalInvested)}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total earned</div><div className={`mt-1 text-2xl font-bold ${totalEarned >= 0 ? "text-success" : "text-destructive"}`}>{fmtUsd(totalEarned)}</div></Card>
        <Card className="glass-card p-4"><div className="flex items-center gap-1 text-xs text-muted-foreground"><TrendingUp className="h-3.5 w-3.5" /> Return on investment</div><div className="mt-1 text-2xl font-bold gradient-text">{roi.toFixed(2)}%</div></Card>
      </div>

      <div className="flex items-center gap-2 text-sm">
        <span className="text-muted-foreground">Showing:</span>
        <Badge className="gradient-primary text-primary-foreground">{group}</Badge>
        {group !== "All" && <Button size="sm" variant="ghost" onClick={() => setGroup("All")}>Show all</Button>}
      </div>

      <Card className="glass-card p-0">
        <div className="divide-y divide-border/50">
          {filtered.length === 0 && <div className="py-12 text-center text-sm text-muted-foreground">No activity in this category yet.</div>}
          {filtered.map((r) => {
            const Icon = ICONS[r.group] ?? TrendingUp;
            return (
              <div key={`${r.group}-${r.id}`} className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-2 px-4 py-3 text-sm md:grid-cols-[36px_minmax(0,1fr)_minmax(80px,auto)_112px_auto] md:px-5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><Icon className="h-4 w-4" /></div>
                <div className="min-w-0 break-words">
                  <div className="font-medium">{r.title}</div>
                  {r.title !== r.group && <div className="text-xs text-muted-foreground">{r.group}</div>}
                  <div className="text-xs text-muted-foreground">{new Date(r.date).toLocaleDateString()}</div>
                </div>
                <div className="col-start-2 row-start-2 min-w-0 break-all text-right md:col-start-3 md:row-start-1">
                  <div className="text-xs text-muted-foreground">Invested</div>
                  <div className="font-medium">{fmtUsd(r.invested)}</div>
                </div>
                <div className="col-start-3 row-start-2 min-w-0 break-all text-right md:col-start-4 md:row-start-1">
                  <div className="text-xs text-muted-foreground">{r.group === "Account Statement" ? "Amount" : "Earned"}</div>
                  <div className={`font-semibold ${r.earned >= 0 ? "text-success" : "text-destructive"}`}>{fmtUsd(r.earned)}</div>
                </div>
                <Badge variant="outline" className="col-start-3 row-start-1 justify-self-end capitalize md:col-start-5">{r.status}</Badge>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
