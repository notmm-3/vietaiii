import { type ReactNode, useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { fmtUsd, useLiveRates } from "@/lib/prices";
import { useStore, COIN_RATES, poolBackedMethods, type DepositAddress } from "@/lib/store";
import { persistAccountChanges } from "@/lib/cloud";
import { toast } from "sonner";
import { DepositSubmittedDialog, liveAddress } from "@/components/deposit-submitted-dialog";
import { CheckCircle2, Copy, CreditCard, DollarSign, Info } from "lucide-react";

const WALLET = "wallet";

export type PurchaseDialogProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  icon: ReactNode;
  title: string;
  subtitle: string;
  amountLabel: string;
  amountSuffix?: string;
  amount: number;
  onAmountChange: (n: number) => void;
  note?: string;
  rows?: Array<{ label: string; value: string; tone?: "success" | "warning" }>;
  confirmLabel: string;
  onConfirm: (method: string) => void;
  disabled?: boolean;
};

/**
 * Checkout dialog. Methods = wallet balance + crypto methods that have
 * addresses in the admin deposit pool. Picking a crypto method auto-draws a
 * random pool address with a QR code.
 */
export function PurchaseDialog({
  open, onOpenChange, icon, title, subtitle, amountLabel, amountSuffix,
  amount, onAmountChange, note, rows = [], confirmLabel, onConfirm, disabled,
}: PurchaseDialogProps) {
  const methods = useStore((s) => s.settings.paymentMethods);
  const pool = useStore((s) => s.settings.depositAddresses);
  const randomDepositAddress = useStore((s) => s.randomDepositAddress);
  const requestDeposit = useStore((s) => s.requestDeposit);
  const cryptoMethods = useMemo(() => poolBackedMethods(methods, pool), [methods, pool]);

  const [method, setMethod] = useState(WALLET);
  const [drawn, setAddr] = useState<DepositAddress | null>(null);
  const addr = liveAddress(drawn, pool);
  const [done, setDone] = useState(false);
  const [submissionKey, setSubmissionKey] = useState("");
  const rates = useLiveRates(COIN_RATES);
  const [saving, setSaving] = useState(false);
  const crypto = cryptoMethods.find((m) => m.id === method);

  const pick = (v: string) => {
    setMethod(v);
    setSubmissionKey(globalThis.crypto.randomUUID());
    const m = cryptoMethods.find((x) => x.id === v);
    setAddr(m ? randomDepositAddress(m.coin, m.network) : null);
  };

  const confirm = async () => {
    if (saving) return;
    if (!crypto) { onConfirm(WALLET); return; }
    if (!(amount > 0)) { toast.error("Enter a valid amount"); return; }
    if (amount < crypto.minDeposit) { toast.error(`Minimum is ${fmtUsd(crypto.minDeposit)}`); return; }
    if (!addr) { toast.error("Choose an active payment address first"); return; }
    if (!rates[crypto.coin]?.price) { toast.error("Live price unavailable. Please try again shortly."); return; }
    setSaving(true);
    try {
      requestDeposit(amount, { clientKey: submissionKey, method: crypto.name, address: `${addr.address} • Coin: ${crypto.coin} • Network: ${crypto.network}` });
      await persistAccountChanges();
      onOpenChange(false); setAddr(null); setDone(true);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Could not save this deposit. Please retry."); }
    finally { setSaving(false); }
  };

  return (
    <>
    <DepositSubmittedDialog open={done} onOpenChange={setDone} />
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-md gap-0 overflow-y-auto border-border/70 bg-card p-0">
        <DialogHeader className="space-y-0 border-b border-border/60 p-5 pb-4 text-left">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl gradient-primary text-primary-foreground">
              {icon}
            </div>
            <div className="min-w-0">
              <DialogTitle className="font-[Space_Grotesk] text-xl font-bold leading-tight tracking-tight">{title}</DialogTitle>
              <DialogDescription className="truncate text-sm">{subtitle}</DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-5 p-5">
          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-semibold">
              <CreditCard className="h-4 w-4 text-muted-foreground" /> Payment Method
            </Label>
            <Select value={method} onValueChange={pick}>
              <SelectTrigger className="h-12 border-primary/60 bg-background/60 text-base focus:ring-primary">
                <SelectValue placeholder="Choose Payment Method" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={WALLET}>Wallet Balance</SelectItem>
                {cryptoMethods.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} · {m.network}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label className="flex items-center gap-2 text-sm font-semibold">
              <DollarSign className="h-4 w-4 text-muted-foreground" /> {amountLabel}
            </Label>
            <div className="relative">
              <Input
                type="number"
                min={0}
                value={Number.isFinite(amount) ? amount : 0}
                onChange={(e) => onAmountChange(Number(e.target.value))}
                className="h-12 bg-background/60 pr-24 text-base font-semibold"
              />
              {amountSuffix && (
                <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  {amountSuffix}
                </span>
              )}
            </div>
            {note && (
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Info className="h-3.5 w-3.5" /> {note}
              </p>
            )}
          </div>

          {crypto && (
            addr ? (
              <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4 text-sm">
                <div className="flex justify-between"><span className="text-muted-foreground">Send</span><span className="font-semibold">{rates[crypto.coin]?.price ? `${(amount / (rates[crypto.coin]?.price ?? 1)).toLocaleString(undefined, { maximumFractionDigits: 8 })} ${crypto.coin}` : "Live price unavailable"}</span></div>
                <div className="flex justify-center rounded-lg bg-white p-3"><QRCodeSVG value={addr.address} size={140} /></div>
                <div className="break-all rounded bg-background/60 p-2 text-center font-mono text-xs">{addr.address}</div>
                <Button variant="outline" size="sm" className="w-full" onClick={() => { void navigator.clipboard.writeText(addr.address); toast.success("Address copied"); }}>
                  <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy address
                </Button>
              </div>
            ) : (
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4 text-sm text-muted-foreground">No address is available for this method right now.</div>
            )
          )}

          {rows.length > 0 && (
            <div className="space-y-2 rounded-xl border border-border/60 bg-muted/20 p-4 text-sm">
              {rows.map((r) => (
                <div key={r.label} className="flex items-center justify-between gap-3">
                  <span className="text-muted-foreground">{r.label}</span>
                  <span className={`font-semibold ${r.tone === "success" ? "text-success" : r.tone === "warning" ? "text-warning" : ""}`}>{r.value}</span>
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2">
            <Button variant="secondary" className="h-10 text-sm" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button
              className="h-10 gradient-primary text-sm font-semibold text-primary-foreground hover:opacity-90"
              loading={saving}
              disabled={disabled || (!!crypto && (!addr || !rates[crypto.coin]?.price))}
              onClick={confirm}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" /> {crypto ? "I have paid" : confirmLabel}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
    </>
  );
}

export const money = fmtUsd;
