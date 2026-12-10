import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Settings } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { adminGetBalances } from "@/lib/cloud.functions";
import { setAccountBalance } from "@/lib/cloud";
import { ACCOUNT_BALANCE_TARGETS, type AccountBalanceTarget } from "@/lib/balance-edits";
import { COINS, useStore } from "@/lib/store";
import { fmtUsd } from "@/lib/prices";

const LABELS: Record<AccountBalanceTarget, string> = {
  balance: "Trading balance", profit: "Total profit", withdrawal: "Total withdrawal",
  bonus: "Bonus balance", referral: "Referral balance", crypto: "Crypto Vault balance",
};
type Balances = Awaited<ReturnType<typeof adminGetBalances>>;

export function AdminBalanceEditor({ userId, initialTarget = "balance", value }: { userId: string; initialTarget?: AccountBalanceTarget; value?: string }) {
  const user = useStore(s => s.users.find(u => u.id === userId));
  const load = useServerFn(adminGetBalances);
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<AccountBalanceTarget>(initialTarget);
  const [coin, setCoin] = useState("USDT");
  const [balances, setBalances] = useState<Balances | null>(null);
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const currentAmount = target === "crypto" ? balances?.crypto[coin] ?? 0 : balances?.[target] ?? 0;
  const tokens = Array.from(new Set([...COINS, ...Object.keys(balances?.crypto ?? {})]));
  const refresh = async () => {
    setLoading(true); setError(""); setBalances(null);
    try {
      const next = await load({ data: { userId } });
      setBalances(next);
      setTarget(initialTarget);
      setAmount(String(initialTarget === "crypto" ? next.crypto[coin] ?? 0 : next[initialTarget]));
    } catch (e) { setError(e instanceof Error ? e.message : "Could not load balances"); }
    finally { setLoading(false); }
  };
  return <Dialog open={open} onOpenChange={next => { if (saving) return; setOpen(next); if (next) void refresh(); }}>
    <DialogTrigger asChild><Button size="sm" variant={value ? "ghost" : "outline"} className={value ? "h-auto px-0 py-1 font-semibold" : ""} aria-label={value ? `Edit ${LABELS[initialTarget].toLowerCase()}` : "Edit balances"}>
      {value ?? "Edit balances"}<Settings className="ml-2 h-3.5 w-3.5 text-muted-foreground" />
    </Button></DialogTrigger>
    <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle>Edit account balances</DialogTitle><div className="break-all text-sm text-muted-foreground">{user?.email}</div></DialogHeader>
      {loading ? <div className="space-y-3"><Skeleton className="h-10" /><Skeleton className="h-20" /><Skeleton className="h-10" /></div> : error ? <div className="space-y-3"><p className="text-sm text-destructive">{error}</p><Button variant="outline" onClick={() => void refresh()}>Retry</Button></div> : <>
        <div><Label>Balance</Label><Select value={target} onValueChange={next => {
          const selected = ACCOUNT_BALANCE_TARGETS.find(t => t === next);
          if (!selected) return;
          setTarget(selected); setAmount(String(selected === "crypto" ? balances?.crypto[coin] ?? 0 : balances?.[selected] ?? 0));
        }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{ACCOUNT_BALANCE_TARGETS.map(t => <SelectItem key={t} value={t}>{LABELS[t]}</SelectItem>)}</SelectContent></Select></div>
        {target === "crypto" && <div><Label>Token</Label><Select value={coin} onValueChange={next => { setCoin(next); setAmount(String(balances?.crypto[next] ?? 0)); }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{tokens.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent></Select></div>}
        <div className="flex items-center justify-between border-y border-border py-3 text-sm"><span className="text-muted-foreground">Current balance</span><span className="font-semibold">{target === "crypto" ? `${currentAmount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${coin}` : fmtUsd(currentAmount)}</span></div>
        <div><Label htmlFor={`balance-amount-${userId}-${initialTarget}`}>New amount ({target === "crypto" ? coin : "USD"})</Label><Input id={`balance-amount-${userId}-${initialTarget}`} type="number" min={0} step="any" value={amount} onChange={e => setAmount(e.target.value)} /></div>
        <Button loading={saving} disabled={!balances || amount.trim() === ""} onClick={async () => {
          setSaving(true);
          try { await setAccountBalance(userId, target, Number(amount), target === "crypto" ? coin : undefined); setOpen(false); toast.success("Balance saved"); }
          catch (e) { toast.error(e instanceof Error ? e.message : "Could not save balance"); }
          finally { setSaving(false); }
        }}>Save balance</Button>
      </>}
    </DialogContent>
  </Dialog>;
}