import { useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Search, Check, Globe2 } from "lucide-react";
import { useCurrency, currencyInfo } from "@/lib/currency";
import { supabase } from "@/integrations/supabase/client";
import { cn } from "@/lib/utils";

const COMMON = ["USD", "EUR", "INR", "BSD", "GBP", "CAD", "AUD", "NGN", "ZAR", "AED", "JPY", "CHF", "CNY", "BRL", "MXN", "GHS", "KES"];
const QUICK = ["USD", "EUR", "GBP", "INR", "NGN", "CAD"];

/** Profile Settings → Preferred Account Currency (display only; saved to the account). */
export function CurrencyPreference() {
  const { currency, rates, enabled, setCurrency } = useCurrency();
  const [pick, setPick] = useState(currency);
  const [q, setQ] = useState("");
  const [saving, setSaving] = useState(false);
  const list = useMemo(() => {
    const all = Object.keys(rates).sort();
    const ordered = [...COMMON.filter((c) => rates[c]), ...all.filter((c) => !COMMON.includes(c))];
    const s = q.trim().toLowerCase();
    return ordered.map((c) => ({ code: c, ...currencyInfo(c) })).filter((c) => !s || c.code.toLowerCase().includes(s) || c.name.toLowerCase().includes(s));
  }, [rates, q]);

  if (!enabled || !Object.keys(rates).length) return null;
  const sel = currencyInfo(pick);
  const rate = rates[pick] ?? 1;

  const save = async () => {
    setSaving(true);
    setCurrency(pick);
    const { error } = await supabase.auth.updateUser({ data: { preferred_currency: pick } });
    setSaving(false);
    if (error) toast.error("Saved on this device only — could not save to your account");
    else toast.success(`Amounts will now show in ${pick}`);
  };

  return (
    <Card className="glass-card overflow-hidden p-0">
      <div className="flex flex-wrap items-center gap-4 border-b border-border/60 bg-gradient-to-r from-primary/10 via-transparent to-transparent p-6">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-primary/30 bg-background/60 text-3xl shadow-inner">{sel.flag || <Globe2 className="h-6 w-6 text-primary" />}</div>
        <div className="min-w-0 flex-1">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Preferred Account Currency</div>
          <div className="truncate text-lg font-semibold">{pick} · {sel.name}</div>
          <div className="text-xs text-muted-foreground">1 USD = <span className="font-mono text-foreground">{rate.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span> {pick}</div>
        </div>
        <Button disabled={saving || pick === currency} onClick={save} className="gradient-primary text-primary-foreground">{saving ? "Saving…" : "Save preference"}</Button>
      </div>
      <div className="space-y-4 p-6">
        <div className="flex flex-wrap gap-2">
          {QUICK.filter((c) => rates[c]).map((c) => (
            <button key={c} type="button" onClick={() => setPick(c)}
              className={cn("rounded-full border px-3 py-1 text-xs font-medium transition-colors", pick === c ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/50 hover:bg-muted")}>
              {currencyInfo(c).flag} {c}
            </button>
          ))}
        </div>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search currency (e.g. INR, Euro)" className="pl-9" />
        </div>
        <div className="grid max-h-72 grid-cols-1 gap-2 overflow-y-auto overscroll-contain pr-1 sm:grid-cols-2">
          {list.map((c) => (
            <button key={c.code} type="button" onClick={() => setPick(c.code)}
              className={cn("group flex items-center gap-3 rounded-xl border p-3 text-left text-sm transition-all", pick === c.code ? "border-primary bg-primary/10 shadow-sm" : "border-border/60 hover:border-primary/40 hover:bg-muted/50")}>
              <span className="text-xl">{c.flag}</span>
              <span className="min-w-0 flex-1">
                <span className="block font-mono font-semibold">{c.code}</span>
                <span className="block truncate text-xs text-muted-foreground">{c.name}</span>
              </span>
              {pick === c.code ? <Check className="h-4 w-4 text-primary" /> : <span className="text-xs text-muted-foreground">{c.symbol}</span>}
            </button>
          ))}
          {!list.length && <div className="p-3 text-sm text-muted-foreground">No currency found</div>}
        </div>
      </div>
    </Card>
  );
}
