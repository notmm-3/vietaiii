import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { COINS } from "@/lib/store";
import { getWelcomeBonus, saveWelcomeBonus } from "@/lib/admin-control.functions";

export function WelcomeBonusTab() {
  const load = useServerFn(getWelcomeBonus);
  const save = useServerFn(saveWelcomeBonus);
  const [enabled, setEnabled] = useState(false);
  const [usd, setUsd] = useState(0);
  const [coin, setCoin] = useState("USDT");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    load().then((r) => { setEnabled(!!r.enabled); setUsd(Number(r.usd) || 0); setCoin(r.coin || "USDT"); })
      .catch((e) => toast.error(e.message));
  }, []);

  return (
    <Card className="glass-card max-w-xl space-y-4 p-5">
      <div className="flex items-center justify-between gap-3">
        <div>
          <div className="font-semibold">Welcome bonus</div>
          <p className="text-xs text-muted-foreground">New members who sign up while this is on receive the bonus once, in their Crypto Vault.</p>
        </div>
        <Switch checked={enabled} onCheckedChange={setEnabled} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1.5"><Label>Bonus amount (USD)</Label>
          <Input type="number" min={0} value={usd} onChange={(e) => setUsd(Number(e.target.value))} /></div>
        <div className="space-y-1.5"><Label>Paid in token</Label>
          <Select value={coin} onValueChange={setCoin}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>{COINS.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
          </Select></div>
      </div>
      <Button disabled={busy} onClick={async () => {
        setBusy(true);
        try { await save({ data: { enabled, usd, coin } }); toast.success("Welcome bonus saved"); }
        catch (e) { toast.error((e as Error).message); } finally { setBusy(false); }
      }}>Save</Button>
    </Card>
  );
}
