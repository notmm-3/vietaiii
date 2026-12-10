import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CoinIcon } from "@/components/coin-icon";
import { useStore, COINS, COIN_RATES, NETWORKS, realAddresses } from "@/lib/store";
import { fmtUsd, useLiveRates } from "@/lib/prices";
import { toast } from "sonner";
import { Copy, ChevronDown, ChevronUp, ArrowDownToLine, ArrowUpFromLine, ArrowLeftRight, Wallet, TrendingUp, TrendingDown, ChevronRight, ArrowLeft, Banknote, Activity, Link2, Repeat, MoreHorizontal, SlidersHorizontal, Ban } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { ConnectWalletDialog } from "@/components/connect-wallet-dialog";
import { CryptoFundingTable } from "@/components/crypto-funding-table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export const Route = createFileRoute("/_authenticated/crypto-wallet")({
  head: () => ({ meta: [
    { title: "Crypto Vault — VIET AI" },
    { name: "description", content: "Track your coin balances at live market prices, receive crypto with QR codes, send on-chain and convert to your trading balance." },
    { property: "og:title", content: "Crypto Vault — VIET AI" },
    { property: "og:description", content: "Manage BTC, ETH, USDT, SOL, LTC and DOGE balances on VIET AI with realtime pricing." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

type Action = "receive" | "send" | "convert" | "sell" | "swap";
const isMoreAction = (a: Action | null) => a === "convert" || a === "swap" || a === "sell";

const COUNTRIES = [
  "United States","United Kingdom","Canada","Australia","Germany","France","Spain","Italy","Netherlands","Ireland",
  "Portugal","Switzerland","Sweden","Norway","Denmark","Poland","Austria","Belgium","Finland","Greece",
  "Czechia","Hungary","Romania","Croatia","Estonia","Latvia","Lithuania","Iceland","Malta","Cyprus","Luxembourg",
  "Turkey","United Arab Emirates","Saudi Arabia","Qatar","Kuwait","Bahrain","Oman","Jordan","Lebanon","Israel",
  "South Africa","Nigeria","Ghana","Kenya","Egypt","Morocco","Uganda","Tanzania","Rwanda","Zambia","Zimbabwe","Cameroon","Senegal","Ivory Coast",
  "Brazil","Mexico","Argentina","Colombia","Chile","Peru","Uruguay","Ecuador","Bolivia","Paraguay","Guyana","Suriname",
  "Bahamas","Jamaica","Trinidad and Tobago","Barbados","Belize","Haiti","Dominican Republic","Puerto Rico","Costa Rica","Panama","Honduras","Guatemala","El Salvador","Nicaragua",
  "Saint Lucia","Grenada","Saint Vincent and the Grenadines","Antigua and Barbuda","Saint Kitts and Nevis","Dominica","Guam","Fiji","Papua New Guinea",
  "India","Pakistan","Bangladesh","Sri Lanka","Nepal","Philippines","Indonesia","Malaysia","Singapore","Thailand","Vietnam","Cambodia","Myanmar","Laos","Mongolia","China",
  "Japan","South Korea","New Zealand","Other",
];

const PAYOUT_METHODS: { id: string; label: string; fields: string[]; usOnly?: boolean }[] = [
  { id: "Bank transfer", label: "Bank transfer", fields: ["Bank name", "Account holder", "Account / IBAN number", "SWIFT / routing"] },
  { id: "Western Union", label: "Western Union", fields: ["Receiver full name", "City", "Phone number"] },
  { id: "MoneyGram", label: "MoneyGram", fields: ["Receiver full name", "City", "Phone number"] },
  { id: "Skrill", label: "Skrill", fields: ["Skrill email"] },
  { id: "PayPal", label: "PayPal", fields: ["PayPal email"] },
  { id: "Zelle", label: "Zelle", fields: ["Zelle email or phone", "Account holder"], usOnly: true },
  { id: "Venmo", label: "Venmo", fields: ["Venmo username", "Account holder"], usOnly: true },
];

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const cryptoWallets = useStore((s) => s.cryptoWallets);
  const featureEnabled = useStore((s) => s.featureEnabled);
  const navigate = useNavigate();
  const enabled = featureEnabled("cryptoWallet", user.id);

  useEffect(() => { if (!enabled) navigate({ to: "/dashboard" }); }, [enabled, navigate]);

  const rates = useLiveRates(COIN_RATES);
  const priceOf = (c: string) => rates[c]?.price ?? 0;

  const holdings = cryptoWallets[user.id] ?? {};
  const totalUsd = COINS.reduce((sum, c) => sum + (holdings[c] ?? 0) * priceOf(c), 0);
  const [openCoin, setOpenCoin] = useState<string | null>(null);
  const tokenKey = `vault_tokens_${user.id}`;
  const [enabledTokens, setEnabledTokens] = useState<string[]>(() => COINS.slice(0, 3));
  const [manageOpen, setManageOpen] = useState(false);
  useEffect(() => {
    try { const v = JSON.parse(localStorage.getItem(tokenKey) || "null"); if (Array.isArray(v)) setEnabledTokens(v.filter((c: string) => (COINS as readonly string[]).includes(c))); } catch { /* ignore */ }
  }, [tokenKey]);
  const toggleToken = (c: string) => setEnabledTokens((prev) => {
    const next = prev.includes(c) ? prev.filter((x) => x !== c) : [...prev, c];
    try { localStorage.setItem(tokenKey, JSON.stringify(next)); } catch { /* ignore */ }
    return next;
  });
  const visibleCoins = COINS.filter((c) => enabledTokens.includes(c));
  const [action, setAction] = useState<Action | null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connected, setConnected] = useState<string | null>(null);

  if (!enabled) return null;

  if (openCoin) {
    return (
      <CoinPage
        coin={openCoin}
        price={priceOf(openCoin)}
        change={rates[openCoin]?.change24h ?? 0}
        onBack={() => setOpenCoin(null)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Crypto Vault</h1>
          <p className="text-sm text-muted-foreground">Select a coin to open its full page.</p>
        </div>
        <div className="flex items-center gap-2">
          {connected && <Badge className="bg-success/20 text-success">{connected} connected</Badge>}
          <Button className="gradient-primary text-primary-foreground" onClick={() => setConnectOpen(true)}>
            <Link2 className="mr-1.5 h-4 w-4" /> {connected ? "Connect another wallet" : "Connect Wallet"}
          </Button>
        </div>
      </div>
      <ConnectWalletDialog open={connectOpen} onOpenChange={setConnectOpen} onConnected={setConnected} />


      <Card className="relative overflow-hidden border-primary/20 p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative space-y-5">
          <div>
            <div className="flex items-center gap-2 text-xs uppercase tracking-widest text-muted-foreground">
              <Wallet className="h-3.5 w-3.5" /> Total crypto value
            </div>
            <div className="font-[Space_Grotesk] break-all text-2xl font-bold leading-tight gradient-text sm:text-3xl">{fmtUsd(totalUsd)}</div>
            <div className="mt-1 flex items-center gap-1 text-xs text-success">
              <Activity className="h-3.5 w-3.5" /> Realtime prices across {COINS.length} assets
            </div>
          </div>
          <WalletActions onAction={setAction} />
          {action && <QuickAction action={action} rates={rates} onDone={() => setAction(null)} />}
        </div>
      </Card>

      {!isMoreAction(action) && <Card className="p-0">
        <div className="flex items-center justify-between border-b border-border/60 px-5 py-4">
          <div className="font-semibold">Your assets</div>
          <span className="text-xs text-muted-foreground">{visibleCoins.length} of {COINS.length} tokens · live</span>
        </div>
        <div className="divide-y divide-border/50">
          {visibleCoins.map((c) => {
            const amt = holdings[c] ?? 0;
            const price = priceOf(c);
            const usd = amt * price;
            const share = totalUsd > 0 ? (usd / totalUsd) * 100 : 0;
            const chg = rates[c]?.change24h ?? 0;
            return (
              <button
                key={c}
                type="button"
                onClick={() => setOpenCoin(c)}
                className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-muted/40"
              >
                <CoinIcon coin={c} size={38} />
                <div className="min-w-[120px]">
                  <div className="font-semibold">{c}</div>
                  <div className="flex items-center gap-1 text-xs">
                    <span className="text-muted-foreground">{fmtUsd(price, price < 1 ? 4 : 2)}</span>
                    <span className={chg >= 0 ? "text-success" : "text-destructive"}>{chg >= 0 ? "+" : ""}{chg.toFixed(2)}%</span>
                  </div>
                </div>
                <div className="hidden flex-1 sm:block">
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                    <div className="h-full rounded-full gradient-primary" style={{ width: `${Math.min(100, share)}%` }} />
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground">{share.toFixed(1)}% of portfolio</div>
                </div>
                <div className="ml-auto text-right">
                  <div className="font-semibold">{amt.toLocaleString(undefined, { maximumFractionDigits: 6 })}</div>
                  <div className="text-xs text-muted-foreground">{fmtUsd(usd)}</div>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </button>
            );
          })}
        </div>
        <div className="border-t border-border/60 p-3">
          <Button variant="ghost" className="w-full" onClick={() => setManageOpen(true)}>
            <SlidersHorizontal className="mr-1 h-4 w-4" /> Manage tokens
          </Button>
        </div>
      </Card>}
      <VaultFundingHistory />

      <Dialog open={manageOpen} onOpenChange={setManageOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-md">
          <DialogHeader><DialogTitle>Manage tokens</DialogTitle></DialogHeader>
          <div className="divide-y divide-border/50">
            {COINS.map((c) => (
              <div key={c} className="flex items-center gap-3 py-2.5">
                <CoinIcon coin={c} size={28} />
                <div className="flex-1">
                  <div className="font-semibold">{c}</div>
                  <div className="text-xs text-muted-foreground">{fmtUsd(priceOf(c), priceOf(c) < 1 ? 4 : 2)}</div>
                </div>
                <Switch checked={enabledTokens.includes(c)} onCheckedChange={() => toggleToken(c)} />
              </div>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function VaultFundingHistory() {
  const user = useStore((s) => s.currentUser())!;
  const cryptoTxs = useStore((s) => s.cryptoTxs);
  const mine = cryptoTxs.filter((t) => t.userId === user.id);
  // Pending vault deposits stay admin-only until confirmed; withdrawals retain their complete status history.
  const deposits = mine.filter((t) => t.kind === "crypto_deposit" && t.status === "completed");
  const withdrawals = mine.filter((t) => t.kind === "crypto_withdraw");
  return (
    <Card className="glass-card p-4 md:p-5">
      <div className="mb-5"><h2 className="font-[Space_Grotesk] text-lg font-semibold">Vault funding activity</h2><p className="mt-1 text-xs text-muted-foreground">Switch between deposits and withdrawals, then open any row for its full details.</p></div>
      <Tabs defaultValue="deposits" className="space-y-4">
        <TabsList className="grid h-auto w-full grid-cols-2 gap-1">
          <TabsTrigger value="deposits" className="gap-2 py-2">Vault deposits <span className="text-[10px] opacity-70">{deposits.length}</span></TabsTrigger>
          <TabsTrigger value="withdrawals" className="gap-2 py-2">Vault withdrawals <span className="text-[10px] opacity-70">{withdrawals.length}</span></TabsTrigger>
        </TabsList>
        <TabsContent value="deposits" className="mt-0"><CryptoFundingTable requests={deposits} emptyMessage="No confirmed Crypto Vault deposits yet." /></TabsContent>
        <TabsContent value="withdrawals" className="mt-0"><CryptoFundingTable requests={withdrawals} emptyMessage="No Crypto Vault withdrawals yet." /></TabsContent>
      </Tabs>
    </Card>
  );
}

function WalletActions({ onAction }: { onAction: (a: Action) => void }) {
  const [more, setMore] = useState(false);
  const cls = "h-auto flex-col gap-1 py-3";
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <Button variant="outline" className={cls} onClick={() => onAction("receive")}><ArrowDownToLine className="h-4 w-4" /><span className="text-[11px]">Receive</span></Button>
        <Button variant="outline" className={cls} onClick={() => onAction("send")}><ArrowUpFromLine className="h-4 w-4" /><span className="text-[11px]">Send</span></Button>
        <Button variant="outline" className={cls} onClick={() => setMore(true)}><MoreHorizontal className="h-4 w-4" /><span className="text-[11px]">More</span></Button>
      </div>
      {more && (
        <div className="fixed inset-0 z-50 overflow-y-auto overscroll-contain bg-background page-enter">
          <div className="mx-auto w-full max-w-2xl space-y-6 p-4 md:p-8">
            <div className="flex items-center gap-3">
              <Button variant="ghost" size="icon" onClick={() => setMore(false)} aria-label="Back"><ArrowLeft className="h-5 w-5" /></Button>
              <h1 className="keep-heading text-xl font-bold">More actions</h1>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {([
                ["convert", "Transfer", "Move funds between your vault and trading account", ArrowLeftRight],
                ["swap", "Swap", "Exchange one coin for another", Repeat],
                ["sell", "Sell", "Sell crypto to your bank or cash method", Banknote],
              ] as const).map(([a, title, desc, Icon]) => (
                <button key={a} onClick={() => { setMore(false); onAction(a as Action); }}
                  className="glass-card flex w-full flex-col items-center gap-2 rounded-xl p-4 text-center transition hover:bg-muted/40">
                  <div className="gradient-primary flex h-12 w-12 items-center justify-center rounded-full text-primary-foreground"><Icon className="h-5 w-5" /></div>
                  <div className="font-semibold">{title}</div><div className="text-[11px] text-muted-foreground">{desc}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Coin picker + action form used from the balance card at the top of the page. */
function QuickAction({ action, rates, onDone }: { action: Action; rates: Record<string, { price: number }>; onDone: () => void }) {
  const [coin, setCoin] = useState<string>(COINS[0]);
  return (
    <div className="space-y-3 rounded-xl border border-border/60 bg-background/60 p-4">
      <div className="space-y-1.5">
        <Label>Coin</Label>
        <Select value={coin} onValueChange={setCoin}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>{COINS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <ActionPanel coin={coin} action={action} price={rates[coin]?.price ?? 0} onDone={onDone} />
    </div>
  );
}

function CoinPage({ coin, price, change, onBack }: { coin: string; price: number; change: number; onBack: () => void }) {
  const user = useStore((s) => s.currentUser())!;
  const cryptoWallets = useStore((s) => s.cryptoWallets);
  const cryptoTxs = useStore((s) => s.cryptoTxs);
  const [action, setAction] = useState<Action | null>(null);

  const amt = cryptoWallets[user.id]?.[coin] ?? 0;
  const txs = useMemo(
    () => cryptoTxs.filter((t) => t.userId === user.id && t.coin === coin && (t.kind !== "crypto_deposit" || t.status === "completed")),
    [cryptoTxs, user.id, coin],
  );

  return (
    <div className="space-y-6">
      <Button variant="ghost" size="sm" className="-ml-2" onClick={onBack}><ArrowLeft className="mr-1.5 h-4 w-4" /> All assets</Button>

      <Card className="relative overflow-hidden border-primary/20 p-6">
        <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-primary/20 blur-3xl" />
        <div className="relative space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <CoinIcon coin={coin} size={48} />
            <div>
              <div className="font-[Space_Grotesk] text-xl font-bold">{coin}</div>
              <div className="flex items-center gap-1 text-sm">
                <span className="text-muted-foreground">{fmtUsd(price, price < 1 ? 4 : 2)}</span>
                <span className={`flex items-center gap-0.5 ${change >= 0 ? "text-success" : "text-destructive"}`}>
                  {change >= 0 ? <TrendingUp className="h-3.5 w-3.5" /> : <TrendingDown className="h-3.5 w-3.5" />}
                  {change >= 0 ? "+" : ""}{change.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="ml-auto text-right">
              <div className="text-xs uppercase tracking-widest text-muted-foreground">Balance</div>
              <div className="font-[Space_Grotesk] text-2xl font-bold">{amt.toLocaleString(undefined, { maximumFractionDigits: 8 })} {coin}</div>
              <div className="text-sm text-muted-foreground">{fmtUsd(amt * price)}</div>
            </div>
          </div>

          <WalletActions onAction={setAction} />

          {action && <ActionPanel coin={coin} action={action} price={price} onDone={() => setAction(null)} />}
        </div>
      </Card>

      {!isMoreAction(action) && <Card className="p-0">
        <div className="border-b border-border/60 px-5 py-4 font-semibold">{coin} transaction history</div>
        <div className="divide-y divide-border/50">
          {txs.length === 0 && <div className="px-4 py-10 text-center text-sm text-muted-foreground">No {coin} activity yet</div>}
          {txs.map((t) => (
            <div key={t.id} className="flex items-center justify-between px-5 py-3 text-sm">
              <div>
                <div className="font-medium capitalize">{t.kind === "crypto_deposit" || t.kind === "to_wallet" ? "Receive" : t.kind === "crypto_withdraw" || t.kind === "to_trading" ? "Sent out" : "Swap"}</div>
                <div className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleString()}</div>
              </div>
              <div className="text-right">
                <div className="font-semibold">{t.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} {t.coin}</div>
                <Badge variant="outline" className={t.status === "completed" ? "text-success" : t.status === "rejected" ? "text-destructive" : "text-warning"}>{t.status}</Badge>
              </div>
            </div>
          ))}
        </div>
      </Card>}
    </div>
  );
}

function ActionPanel({ coin, action, price, onDone }: { coin: string; action: Action; price: number; onDone: () => void }) {
  const cryptoDepositRequest = useStore((s) => s.cryptoDepositRequest);
  const cryptoWithdrawRequest = useStore((s) => s.cryptoWithdrawRequest);
  const fundTradingFromCrypto = useStore((s) => s.fundTradingFromCrypto);
  const withdrawTradingToCrypto = useStore((s) => s.withdrawTradingToCrypto);
  const sellCryptoToCash = useStore((s) => s.sellCryptoToCash);
  const swapCrypto = useStore((s) => s.swapCrypto);
  const depositIntent = useStore((s) => s.depositIntent);

  const [usd, setUsd] = useState(500);
  const [amount, setAmount] = useState(0.01);
  const [address, setAddress] = useState("");
  const [rawGenerated, setGenerated] = useState<{ address: string; amount: number; network?: string } | null>(null);
  const walletPool = useStore((s) => s.settings.depositAddresses);
  const coinAddresses = useMemo(
    () => realAddresses(walletPool).filter((a) => a.active && a.coin === coin),
    [walletPool, coin],
  );
  const generated = rawGenerated && coinAddresses.some((a) => a.address.trim() === rawGenerated.address.trim()) ? { ...rawGenerated, address: rawGenerated.address.trim() } : null;
  const [network, setNetwork] = useState<string>(NETWORKS[coin]?.[0] ?? "");
  useEffect(() => {
    const firstValidNet = realAddresses(useStore.getState().settings.depositAddresses).find(
      (a) => a.active && a.coin === coin,
    )?.network;
    setNetwork(firstValidNet ?? (NETWORKS[coin]?.[0] ?? ""));
    setGenerated(null);
  }, [coin]);
  const networkAvailable = coinAddresses.length > 0 && (!network || coinAddresses.some((a) => a.network === network));
  const [dest, setDest] = useState<"trading" | "cash">("trading");
  const [country, setCountry] = useState("");
  const [swapTo, setSwapTo] = useState("");
  const swapRates = useLiveRates(COIN_RATES);
  const toRate = swapRates[swapTo]?.price ?? 0;
  const [payoutId, setPayoutId] = useState("Bank transfer");
  const [payoutFields, setPayoutFields] = useState<Record<string, string>>({});
  const availablePayouts = PAYOUT_METHODS.filter((m) => !m.usOnly || country === "United States");
  const payout = availablePayouts.find((m) => m.id === payoutId);

  return (
    <div className="space-y-4 rounded-xl border border-border/60 bg-background/60 p-4">
      {action === "receive" && coinAddresses.length === 0 && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-center space-y-2">
          <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-destructive/15 text-destructive">
            <Ban className="h-5 w-5" />
          </div>
          <div className="font-[Space_Grotesk] text-sm font-semibold text-foreground">
            Token unavailable for receiving
          </div>
        </div>
      )}

      {action === "receive" && coinAddresses.length > 0 && (
        <>
          <div className="space-y-1.5">
            <Label>Network</Label>
            <Select value={network} onValueChange={(v) => { setNetwork(v); setGenerated(null); }}>
              <SelectTrigger><SelectValue placeholder="Select a network" /></SelectTrigger>
              <SelectContent>{(NETWORKS[coin] ?? []).map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {!networkAvailable ? (
            <div className="rounded-lg border border-warning/30 bg-warning/5 p-3.5 text-xs text-warning">
              <div className="font-semibold">Token unavailable for receiving on {network}</div>
              <p className="mt-1 text-muted-foreground">Switch networks above to view an available {coin} receiving address.</p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5"><Label>Amount (USD)</Label><Input type="number" value={usd} onChange={(e) => { setUsd(Number(e.target.value)); setGenerated(null); }} /></div>
              <div className="text-xs text-muted-foreground">≈ {(price > 0 ? usd / price : 0).toLocaleString(undefined, { maximumFractionDigits: 8 })} {coin} at the current market price</div>
              {!generated && usd > 0 && <div className="text-[11px] text-muted-foreground">Generate a new address for this amount.</div>}
              <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
                const r = cryptoDepositRequest(coin, usd, network || undefined);
                if (!r.ok) { toast.error(r.error!); return; }
                if (!r.address) { toast.error("Token unavailable for receiving on this network."); return; }
                setGenerated({ address: r.address, amount: r.amount ?? 0, network: r.network ?? network });
                // Silently let admin see the intended deposit (user, email, amount, address) — no user-facing notice.
                depositIntent(usd, coin, r.network ?? network, r.address);
                toast.success("Wallet address assigned to you");
              }}>Generate {coin} address</Button>
              {generated && (
                <div className="space-y-3 rounded-lg bg-muted/30 p-4 text-sm">
                  <div className="flex justify-between"><span className="text-muted-foreground">Coin / network</span><span className="font-semibold">{coin} · {generated.network || "—"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Send exactly</span><span className="font-semibold">{generated.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} {coin}</span></div>
                  <div className="flex justify-center rounded-lg bg-white p-3"><QRCodeSVG value={generated.address} size={148} /></div>
                  <div className="break-all rounded bg-background/60 p-2 text-center font-mono text-xs">{generated.address}</div>
                  <Button variant="outline" size="sm" className="w-full" onClick={() => { void navigator.clipboard.writeText(generated.address); toast.success("Address copied"); }}>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy address
                  </Button>
                  <p className="text-xs text-muted-foreground">Send only {coin} using the {generated.network || "selected"} network to this address. It stays reserved for you for 30 minutes.</p>
                </div>
              )}
            </>
          )}
        </>
      )}


      {action === "send" && (
        <>
          <div className="space-y-1.5"><Label>Amount ({coin})</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
          <div className="text-xs text-muted-foreground">≈ {fmtUsd(amount * price)}</div>
          <div className="space-y-1.5"><Label>Destination address</Label><Input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Paste external wallet address" /></div>
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            const r = cryptoWithdrawRequest(coin, amount, address);
            if (!r.ok) { toast.error(r.error!); return; }
            setAddress("");
            toast.success("Withdrawal submitted for processing");
            onDone();
          }}>Send {coin}</Button>
        </>
      )}

      {action === "convert" && (
        <>
          <div className="space-y-1.5"><Label>Amount</Label><Input type="number" value={usd} onChange={(e) => setUsd(Number(e.target.value))} /></div>
          <div className="grid gap-2">
            <Button variant="outline" onClick={() => {
              const r = fundTradingFromCrypto(coin, usd);
              if (!r.ok) { toast.error(r.error!); return; }
              toast.success("Moved to trading balance"); onDone();
            }}>{coin} → Trading balance</Button>
            <Button variant="outline" onClick={() => {
              const r = withdrawTradingToCrypto(coin, usd);
              if (!r.ok) { toast.error(r.error!); return; }
              toast.success("Moved to crypto wallet"); onDone();
            }}>Trading balance → {coin}</Button>
          </div>
          <p className="text-xs text-muted-foreground">Transferring to trading balance treats the amount as {coin}; transferring back treats it as USD.</p>
        </>
      )}

      {action === "swap" && (
        <>
          <div className="space-y-1.5"><Label>Amount ({coin})</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
          <div className="space-y-1.5">
            <Label>Swap to</Label>
            <Select value={swapTo} onValueChange={setSwapTo}>
              <SelectTrigger><SelectValue placeholder="Select a coin" /></SelectTrigger>
              <SelectContent className="max-h-64">{COINS.filter((c) => c !== coin).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          {swapTo && (
            <div className="rounded-lg bg-muted/30 p-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{(price > 0 && toRate > 0 ? (amount * price) / toRate : 0).toLocaleString(undefined, { maximumFractionDigits: 8 })} {swapTo}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Value</span><span>{fmtUsd(amount * price)}</span></div>
            </div>
          )}
          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            if (!swapTo) { toast.error("Select the coin to swap into"); return; }
            const r = swapCrypto(coin, swapTo, amount);
            if (!r.ok) { toast.error(r.error!); return; }
            toast.success(`Swapped ${amount} ${coin} to ${swapTo}`);
            onDone();
          }}>Swap {coin}{swapTo ? ` → ${swapTo}` : ""}</Button>
        </>
      )}

      {action === "sell" && (
        <>
          <div className="space-y-1.5"><Label>Amount to sell ({coin})</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
          <div className="rounded-lg bg-muted/30 p-3 text-sm">
            <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmtUsd(amount * price)}</span></div>
            <div className="flex justify-between"><span className="text-muted-foreground">Live rate</span><span>{fmtUsd(price, price < 1 ? 4 : 2)} / {coin}</span></div>
          </div>

          <div className="space-y-1.5">
            <Label>Sell to</Label>
            <Select value={dest} onValueChange={(v) => setDest(v as "trading" | "cash")}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="trading">Trading balance</SelectItem>
                <SelectItem value="cash">Bank account / cash payout</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {dest === "cash" && (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label>Country</Label>
                <Select value={country} onValueChange={(v) => { setCountry(v); if (v !== "United States" && (payoutId === "Zelle" || payoutId === "Venmo")) setPayoutId("Bank transfer"); }}>
                  <SelectTrigger><SelectValue placeholder="Select your country" /></SelectTrigger>
                  <SelectContent className="max-h-64">{COUNTRIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Payout method</Label>
                <Select value={payoutId} onValueChange={(v) => { setPayoutId(v); setPayoutFields({}); }} disabled={!country}>
                  <SelectTrigger><SelectValue placeholder={country ? "Select a payout method" : "Select your country first"} /></SelectTrigger>
                  <SelectContent>
                    {availablePayouts.map((m) => <SelectItem key={m.id} value={m.id}>{m.label}</SelectItem>)}
                  </SelectContent>
                </Select>
                {country === "United States" && <p className="text-[11px] text-muted-foreground">Zelle and Venmo are available for US accounts.</p>}
              </div>
              {payout?.fields.map((f) => (
                <div key={f} className="space-y-1.5">
                  <Label>{f}</Label>
                  <Input value={payoutFields[f] ?? ""} onChange={(e) => setPayoutFields({ ...payoutFields, [f]: e.target.value })} placeholder={f} />
                </div>
              ))}
            </div>
          )}

          <Button className="w-full gradient-primary text-primary-foreground" onClick={() => {
            if (dest === "trading") {
              const r = fundTradingFromCrypto(coin, amount);
              if (!r.ok) { toast.error(r.error!); return; }
              toast.success(`Sold ${amount} ${coin} to your trading balance`); onDone();
              return;
            }
            if (!payout) { toast.error("Select a payout method"); return; }
            const missing = payout.fields.filter((f) => !(payoutFields[f] ?? "").trim());
            if (missing.length) { toast.error(`Please fill in: ${missing.join(", ")}`); return; }
            const details = payout.fields.map((f) => `${f}: ${payoutFields[f]}`).join(" • ");
            const r = sellCryptoToCash(coin, amount, { method: payout.id, country, details });
            if (!r.ok) { toast.error(r.error!); return; }
            setPayoutFields({});
            toast.success(`Sale submitted — ${fmtUsd(amount * price)} will be paid out via ${payout.label}`);
            onDone();
          }}>{dest === "cash" ? "Sell & request payout" : `Sell ${coin}`}</Button>
        </>
      )}
    </div>
  );
}
