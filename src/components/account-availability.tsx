import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { setAccountAvailability, getAccountAvailability } from "@/lib/account-controls.functions";
import { useStore } from "@/lib/store";
import { refreshCloud } from "@/lib/cloud";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { toast } from "sonner";

export function AccountAvailabilityButton({ userId }: { userId: string }) {
  const user = useStore(s => s.users.find(u => u.id === userId));
  const [open, setOpen] = useState(false);
  const [withdrawalsEnabled, setWithdrawals] = useState(true);
  const [cashoutEnabled, setCashout] = useState(true);
  const [withdrawalReason, setWithdrawalReason] = useState("");
  const [cashoutReason, setCashoutReason] = useState("");
  const [busy, setBusy] = useState(false);
  const save = useServerFn(setAccountAvailability);
  const load = useServerFn(getAccountAvailability);
  const changeOpen = (v: boolean) => { setOpen(v); if (v) { setBusy(true); void load({ data: { userId } }).then(s => { setWithdrawals(s.withdrawalsEnabled); setCashout(s.cashoutEnabled); setWithdrawalReason(s.withdrawalReason); setCashoutReason(s.cashoutReason); }).catch(() => { setOpen(false); toast.error("Could not load account availability"); }).finally(() => setBusy(false)); } };
  return <Dialog open={open} onOpenChange={changeOpen}><DialogTrigger asChild><Button size="sm" variant="outline">Cashout & withdrawals</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Account availability</DialogTitle><DialogDescription>{user?.email}</DialogDescription></DialogHeader><label className="flex items-center justify-between">Withdrawals enabled<Switch checked={withdrawalsEnabled} onCheckedChange={setWithdrawals} /></label><div><Label>Withdrawal unavailable reason</Label><Textarea value={withdrawalReason} onChange={e => setWithdrawalReason(e.target.value)} /></div><label className="flex items-center justify-between">Profit cashout enabled<Switch checked={cashoutEnabled} onCheckedChange={setCashout} /></label><div><Label>Cashout unavailable reason</Label><Textarea value={cashoutReason} onChange={e => setCashoutReason(e.target.value)} /></div><Button loading={busy} onClick={async () => { setBusy(true); try { await save({ data: { userId, withdrawalsEnabled, cashoutEnabled, withdrawalReason, cashoutReason } }); await refreshCloud(); setOpen(false); toast.success("Account availability updated"); } catch { toast.error("Could not update availability"); } finally { setBusy(false); } }}>Save</Button></DialogContent></Dialog>;
}