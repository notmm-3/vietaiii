import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Loader2, Hourglass } from "lucide-react";
import type { DepositAddress } from "@/lib/store";

/** Re-resolves a drawn address against the live pool; returns null once admin deletes/disables it. */
export function liveAddress(addr: DepositAddress | null, pool: DepositAddress[]): DepositAddress | null {
  if (!addr) return null;
  const cur = pool.find((a) => a.id === addr.id);
  return cur && cur.active && cur.address.trim() ? { ...cur, address: cur.address.trim() } : null;
}

/** Shown after "I have paid": brief processing spinner, then a confirmation-in-progress notice. */
export function DepositSubmittedDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    if (!open) return;
    setLoading(true);
    const t = setTimeout(() => setLoading(false), 2500);
    return () => clearTimeout(t);
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!loading) onOpenChange(o); }}>
      <DialogContent className="max-w-sm text-center">
        {loading ? (
          <div className="flex flex-col items-center gap-4 py-6">
            <Loader2 className="h-10 w-10 animate-spin text-primary" />
            <DialogTitle className="text-base">Processing your payment…</DialogTitle>
            <DialogDescription>Please wait a moment.</DialogDescription>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-3 py-2">
            <div className="flex h-14 w-14 items-center justify-center rounded-full bg-warning/15 text-warning"><Hourglass className="h-7 w-7" /></div>
            <DialogTitle className="text-lg">Deposit confirmation in progress</DialogTitle>
            <DialogDescription>Your deposit has been submitted and will be credited once it is confirmed.</DialogDescription>
            <div className="mt-2 grid w-full grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>OK</Button>
              <Button className="gradient-primary text-primary-foreground" onClick={() => { onOpenChange(false); navigate({ to: "/wallet" }); }}>View deposit</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
