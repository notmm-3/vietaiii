import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore, computeWalletStats } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";
import { isMemberTransaction, memberTransactionTitle, memberTransactionSource } from "@/lib/member-transactions";

export const Route = createFileRoute("/_authenticated/performance")({
  head: () => ({ meta: [
    { title: "Performance History — VIET AI" },
    { name: "description", content: "Review your trading and investment performance." },
    { property: "og:title", content: "Performance — VIET AI" },
    { property: "og:description", content: "Trading performance history." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser());
  const allTrades = useStore((s) => s.trades);
  const allTxs = useStore((s) => s.transactions);
  const wallet = useStore((s) => user ? s.wallets[user.id] : undefined);
  const totalProfit = useStore(s => computeWalletStats(s, user?.id ?? "", wallet).totalProfit);
  const trades = allTrades.filter((t) => t.userId === user?.id);
  const txs = allTxs.filter((t) => t.userId === user?.id && isMemberTransaction(t));
  const wins = trades.filter(t => t.status === "win").length;
  const winRate = trades.length ? Math.round((wins / trades.length) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Account Statement</h1>
        <p className="text-sm text-muted-foreground">Full history of trades and transactions.</p>
      </div>
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total Trades</div><div className="mt-1 text-xl font-bold">{trades.length}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Win Rate</div><div className="mt-1 text-xl font-bold text-success">{winRate}%</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Total Profit</div><div className="mt-1 text-xl font-bold gradient-text">{fmtUsd(totalProfit)}</div></Card>
        <Card className="glass-card p-4"><div className="text-xs text-muted-foreground">Balance</div><div className="mt-1 text-xl font-bold">{fmtUsd(wallet?.balance ?? 0)}</div></Card>
      </div>
      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold">Trades</div>
        <div className="space-y-2">
          {trades.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No trades yet</div>}
          {trades.slice(0, 30).map(t => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div className="flex items-center gap-3"><Badge variant="outline" className={t.side === "buy" ? "text-success" : "text-destructive"}>{t.side.toUpperCase()}</Badge><div><div className="font-medium">{t.asset}</div><div className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleString()} · x{t.leverage}</div></div></div>
              <div className={"font-semibold " + (t.pnl >= 0 ? "text-success" : "text-destructive")}>{t.pnl >= 0 ? "+" : ""}{fmtUsd(t.pnl)}</div>
            </div>
          ))}
        </div>
      </Card>
      <Card className="glass-card p-6">
        <div className="mb-3 font-semibold">Transactions</div>
        <div className="space-y-2">
          {txs.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No transactions yet</div>}
          {txs.slice(0, 30).map(t => (
            <div key={t.id} className="flex items-center justify-between rounded-lg border border-border/40 p-3 text-sm">
              <div><div className="font-medium">{memberTransactionTitle(t)}</div><div className="text-xs text-muted-foreground">{memberTransactionSource(t) ? `${memberTransactionSource(t)} · ` : ""}{new Date(t.createdAt).toLocaleString()}</div></div>
              <div className="text-right"><div className="font-semibold">{fmtUsd(t.amount)}</div><Badge variant="outline">{t.status}</Badge></div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}