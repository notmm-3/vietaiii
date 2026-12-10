import { useMemo, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore, COIN_RATES, poolBackedMethods, type DepositAddress } from "@/lib/store";
import { fmtUsd, useLiveRates } from "@/lib/prices";
import { toast } from "sonner";
import { DepositSubmittedDialog, liveAddress } from "@/components/deposit-submitted-dialog";
import { Copy, QrCode, ShieldAlert } from "lucide-react";

/**
 * Generic "settle a fee" checkout: the user picks one of the admin-configured
 * payment methods and pays to a pooled deposit address.
 */
export function FeePaymentDialog({
  open, onOpenChange, title, description, amountUsd, onPaid,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  title: string;
  description?: string;
  amountUsd: number;
  onPaid: (method: string) => void;
}) {
  const methods = useStore((s) => s.settings.paymentMethods);
  const pool = useStore((s) => s.settings.depositAddresses);
  const randomDepositAddress = useStore((s) => s.randomDepositAddress);
  const active = useMemo(() => poolBackedMethods(methods, pool), [methods, pool]);
  const [methodId, setMethodId] = useState(active[0]?.id ?? "");
  const [drawn, setAddr] = useState<DepositAddress | null>(null);
  const addr = liveAddress(drawn, pool);
  const [done, setDone] = useState(false);
  const method = active.find((m) => m.id === methodId) ?? active[0];
  const rates = useLiveRates(COIN_RATES);
  const rate = method ? rates[method.coin]?.price ?? 0 : 0;
  const coinAmount = rate ? amountUsd / rate : 0;

  return (
    <>
    <DepositSubmittedDialog open={done} onOpenChange={setDone} />
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[88vh] max-w-md overflow-y-auto">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {description && <p className="text-sm text-muted-foreground">{description}</p>}

        <div className="rounded-xl border border-primary/30 bg-primary/5 p-4">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Amount due</div>
          <div className="font-[Space_Grotesk] break-all text-xl font-bold leading-tight gradient-text sm:text-2xl">{fmtUsd(amountUsd)}</div>
        </div>

        {!method ? (
          <div className="rounded-lg border border-border/60 p-4 text-center text-sm text-muted-foreground">No payment methods are enabled right now.</div>
        ) : (
          <>
            <div className="space-y-1.5">
              <Label>Pay with</Label>
              <Select value={method.id} onValueChange={(v) => { setMethodId(v); setAddr(null); }}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{active.map((m) => <SelectItem key={m.id} value={m.id}>{m.name} · {m.network}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="rounded-lg bg-muted/30 p-3 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">You send</span><span className="font-semibold">{rate ? `${coinAmount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${method.coin}` : "Live price unavailable"}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Network</span><span>{method.network}</span></div>
            </div>

            {!addr ? (
              <Button className="w-full gradient-primary text-primary-foreground" disabled={!rate} onClick={() => {
                const a = randomDepositAddress(method.coin, method.network);
                if (!a) { toast.error("No wallet address is available for this network yet."); return; }
                setAddr(a);
              }}><QrCode className="mr-1.5 h-4 w-4" /> Show payment address</Button>
            ) : (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">{addr.coin} · {addr.network}</Badge>
                </div>
                <div className="flex justify-center rounded-xl bg-white p-4"><QRCodeSVG value={addr.address} size={160} /></div>
                <div className="break-all rounded-lg bg-muted/50 p-3 text-center font-mono text-xs">{addr.address}</div>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" onClick={() => { void navigator.clipboard.writeText(addr.address); toast.success("Address copied"); }}>
                    <Copy className="mr-1.5 h-3.5 w-3.5" /> Copy
                  </Button>
                  <Button className="gradient-primary text-primary-foreground" disabled={!rate} onClick={() => { onPaid(`${method.name} (${method.network})`); setAddr(null); setDone(true); }}>I have paid</Button>
                </div>
                <p className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning" />
                  {method.instructions ?? `Send only ${method.coin} over ${method.network}.`}
                </p>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
    </>
  );
}
