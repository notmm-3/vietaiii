import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { loadPublishedNewsletters } from "@/lib/newsletter-client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore, computeWalletStats, COINS } from "@/lib/store";
import { fmtUsd, moneySizeClass } from "@/lib/prices";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { Skeleton } from "@/components/ui/skeleton";
import { TopStories } from "@/components/top-stories";
import { ConnectWalletDialog } from "@/components/connect-wallet-dialog";
import {
  ArrowDownToLine, ArrowUpFromLine, CheckCircle2, Wallet as WalletIcon, X,
  DollarSign, TrendingUp, TrendingDown, Award, Zap, Newspaper, ArrowUpRight,
} from "lucide-react";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [
    { title: "Dashboard — VIET AI" },
    { name: "description", content: "Your VIET AI trading dashboard." },
    { property: "og:title", content: "Dashboard — VIET AI" },
    { property: "og:description", content: "Review your balances, profit, deposits, withdrawals and account activity on VietAi." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  component: Dashboard,
});

function Dashboard() {
  const user = useStore((s) => s.currentUser())!;
  const wallet = useStore((s) => s.wallets[user.id]);
  const allTrades = useStore((s) => s.trades);
  const placeTrade = useStore((s) => s.placeTrade);
  const [connectOpen, setConnectOpen] = useState(false);
  const [asset, setAsset] = useState("BTCUSDT");
  const [amount, setAmount] = useState("100");
  const [leverage, setLeverage] = useState("10");
  const [showWallet, setShowWallet] = useState(true);
  const trades = allTrades.filter((t) => t.userId === user.id).slice(0, 5);
  const transactions = useStore((s) => s.transactions);
  const botActivations = useStore((s) => s.botActivations);
  const copyPositions = useStore((s) => s.copyPositions);
  const miningContracts = useStore((s) => s.miningContracts);
  const investments = useStore((s) => s.investments);
  const stats = useMemo(
    () => computeWalletStats({ transactions, trades: allTrades, botActivations, copyPositions, miningContracts, investments }, user.id, wallet),
    [transactions, allTrades, botActivations, copyPositions, miningContracts, investments, user.id, wallet],
  );
  const kycStatus = useStore((s) => s.kyc[user.id]?.status);
  const [cashOutOpen, setCashOutOpen] = useState(false);
  const [hasDispatches, setHasDispatches] = useState(false);

  useEffect(() => {
    void loadPublishedNewsletters()
      .then((list) => setHasDispatches(list.length > 0))
      .catch(() => {});
  }, []);

  const trade = (side: "buy" | "sell") => {
    const amt = Number(amount);
    if (!amt || amt < 10) { toast.error("Minimum amount is $10"); return; }
    const res = placeTrade(asset, side, amt, Number(leverage));
    if (!res.ok) { toast.error(res.error!); return; }
    toast.success(`${side.toUpperCase()} order executed on ${asset}`);
  };

  if (!wallet) return (
    <div className="space-y-4">
      <Skeleton className="h-9 w-64" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48" />
        <div className="grid grid-cols-2 gap-4 lg:col-span-2">{[0,1,2,3].map((i) => <Skeleton key={i} className="h-24" />)}</div>
      </div>
      <Skeleton className="h-64" />
    </div>
  );

  return (
    <div className="space-y-4">
      <ConnectWalletDialog open={connectOpen} onOpenChange={setConnectOpen} />
      <CashOutDialog open={cashOutOpen} onOpenChange={setCashOutOpen} available={stats.totalProfit} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold md:text-3xl">Welcome back, {user.fullName.split(" ")[0]}!</h1>
          <p className="text-sm text-muted-foreground">Your investment dashboard overview</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
          {hasDispatches && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.dispatchEvent(new CustomEvent("vietai:open-newsletter"))}
            >
              <Newspaper className="mr-1.5 h-4 w-4 text-primary" />
              Newsletters
            </Button>
          )}
          <Button size="sm" variant="outline" onClick={() => setConnectOpen(true)}><WalletIcon className="mr-1.5 h-4 w-4" />Connect Wallet</Button>
          <Button size="sm" asChild className="bg-success text-success-foreground hover:bg-success/90"><Link to="/investment-plans"><ArrowUpRight className="mr-1.5 h-4 w-4" />Invest Now</Link></Button>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="glass-card p-4 lg:col-span-1">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2"><WalletIcon className="h-4 w-4 text-primary" /><span className="font-semibold">Account Balance</span></div>
            {user.verified && kycStatus === "verified"
              ? <Badge className="bg-success/20 text-success">Verified</Badge>
              : <Badge className="bg-destructive/15 text-destructive">Unverified</Badge>}
          </div>
          <div className="mt-1 text-xs text-muted-foreground">Your available funds</div>
          <div className={`mt-2 break-all font-bold gradient-text ${moneySizeClass(wallet.balance, "text-xl")}`}>{fmtUsd(wallet.balance)}</div>
          <div className="mt-3 flex flex-wrap gap-2 text-xs">
            <Badge variant="outline" className={user.withdrawalsEnabled === false ? "border-warning/40 bg-warning/10 text-warning" : "border-success/40 bg-success/10 text-success"}>{user.withdrawalsEnabled === false ? "Withdrawal currently unavailable" : "Available for Withdrawal"}</Badge>
            {user.verified && kycStatus === "verified" && <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary"><CheckCircle2 className="mr-1 h-3 w-3" />Verified Account</Badge>}
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button size="sm" asChild className="min-w-[110px] flex-1 gradient-primary text-primary-foreground"><Link to="/wallet"><ArrowDownToLine className="mr-1 h-4 w-4" />Deposit</Link></Button>
            <Button size="sm" asChild variant="outline" className="min-w-[110px] flex-1"><Link to="/withdraw"><ArrowUpFromLine className="mr-1 h-4 w-4" />Withdraw</Link></Button>
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-4 lg:col-span-2">
          <StatCard label="Total Profit" value={fmtUsd(stats.totalProfit)} icon={DollarSign} tone="success" note="All products"
            action={stats.totalProfit > 0 ? <Button variant="link" size="sm" onClick={() => setCashOutOpen(true)} className="mt-1 h-auto p-0 text-[11px]">{user.cashoutEnabled === false ? "Cashout unavailable" : "Cash out"}</Button> : undefined} />
          <StatCard label="Total Deposit" value={fmtUsd(stats.totalDeposit)} icon={ArrowDownToLine} tone="primary" note="All time" />
          <StatCard label="Total Withdrawal" value={fmtUsd(stats.totalWithdrawal)} icon={ArrowUpFromLine} tone="accent" note="Incl. pending" />
          <StatCard label="Bonus" value={fmtUsd(stats.bonus)} icon={Award} tone="warning" note="All time" />
        </div>
      </div>

      {user.verified && kycStatus === "verified" && (
        <Card className="glass-card flex items-center gap-4 p-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-success/20"><CheckCircle2 className="h-5 w-5 text-success" /></div>
          <div className="flex-1">
            <div className="font-semibold">Account Verified</div>
            <div className="text-xs text-muted-foreground">Your identity has been verified. All features are now available.</div>
          </div>
          <Badge className="bg-success/20 text-success">Verified</Badge>
        </Card>
      )}

      {showWallet && (
        <Card className="glass-card relative p-5">
          <button onClick={() => setShowWallet(false)} className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/20"><WalletIcon className="h-5 w-5 text-accent" /></div>
            <div>
              <div className="font-semibold">Connect Your Wallet to Start Earning</div>
              <div className="text-xs text-muted-foreground">Unlock daily earning opportunities of up to $100 per day.</div>
            </div>
          </div>
          <Button className="mt-3 gradient-primary text-primary-foreground" onClick={() => setConnectOpen(true)}>+ Connect Wallet Now</Button>
        </Card>
      )}

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="glass-card flex flex-col justify-between p-6 lg:col-span-2">
          <div>
            <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">● Live charts moved</Badge>
            <div className="mt-3 text-xl font-semibold">Full charting lives in Live Markets</div>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Button asChild className="gradient-primary text-primary-foreground"><Link to="/live-markets">Open Live Markets</Link></Button>
            <Button asChild variant="outline"><Link to="/mining">Mining</Link></Button>
            <Button asChild variant="outline"><Link to="/gold-mining">Gold Mining</Link></Button>
          </div>
          <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT"].map((s) => (
              <div key={s} className="rounded-lg border border-border/50 bg-card/40 p-3 text-center text-xs text-muted-foreground">{s.replace("USDT","")}</div>
            ))}
          </div>
        </Card>

        <Card className="glass-card p-5">
          <div className="mb-4 flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary"><Zap className="h-4 w-4 text-primary-foreground" /></div>
            <div className="font-semibold">Place a Trade</div>
          </div>
          <div className="space-y-3">
            <div><Label>Asset</Label>
              <Select value={asset} onValueChange={setAsset}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{["BTCUSDT","ETHUSDT","SOLUSDT","BNBUSDT","EURUSD","GBPUSD"].map((s) => <SelectItem key={s} value={s}>{s}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div><Label>Amount (USD)</Label>
              <Input value={amount} onChange={(e) => setAmount(e.target.value)} type="number" min={10} />
              <div className="mt-1 text-[10px] text-muted-foreground">Min: 10, Max: 500,000</div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div><Label>Leverage</Label>
                <Select value={leverage} onValueChange={setLeverage}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{["1","5","10","25","50","100"].map((l) => <SelectItem key={l} value={l}>{l}x</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div><Label>Expiration</Label>
                <Select defaultValue="60">
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{[["30","30s"],["60","1m"],["300","5m"],["3600","1h"]].map(([v,l]) => <SelectItem key={v} value={v}>{l}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-2">
              <Button onClick={() => trade("buy")} className="bg-success text-success-foreground hover:bg-success/90"><TrendingUp className="mr-1 h-4 w-4" />BUY</Button>
              <Button onClick={() => trade("sell")} className="bg-destructive text-destructive-foreground hover:bg-destructive/90"><TrendingDown className="mr-1 h-4 w-4" />SELL</Button>
            </div>
          </div>
        </Card>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="glass-card p-5">
          <div className="mb-3 flex items-center justify-between"><div className="font-semibold">Latest Trades</div><Link to="/portfolio" className="text-xs text-primary hover:underline">View All</Link></div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="text-xs text-muted-foreground"><tr><th className="pb-2 text-left">Details</th><th className="pb-2 text-right">Amount</th><th className="pb-2 text-right">P&L</th><th className="pb-2 text-right">Status</th></tr></thead>
              <tbody className="divide-y divide-border/40">
                {trades.length === 0 && <tr><td colSpan={4} className="py-6 text-center text-muted-foreground">No trades yet. Place your first order above.</td></tr>}
                {trades.map((t) => (
                  <tr key={t.id}>
                    <td className="py-3"><div className={`text-xs font-medium ${t.side === "buy" ? "text-success" : "text-destructive"}`}>{t.side === "buy" ? "↑" : "↓"} {t.asset}</div><div className="text-[10px] text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</div></td>
                    <td className="py-3 text-right font-medium">{fmtUsd(t.amount)}</td>
                    <td className={`py-3 text-right font-medium ${t.pnl >= 0 ? "text-success" : "text-destructive"}`}>{t.pnl >= 0 ? "+" : ""}{fmtUsd(t.pnl)}</td>
                    <td className="py-3 text-right"><Badge variant="outline" className={t.status === "win" ? "border-success/40 text-success" : "border-destructive/40 text-destructive"}>{t.status.toUpperCase()}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card className="glass-card p-5">
          <div className="mb-3 flex items-center justify-between"><div className="font-semibold">Referrals</div><Link to="/referrals" className="text-xs text-primary hover:underline">Learn More</Link></div>
          <p className="text-xs text-muted-foreground">Invite friends and earn 5% commission on their trades.</p>
          <div className="mt-3 space-y-1"><Label>Personal Referral Link</Label>
            <div className="flex flex-wrap gap-2 sm:flex-nowrap"><Input className="min-w-0 flex-1" readOnly value={`https://vietai.dev/ref/${user.referralCode}`} />
              <Button size="sm" className="w-full shrink-0 gradient-primary text-primary-foreground sm:w-auto" onClick={() => { navigator.clipboard.writeText(`https://vietai.dev/ref/${user.referralCode}`); toast.success("Copied to clipboard"); }}>Copy</Button>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-3 gap-2 text-center">
            <div className="rounded-lg border border-border/60 p-3"><div className="text-lg font-bold gradient-text">0</div><div className="text-[10px] text-muted-foreground">Invited</div></div>
            <div className="rounded-lg border border-border/60 p-3"><div className="text-lg font-bold text-success">{fmtUsd(wallet?.referralBalance ?? 0)}</div><div className="text-[10px] text-muted-foreground">Earned</div></div>
            <div className="rounded-lg border border-border/60 p-3"><div className="text-lg font-bold text-primary">5%</div><div className="text-[10px] text-muted-foreground">Rate</div></div>
          </div>
        </Card>
      </div>

      <TopStories />
    </div>
  );
}

function StatCard({ label, value, icon: Icon, tone, note, action }: { label: string; value: string; icon: any; tone: string; note: string; action?: React.ReactNode }) {
  const cls: Record<string,string> = { success: "bg-success/20 text-success", primary: "bg-primary/20 text-primary", accent: "bg-accent/20 text-accent", warning: "bg-warning/20 text-warning" };
  return (
    <Card className="glass-card p-4">
      <div className="flex items-center justify-between">
        <div className="text-xs text-muted-foreground">{label}</div>
        <div className={`flex h-7 w-7 items-center justify-center rounded-lg ${cls[tone]}`}><Icon className="h-3.5 w-3.5" /></div>
      </div>
      <div className={`mt-1.5 break-all font-bold ${moneySizeClass(parseFloat(value.replace(/[^0-9.-]/g, "")) || 0, "text-base")}`}>{value}</div>
      <div className="mt-1 text-[10px] text-muted-foreground">{note}</div>
      {action}
    </Card>
  );
}

/** Moves available Total Profit into the account balance or a Web3 crypto coin. */
function CashOutDialog({ open, onOpenChange, available }: { open: boolean; onOpenChange: (v: boolean) => void; available: number }) {
  const user = useStore(s => s.currentUser());
  const cashOutProfit = useStore((s) => s.cashOutProfit);
  const [amount, setAmount] = useState("");
  const [dest, setDest] = useState<"balance" | "crypto">("balance");
  const [coin, setCoin] = useState("BTC");
  const submit = () => {
    const res = cashOutProfit(dest, coin, Number(amount));
    if (!res.ok) { toast.error(res.error!); return; }
    toast.success(dest === "balance" ? "Profit moved to your account balance" : `Profit sent to your ${coin} Web3 wallet`);
    setAmount("");
    onOpenChange(false);
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader><DialogTitle>Cash Out Profit</DialogTitle></DialogHeader>
        {user?.cashoutEnabled === false ? <div role="status" className="space-y-2"><h2 className="font-semibold">Cashout unavailable</h2><p className="whitespace-pre-wrap text-sm text-muted-foreground">{user.cashoutReason || "Please contact support for information about your account."}</p></div> : <div className="space-y-3">
          <div className="text-xs text-muted-foreground">Available profit: <span className="font-semibold text-foreground">{fmtUsd(available)}</span></div>
          <div>
            <Label>Amount (USD)</Label>
            <Input type="number" min={1} value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" />
            <button className="mt-1 text-[11px] text-primary hover:underline" onClick={() => setAmount(available.toFixed(2))}>Use full amount</button>
          </div>
          <div>
            <Label>Destination</Label>
            <Select value={dest} onValueChange={(v) => setDest(v as "balance" | "crypto")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="balance">Account balance</SelectItem>
                <SelectItem value="crypto">Crypto wallet (Web3)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          {dest === "crypto" && (
            <div>
              <Label>Coin</Label>
              <Select value={coin} onValueChange={setCoin}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{COINS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          <Button className="w-full gradient-primary text-primary-foreground" onClick={submit}>Continue</Button>
        </div>}
      </DialogContent>
    </Dialog>
  );
}