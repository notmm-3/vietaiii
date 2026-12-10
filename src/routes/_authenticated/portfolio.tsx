import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { BarChart3, TrendingUp, Cpu, PieChart } from "lucide-react";

export const Route = createFileRoute("/_authenticated/portfolio")({
  head: () => ({ meta: [
    { title: "My Portfolio — VIET AI" },
    { name: "description", content: "Track your active investments and bot performance." },
    { property: "og:title", content: "My Portfolio — VIET AI" },
    { property: "og:description", content: "Your active investments in VIET AI." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const wallet = useStore((s) => s.wallets[user.id]);
  const allActivations = useStore((s) => s.botActivations);
  const allCopies = useStore((s) => s.copyPositions);
  const bots = useStore((s) => s.bots);
  const traders = useStore((s) => s.traders);
  const activations = allActivations.filter((a) => a.userId === user.id);
  const copies = allCopies.filter((c) => c.userId === user.id);
  const miningPlans = useStore((s) => s.miningPlans);
  const investmentPlans = useStore((s) => s.investmentPlans);
  const mining = useStore((s) => s.miningContracts).filter((c) => c.userId === user.id);
  const planInvestments = useStore((s) => s.investments).filter((i) => i.userId === user.id);

  const invested =
    activations.filter(a => a.active).reduce((s, a) => s + a.invested, 0) +
    copies.filter(c => c.active).reduce((s, c) => s + c.invested, 0) +
    mining.filter(m => m.active).reduce((s, m) => s + m.invested, 0) +
    planInvestments.filter(i => i.active).reduce((s, i) => s + i.amount, 0);
  const currentVal =
    activations.filter(a => a.active).reduce((s, a) => s + a.invested + a.earnings, 0) +
    copies.filter(c => c.active).reduce((s, c) => s + c.currentValue, 0) +
    mining.filter(m => m.active).reduce((s, m) => s + m.invested + m.mined, 0) +
    planInvestments.filter(i => i.active).reduce((s, i) => s + i.amount + i.earnings, 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">My Portfolio</h1>
        <p className="text-sm text-muted-foreground">Overview of your capital across all strategies.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Cash Balance</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold">{fmtUsd(wallet?.balance ?? 0)}</div></Card>
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Total Invested</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold">{fmtUsd(invested)}</div></Card>
        <Card className="glass-card p-5"><div className="text-xs text-muted-foreground">Current Value</div><div className="mt-1 font-[Space_Grotesk] text-2xl font-bold gradient-text">{fmtUsd(currentVal)}</div></Card>
      </div>
      <Card className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2"><BarChart3 className="h-5 w-5 text-primary" /><div className="font-semibold">Bot Positions</div></div>
        {activations.length === 0 ? <div className="py-6 text-center text-sm text-muted-foreground">No bot activations yet</div> : (
          <div className="space-y-2">{activations.map(a => { const b = bots.find(x => x.id === a.botId); return (
            <div key={a.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{b?.name}</div><div className="text-xs text-muted-foreground">Invested {fmtUsd(a.invested)}</div></div>
              <div className="text-right"><div className="font-semibold text-success">+{fmtUsd(a.earnings)}</div><Badge variant="outline" className={a.active ? "text-success" : "text-muted-foreground"}>{a.active ? "Active" : "Closed"}</Badge></div>
            </div>
          );})}</div>
        )}
      </Card>
      <Card className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" /><div className="font-semibold">Copy Positions</div></div>
        {copies.length === 0 ? <div className="py-6 text-center text-sm text-muted-foreground">No copy positions yet</div> : (
          <div className="space-y-2">{copies.map(c => { const t = traders.find(x => x.id === c.traderId); const gain = c.currentValue - c.invested; return (
            <div key={c.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{t?.name}</div><div className="text-xs text-muted-foreground">Invested {fmtUsd(c.invested)}</div></div>
              <div className="text-right"><div className={"font-semibold " + (gain >= 0 ? "text-success" : "text-destructive")}>{gain >= 0 ? "+" : ""}{fmtUsd(gain)}</div><Badge variant="outline" className={c.active ? "text-success" : "text-muted-foreground"}>{c.active ? "Active" : "Closed"}</Badge></div>
            </div>
          );})}</div>
        )}
      </Card>
      <Card className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2"><Cpu className="h-5 w-5 text-primary" /><div className="font-semibold">Mining & Gold Mining</div></div>
        {mining.length === 0 ? <div className="py-6 text-center text-sm text-muted-foreground">No mining contracts yet</div> : (
          <div className="space-y-2">{mining.map(m => { const p = miningPlans.find(x => x.id === m.planId); return (
            <div key={m.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{p?.name ?? "Mining"}</div><div className="text-xs text-muted-foreground">{p?.kind === "gold" ? "Gold Mining" : "Crypto Mining"} · Invested {fmtUsd(m.invested)} · {m.units} unit{m.units === 1 ? "" : "s"}</div></div>
              <div className="text-right"><div className="font-semibold text-success">+{fmtUsd(m.mined)}</div><Badge variant="outline" className={m.active ? "text-success" : "text-muted-foreground"}>{m.active ? "Active" : "Closed"}</Badge></div>
            </div>
          );})}</div>
        )}
      </Card>
      <Card className="glass-card p-6">
        <div className="mb-4 flex items-center gap-2"><PieChart className="h-5 w-5 text-primary" /><div className="font-semibold">Investment Plans</div></div>
        {planInvestments.length === 0 ? <div className="py-6 text-center text-sm text-muted-foreground">No plan investments yet</div> : (
          <div className="space-y-2">{planInvestments.map(iv => { const p = investmentPlans.find(x => x.id === iv.planId); return (
            <div key={iv.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{p?.name ?? "Portfolio"}</div><div className="text-xs text-muted-foreground">Invested {fmtUsd(iv.amount)} · {p?.durationDays ?? 30}-day term</div></div>
              <div className="text-right"><div className="font-semibold text-success">+{fmtUsd(iv.earnings)}</div><Badge variant="outline" className={iv.active ? "text-success" : "text-muted-foreground"}>{iv.active ? "Active" : "Closed"}</Badge></div>
            </div>
          );})}</div>
        )}
      </Card>
    </div>
  );
}