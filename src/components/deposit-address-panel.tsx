import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore, COIN_RATES, poolBackedMethods, type DepositAddress } from "@/lib/store";
import { fmtUsd, useLiveRates } from "@/lib/prices";
import { activeFx, useCurrency } from "@/lib/currency";
import { toast } from "sonner";
import { persistAccountChanges } from "@/lib/cloud";
import { DepositSubmittedDialog, liveAddress } from "@/components/deposit-submitted-dialog";
import { Copy, ShieldAlert, QrCode } from "lucide-react";

/**
 * Deposit flow: pick an admin-configured payment method, get a random address
 * from that network's pool, scan the auto-generated QR code, then confirm.
 */
export function DepositAddressPanel({ onConfirm }: { onConfirm?: (usd: number) => void }) {
  const methods = useStore((s) => s.settings.paymentMethods);
  const pool = useStore((s) => s.settings.depositAddresses);
  const randomDepositAddress = useStore((s) => s.randomDepositAddress);
  const requestDeposit = useStore((s) => s.requestDeposit);
  const depositIntent = useStore((s) => s.depositIntent);

  const active = useMemo(() => poolBackedMethods(methods, pool), [methods, pool]);
  const [methodId, setMethodId] = useState(active[0]?.id ?? "");
  const method = active.find((m) => m.id === methodId) ?? active[0];
  useCurrency((s) => s.currency);
  const fx = activeFx();
  const [amount, setAmount] = useState(500);
  const [entry, setEntry] = useState(() => String(Math.round(500 * activeFx().rate * 100) / 100));
  const feePct = useStore((s) => s.settings.depositFeePct ?? 0);
  const feeFlat = useStore((s) => s.settings.depositFeeFlat ?? 0);
  const fee = Math.max(0, amount) * (feePct / 100) + feeFlat;
  const total = amount + fee;
  const [drawn, setAddr] = useState<DepositAddress | null>(null);
  const addr = liveAddress(drawn, pool);
  const [done, setDone] = useState(false);
  const [submissionKey, setSubmissionKey] = useState("");
  const [saving, setSaving] = useState(false);

  const rates = useLiveRates(COIN_RATES);
  const rate = method ? (rates[method.coin]?.price ?? 0) : 0;
  const coinAmount = rate > 0 ? total / rate : 0;

  const draw = () => {
    if (!method) return;
    const a = randomDepositAddress(method.coin, method.network);
    if (!a) { toast.error("No wallet address is available for this network yet. Please choose another method."); return; }
    setAddr(a);
    setSubmissionKey(crypto.randomUUID());
    // Silently let admin see the intended deposit (user, email, amount, address) — no user-facing notice.
    depositIntent(amount, method.coin, method.network, a.address);
  };

  if (!method) {
    return <div className="rounded-xl border border-border/60 bg-muted/30 p-6 text-center text-sm text-muted-foreground">No payment methods are enabled right now.</div>;
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <DepositSubmittedDialog open={done} onOpenChange={setDone} />
      <div className="space-y-4">
        <div className="space-y-1.5">
          <Label>Payment method</Label>
          <Select value={method.id} onValueChange={(v) => { setMethodId(v); setAddr(null); }}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              {active.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} · {m.network}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label>Amount ({fx.code})</Label>
          <Input type="number" value={entry} onChange={(e) => { setEntry(e.target.value); setAmount((Number(e.target.value) || 0) / fx.rate); setAddr(null); }} />
          <div className="flex flex-wrap gap-2 pt-1">
            {[100, 500, 1000, 5000].map((v) => <Button key={v} variant="outline" size="sm" onClick={() => { setAmount(v); setEntry(String(Math.round(v * fx.rate * 100) / 100)); setAddr(null); }}>{fmtUsd(v, 0)}</Button>)}
          </div>
        </div>
        <div className="space-y-1 rounded-xl border border-border/60 bg-muted/30 p-3 text-sm">
          <div className="flex justify-between"><span className="text-muted-foreground">Network</span><span className="font-medium">{method.network}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Minimum deposit</span><span className="font-medium">{fmtUsd(method.minDeposit)}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Deposit fee{feePct ? ` (${feePct}%${feeFlat ? ` + ${fmtUsd(feeFlat)}` : ""})` : ""}</span><span className="font-medium">{fee > 0 ? fmtUsd(fee) : "Free"}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">Total incl. fee (USD)</span><span className="font-semibold">{total.toLocaleString("en-US", { style: "currency", currency: "USD" })}</span></div>
          <div className="flex justify-between"><span className="text-muted-foreground">You send</span><span className="text-right font-semibold">{rate > 0 ? `${coinAmount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${method.coin}` : "Live price unavailable"}<span className="block text-xs font-normal text-muted-foreground">≈ {fmtUsd(total)}</span></span></div>
        </div>
        {!addr && (
          <Button className="w-full gradient-primary text-primary-foreground" disabled={!rate || saving} onClick={draw}>
            <QrCode className="mr-1.5 h-4 w-4" /> Get deposit address
          </Button>
        )}
      </div>

      <div className="rounded-2xl border border-border/60 bg-card/60 p-5">
        {!addr ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center gap-3 text-center text-sm text-muted-foreground">
            <QrCode className="h-10 w-10 opacity-40" />
            Choose a method and generate an address — a QR code appears here instantly.
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">{addr.coin} · {addr.network}</Badge>
            </div>
            <div className="flex justify-center rounded-xl bg-white p-4">
              <QRCodeSVG value={addr.address} size={168} includeMargin={false} />
            </div>
            <div className="break-all rounded-lg bg-muted/50 p-3 text-center font-mono text-xs">{addr.address}</div>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(addr.address); toast.success("Address copied"); }}>
                <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
              </Button>
              <Button className="gradient-primary text-primary-foreground" loading={saving} disabled={!rate} onClick={async () => {
                if (!Number.isFinite(amount) || amount <= 0) { toast.error("Enter a valid amount"); return; }
                if (amount < method.minDeposit) { toast.error(`Minimum deposit is ${fmtUsd(method.minDeposit)}`); return; }
                setSaving(true);
                try {
                  requestDeposit(total, { clientKey: submissionKey, method: method.name, address: `${addr.address} • Coin: ${method.coin} • Network: ${method.network}`, fee });
                  await persistAccountChanges();
                  onConfirm?.(amount);
                  setAddr(null);
                  setDone(true);
                } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save this deposit. Please retry."); }
                finally { setSaving(false); }
              }}>I have paid</Button>
            </div>
            <p className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
              {method.instructions ?? `Send only ${method.coin} over ${method.network} to this address. Funds sent on another network are unrecoverable.`} This address is reserved for you for 30 minutes.
            </p>

          </div>
        )}
      </div>
    </div>
  );
}
