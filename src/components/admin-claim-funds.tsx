import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Trash2, Gift, Pencil, X, Mail } from "lucide-react";
import { fmtUsd } from "@/lib/prices";
import { supabase } from "@/integrations/supabase/client";
import { getClaimFunds, setClaimFund, deleteClaimFund, sendClaimFundNotice, approveClaimFund, type ClaimFundEntry } from "@/lib/claim-funds.functions";
import { refreshCloud } from "@/lib/cloud";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { Switch } from "@/components/ui/switch";
import { createClaimSignupLink } from "@/lib/signup-links.functions";

const FIELDS = [
  ["balance", "Account Balance"],
  ["profit", "Total Profit"],
  ["deposit", "Total Deposit"],
  ["withdrawal", "Total Withdrawal"],
  ["bonus", "Bonus"],
] as const;

/** Admin: set up a claim fund for an email — applied to the user's wallet when they register/sign in. */
export function ClaimFundsTab() {
  const [entries, setEntries] = useState<ClaimFundEntry[] | null>(null);
  const [email, setEmail] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({ balance: "", profit: "", deposit: "", withdrawal: "", bonus: "" });
  const [saving, setSaving] = useState(false);
  const [approving, setApproving] = useState<string | null>(null);
  const approve = useServerFn(approveClaimFund);
  const [sendingEmail, setSendingEmail] = useState<string | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [setupEnabled, setSetupEnabled] = useState(false);
  const createLink = useServerFn(createClaimSignupLink);

  const startEdit = (e: ClaimFundEntry) => {
    setEditing(e.email);
    setEmail(e.email);
    setSetupEnabled(e.setupEnabled === true);
    setAmounts({ balance: String(e.balance || ""), profit: String(e.profit || ""), deposit: String(e.deposit || ""), withdrawal: String(e.withdrawal || ""), bonus: String(e.bonus || "") });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  const cancelEdit = () => {
    setEditing(null);
    setEmail("");
    setSetupEnabled(false);
    setAmounts({ balance: "", profit: "", deposit: "", withdrawal: "", bonus: "" });
  };
  const load = useServerFn(getClaimFunds);
  const save = useServerFn(setClaimFund);
  const remove = useServerFn(deleteClaimFund);
  const sendNotice = useServerFn(sendClaimFundNotice);

  const refresh = async () => {
    const { data } = await supabase.auth.getSession();
    if (!data.session) { setEntries([]); return; }
    try { setEntries(await load({})); } catch (error) { toast.error(error instanceof Error ? error.message : "Could not load claim funds"); setEntries([]); }
  };
  useEffect(() => { void refresh(); }, []);

  const submit = async () => {
    if (!email.trim()) { toast.error("Enter the user's email"); return; }
    setSaving(true);
    try {
      await save({
        data: {
          email: email.trim(),
          balance: Number(amounts.balance) || 0,
          profit: Number(amounts.profit) || 0,
          deposit: Number(amounts.deposit) || 0,
          withdrawal: Number(amounts.withdrawal) || 0,
          bonus: Number(amounts.bonus) || 0,
          setupEnabled,
        },
      });
      toast.success(`Claim fund ${editing ? "updated" : "saved"} for ${email.trim()}`);
      cancelEdit();
      await refresh();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not save");
    } finally {
      setSaving(false);
    }
  };

  const emailDiversificationNotice = async (recipient: string) => {
    setSendingEmail(recipient);
    try {
      const result = await sendNotice({ data: { email: recipient, requestId: crypto.randomUUID() } });
      if (!result.ok) { toast.error(result.error); return; }
      toast.success(`Diversification notice sent to ${recipient}`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Email could not be sent");
    } finally { setSendingEmail(null); }
  };

  return (
    <div className="space-y-4">
      <Card className="glass-card p-5">
        <div className="mb-1 flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary"><Gift className="h-4 w-4 text-primary-foreground" /></div>
          <div className="font-semibold">{editing ? `Edit Claim Fund — ${editing}` : "Add a Claim Fund"}</div>
        </div>
        <p className="mb-4 text-xs text-muted-foreground">
          When a user registers or signs in with this email, their wallet is immediately credited with the amounts below.
        </p>
        <div className="space-y-3">
          <div>
            <Label>User email</Label>
            <Input value={email} onChange={(e) => setEmail(e.target.value)} type="email" placeholder="user@example.com" />
          </div>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            {FIELDS.map(([key, label]) => (
              <div key={key}>
                <Label>{label} (USD)</Label>
                <Input
                  type="number"
                  min={0}
                  value={amounts[key]}
                  onChange={(e) => setAmounts((a) => ({ ...a, [key]: e.target.value }))}
                  placeholder="0"
                />
              </div>
            ))}
          </div>
          <label className="flex items-center justify-between gap-3 text-sm"><span>Allow invited password setup</span><Switch checked={setupEnabled} onCheckedChange={setSetupEnabled} /></label>
          <div className="flex gap-2">
            <Button loading={saving} onClick={() => void submit()} className="gradient-primary text-primary-foreground">{editing ? "Update Claim Fund" : "Save Claim Fund"}</Button>
            {editing && <Button variant="outline" onClick={cancelEdit}><X className="mr-1 h-4 w-4" />Cancel</Button>}
          </div>
        </div>
      </Card>

      <Card className="glass-card p-5">
        <div className="mb-3 font-semibold">Claim Funds ({entries?.length ?? 0})</div>
        {entries === null && <div className="space-y-2">{[0, 1, 2].map((i) => <Skeleton key={i} className="h-14" />)}</div>}
        {entries?.length === 0 && <div className="py-6 text-center text-sm text-muted-foreground">No claim funds set up yet.</div>}
        <div className="space-y-2">
          {entries?.map((e) => (
            <div key={e.email} className="flex flex-wrap items-center gap-2 rounded-lg border border-border/60 p-3 text-sm">
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{e.email}</div>
                <div className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                  <span>Balance {fmtUsd(e.balance)}</span>
                  <span>Profit {fmtUsd(e.profit)}</span>
                  <span>Deposit {fmtUsd(e.deposit)}</span>
                  <span>Withdrawal {fmtUsd(e.withdrawal)}</span>
                  <span>Bonus {fmtUsd(e.bonus)}</span>
                </div>
              </div>
              <Badge variant="outline" className={e.claimed ? "border-success/40 text-success" : "border-warning/40 text-warning"}>
                {e.claimed ? "Claimed" : e.approved ? "Approved · awaiting sign-in" : "Waiting"}
              </Badge>
              {!e.claimed && <Button size="sm" variant="outline" loading={approving === e.email} disabled={approving !== null} onClick={async () => {
                setApproving(e.email);
                try {
                  const result = await approve({ data: { email: e.email } });
                  toast.success(result.claimed ? "Funds credited to the member account" : "Approved — funds will appear after email confirmation and sign-in");
                  await refreshCloud();
                  await refresh();
                } catch (error) { toast.error(error instanceof Error ? error.message : "Could not approve funds"); }
                finally { setApproving(null); }
              }}>Approve claim</Button>}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button size="sm" variant="outline" loading={sendingEmail === e.email} disabled={!!sendingEmail}>
                    <Mail className="mr-1.5 h-3.5 w-3.5" />Send email
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Send diversification notice?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This sends a risk and diversification notice to {e.email}. It explains that diversification may help manage risk but does not guarantee profits or prevent losses.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={() => void emailDiversificationNotice(e.email)}>Confirm and send email</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
              {!e.claimed && (
                <Button size="sm" variant="ghost" aria-label="Edit claim fund" onClick={() => startEdit(e)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              )}
              {!e.claimed && e.setupEnabled && <Button size="sm" variant="outline" onClick={() => void createLink({ data: { email: e.email } }).then(async link => { await navigator.clipboard.writeText(`${window.location.origin}/join/${link.token}`); toast.success("Account setup link copied"); }).catch(error => toast.error(error instanceof Error ? error.message : "Could not create link"))}>Copy signup link</Button>}
              <Button
                size="sm"
                variant="ghost"
                className="text-destructive hover:bg-destructive/10"
                onClick={() => { if (!window.confirm("Are you sure you want to delete this? This cannot be undone.")) return; void remove({ data: { email: e.email } }).then(() => { toast.success("Deleted"); void refresh(); }); }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
