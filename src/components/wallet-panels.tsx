import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { transferMemberFunds, getTransferFees } from "@/lib/transfers.functions";
import { refreshCloud, persistAccountChanges } from "@/lib/cloud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CoinIcon } from "@/components/coin-icon";
import { useStore, COINS, NETWORKS, COIN_RATES } from "@/lib/store";
import { fmtUsd, useLiveRates } from "@/lib/prices";
import { toast } from "sonner";

const WEB3_ID = "__web3_wallet";

export function Web3FundPanel() {
  const user = useStore((s) => s.currentUser())!;
  const wallet = useStore((s) => s.wallets[user.id]);
  const withdrawToCrypto = useStore((s) => s.withdrawTradingToCrypto);
  const rates = useLiveRates(COIN_RATES);
  const [open, setOpen] = useState(false);
  const [coin, setCoin] = useState<string | null>(null);
  const [amount, setAmount] = useState(100);
  const rate = coin ? (rates[coin]?.price ?? 0) : 0;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
        Move money from your trading balance ({fmtUsd(wallet?.balance ?? 0)}) into your in-app Web3 crypto wallet. Transfers settle instantly at the live market rate.
      </div>
      <Button className="w-full gradient-primary text-primary-foreground" onClick={() => setOpen(true)}>
        Choose a crypto to fund
      </Button>

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setCoin(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{coin ? `Fund ${coin}` : "Select a cryptocurrency"}</DialogTitle>
          </DialogHeader>
          {!coin ? (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {COINS.map((c) => (
                <button
                  key={c}
                  onClick={() => setCoin(c)}
                  className="flex items-center gap-2 rounded-lg border border-border/60 p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-muted/40"
                >
                  <CoinIcon coin={c} size={24} />
                  <div>
                    <div className="font-semibold">{c}</div>
                    <div className="text-[11px] text-muted-foreground">{fmtUsd(rates[c]?.price ?? 0, 2)}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-border/60 p-3">
                <CoinIcon coin={coin} size={32} />
                <div>
                  <div className="font-semibold">{coin}</div>
                  <div className="text-xs text-muted-foreground">Live rate {fmtUsd(rate)}</div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Amount (USD)</Label>
                <Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{rate ? (amount / rate).toFixed(6) : "0"} {coin}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Available balance</span><span className="font-semibold">{fmtUsd(wallet?.balance ?? 0)}</span></div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setCoin(null)}>Back</Button>
                <Button
                  className="flex-1 gradient-primary text-primary-foreground"
                  onClick={() => {
                    const r = withdrawToCrypto(coin, amount);
                    if (!r.ok) { toast.error(r.error!); return; }
                    toast.success(`Funded your ${coin} wallet with ${fmtUsd(amount)}`);
                    setOpen(false); setCoin(null);
                  }}
                >
                  Confirm transfer
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/** Move crypto held in the in-app Web3 wallet into the trading balance. */
export function Web3ToTradingPanel() {
  const user = useStore((s) => s.currentUser())!;
  const balances = useStore((s) => s.cryptoWallets[user.id]) ?? {};
  const fundTrading = useStore((s) => s.fundTradingFromCrypto);
  const rates = useLiveRates(COIN_RATES);
  const [open, setOpen] = useState(false);
  const [coin, setCoin] = useState<string | null>(null);
  const [qty, setQty] = useState(0);
  const rate = coin ? (rates[coin]?.price ?? 0) : 0;
  const held = coin ? (balances[coin] ?? 0) : 0;
  const owned = COINS.filter((c) => (balances[c] ?? 0) > 0);

  return (
    <div className="space-y-4">
      {owned.length === 0 ? (
        <div className="rounded-lg border border-warning/40 bg-warning/10 p-4 text-center text-sm">
          Your Crypto Vault has no funds. Please fund your Crypto Vault balance first.
        </div>
      ) : (
        <>
          <div className="text-sm text-muted-foreground">Pick a token from your Crypto Vault to fund your account at the live market rate.</div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {owned.map((c) => (
              <button key={c} onClick={() => { setCoin(c); setQty(balances[c] ?? 0); setOpen(true); }}
                className="flex items-center gap-2 rounded-lg border border-border/60 p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-muted/40">
                <CoinIcon coin={c} size={24} />
                <div className="min-w-0">
                  <div className="font-semibold">{c}</div>
                  <div className="truncate text-[11px] text-muted-foreground">{(balances[c] ?? 0).toFixed(6)} · {fmtUsd((balances[c] ?? 0) * (rates[c]?.price ?? 0))}</div>
                </div>
              </button>
            ))}
          </div>
        </>
      )}

      <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setCoin(null); }}>
        <DialogContent className="max-h-[85vh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{coin ? `Convert ${coin} to trading balance` : "Select a cryptocurrency"}</DialogTitle>
          </DialogHeader>
          {!coin ? (
            owned.length === 0 ? (
              <div className="py-6 text-center text-sm text-muted-foreground">Your Web3 wallet is empty. Deposit crypto first.</div>
            ) : (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {owned.map((c) => (
                  <button
                    key={c}
                    onClick={() => { setCoin(c); setQty(balances[c] ?? 0); }}
                    className="flex items-center gap-2 rounded-lg border border-border/60 p-3 text-left text-sm transition-colors hover:border-primary/50 hover:bg-muted/40"
                  >
                    <CoinIcon coin={c} size={24} />
                    <div>
                      <div className="font-semibold">{c}</div>
                      <div className="text-[11px] text-muted-foreground">{(balances[c] ?? 0).toFixed(6)}</div>
                    </div>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2 rounded-lg border border-border/60 p-3">
                <CoinIcon coin={coin} size={32} />
                <div>
                  <div className="font-semibold">{coin}</div>
                  <div className="text-xs text-muted-foreground">Live rate {fmtUsd(rate)} · Holding {held.toFixed(6)}</div>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Amount ({coin})</Label>
                <Input type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
              </div>
              <div className="rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Trading balance credit</span><span className="font-semibold">{fmtUsd(Math.max(0, qty) * rate)}</span></div>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" className="flex-1" onClick={() => setCoin(null)}>Back</Button>
                <Button
                  className="flex-1 gradient-primary text-primary-foreground"
                  onClick={() => {
                    const r = fundTrading(coin, qty);
                    if (!r.ok) { toast.error(r.error!); return; }
                    toast.success(`Funded your trading account with ${fmtUsd(qty * rate)}`);
                    setOpen(false); setCoin(null);
                  }}
                >
                  Confirm
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export function WithdrawPanel() {
  const user = useStore(s => s.currentUser());
  const methods = useStore((s) => s.settings.withdrawalMethods);
  const requestWithdrawal = useStore((s) => s.requestWithdrawal);
  const active = methods.filter((m) => m.active);
  const [methodId, setMethodId] = useState(active[0]?.id ?? WEB3_ID);
  const [amount, setAmount] = useState(100);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [requestKey, setRequestKey] = useState<string | null>(null);
  const rates = useLiveRates(COIN_RATES);
  const selectedCoin = values["Coin"];
  const coinRate = selectedCoin ? rates[selectedCoin]?.price ?? 0 : 0;
  const wPct = useStore((s) => s.settings.withdrawFeePct ?? 0);
  const wFlat = useStore((s) => s.settings.withdrawFeeFlat ?? 0);
  const wFee = Math.max(0, amount) * (wPct / 100) + wFlat;
  const method = methodId === WEB3_ID ? undefined : (active.find((m) => m.id === methodId) ?? active[0]);

  const selector = (
    <div className="space-y-1.5">
      <Label>Withdrawal method</Label>
      <Select value={method?.id ?? WEB3_ID} onValueChange={(v) => { setMethodId(v); setValues({}); }}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {active.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
          <SelectItem value={WEB3_ID}>Crypto Wallet (Web3)</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );

  if (user?.withdrawalsEnabled === false) return <div className="space-y-3 rounded-lg border border-warning/40 bg-warning/10 p-4" role="status"><h2 className="font-semibold">Withdrawal currently unavailable</h2><p className="whitespace-pre-wrap text-sm text-muted-foreground">{user.withdrawalReason || "Please contact support for information about your account."}</p></div>;
  if (!method) return <div className="space-y-4">{selector}<Web3FundPanel /></div>;

  return (
    <div className="space-y-4">
      {selector}
      <div className="space-y-1.5"><Label>Amount (USD)</Label><Input type="number" value={amount} onChange={(e) => setAmount(Number(e.target.value))} /></div>
      <div className="space-y-1 rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Withdrawal fee{wPct ? ` (${wPct}%${wFlat ? ` + ${fmtUsd(wFlat)}` : ""})` : ""}</span><span className="font-medium">{wFee > 0 ? fmtUsd(wFee) : "Free"}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmtUsd(Math.max(0, amount - wFee))}</span></div>
      </div>
      {selectedCoin && <div className="text-sm text-muted-foreground">{coinRate ? `≈ ${(Math.max(0, amount - wFee) / coinRate).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${selectedCoin}` : "Live price unavailable"}</div>}
      <div className="grid gap-3">
        {method.fields.map((f) => {
          if (f === "Coin") {
            return (
              <div key={f} className="space-y-1.5">
                <Label>Coin</Label>
                <Select value={values["Coin"] ?? ""} onValueChange={(v) => setValues({ ...values, Coin: v, Network: NETWORKS[v]?.[0] ?? "" })}>
                  <SelectTrigger><SelectValue placeholder="Select a coin" /></SelectTrigger>
                  <SelectContent>{COINS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            );
          }
          if (f === "Network") {
            const nets = NETWORKS[values["Coin"] ?? ""] ?? [];
            return (
              <div key={f} className="space-y-1.5">
                <Label>Network</Label>
                <Select value={values["Network"] ?? ""} onValueChange={(v) => setValues({ ...values, Network: v })} disabled={!nets.length}>
                  <SelectTrigger><SelectValue placeholder={nets.length ? "Select a network" : "Select a coin first"} /></SelectTrigger>
                  <SelectContent>{nets.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            );
          }
          return (
            <div key={f} className="space-y-1.5">
              <Label>{f}</Label>
              <Input value={values[f] ?? ""} onChange={(e) => setValues({ ...values, [f]: e.target.value })} placeholder={f} />
            </div>
          );
        })}
      </div>
      <Button className="w-full gradient-primary text-primary-foreground" loading={saving} onClick={async () => {
        const missing = method.fields.filter((f) => !(values[f] ?? "").trim());
        if (missing.length) { toast.error(`Please fill in: ${missing.join(", ")}`); return; }
        if (selectedCoin && !coinRate) { toast.error("Live price unavailable. Please try again shortly."); return; }
        const details = method.fields.map((f) => `${f}: ${values[f]}`).concat(selectedCoin ? [`Estimated crypto amount: ${Math.max(0, amount - wFee) / coinRate} ${selectedCoin}`, `USD quote: ${coinRate}`] : []).join(" • ");
        const key = requestKey ?? crypto.randomUUID();
        setRequestKey(key);
        const r = requestWithdrawal(amount, method.name, details, key);
        if (!r.ok) { toast.error(r.error ?? "Could not request withdrawal"); setRequestKey(null); return; }
        setSaving(true);
        try {
          await persistAccountChanges();
          setRequestKey(null); setValues({});
          toast.success("Withdrawal request submitted");
        } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save this withdrawal. Please retry."); }
        finally { setSaving(false); }
      }}>Request Withdrawal</Button>
    </div>
  );
}

export function TransferPanel() {
  const settings = useStore((s) => s.settings);
  const transferFunds = useServerFn(transferMemberFunds);
  const loadFees = useServerFn(getTransferFees);
  const [busy, setBusy] = useState(false);
  const [requestId, setRequestId] = useState<string | null>(null);
  useEffect(() => { void loadFees().then(fees => useStore.getState().setTransferFee(fees.pct, fees.flat)).catch(() => toast.error("Could not load current transfer fees")); }, []);
  const [email, setEmail] = useState("");
  const [amount, setAmount] = useState(100);
  const fee = Math.max(0, amount) * (settings.transferFeePct / 100) + settings.transferFeeFlat;
  return (
    <>
      <div><Label>Recipient email</Label><Input type="email" placeholder="user@example.com" disabled={busy} value={email} onChange={(e) => { setEmail(e.target.value); setRequestId(null); }} /></div>
      <div><Label>Amount (USD)</Label><Input type="number" disabled={busy} value={amount} onChange={(e) => { setAmount(Number(e.target.value)); setRequestId(null); }} /></div>
      <div className="space-y-1 rounded-lg border border-border/60 bg-muted/30 p-3 text-sm">
        <div className="flex justify-between"><span className="text-muted-foreground">Recipient receives</span><span className="font-semibold">{fmtUsd(Math.max(0, amount))}</span></div>
        <div className="flex justify-between"><span className="text-muted-foreground">Processing fee ({settings.transferFeePct}% + {fmtUsd(settings.transferFeeFlat)})</span><span className="font-semibold text-warning">{fmtUsd(fee)}</span></div>
        <div className="flex justify-between border-t border-border/50 pt-1"><span className="text-muted-foreground">Total debited from you</span><span className="font-semibold">{fmtUsd(Math.max(0, amount) + fee)}</span></div>
      </div>
      <p className="text-xs text-muted-foreground">The sender pays the processing fee. Transfers between VIET AI accounts settle instantly.</p>
      <Button loading={busy} className="w-full gradient-primary text-primary-foreground" onClick={async () => {
        if (busy) return;
        const id = requestId ?? crypto.randomUUID(); setRequestId(id); setBusy(true);
        try {
          const r = await transferFunds({ data: { email, amount, requestId: id } });
          await refreshCloud();
          toast.success(`Sent ${fmtUsd(amount)} to ${email} (fee ${fmtUsd(r.fee)})`);
          setEmail(""); setRequestId(null);
        } catch (e) { toast.error(e instanceof Error ? e.message : "Transfer could not be completed"); }
        finally { setBusy(false); }
      }}>Send Transfer</Button>
    </>
  );
}
