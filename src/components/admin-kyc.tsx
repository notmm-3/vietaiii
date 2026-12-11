import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { AlertCircle, CheckCircle2, Download, ExternalLink, FileText, Fingerprint, Loader2, ShieldOff, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { adminDeleteKyc, adminListKyc, adminReviewKyc, adminRevokeKyc, type AdminKycEntry } from "@/lib/kyc.functions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";

const filters = ["all", "pending", "verified", "declined"] as const;

function statusClass(status: string) {
  if (status === "verified") return "bg-success/20 text-success";
  if (status === "pending") return "bg-warning/20 text-warning";
  if (status === "declined") return "bg-destructive/20 text-destructive";
  return "bg-muted text-muted-foreground";
}

function Field({ label, value }: { label: string; value: string }) {
  return <div className="space-y-0.5"><dt className="text-xs text-muted-foreground">{label}</dt><dd className="break-words font-medium">{value || "—"}</dd></div>;
}

function DocPreview({ label, src }: { label: string; src: string | null }) {
  const isPdf = !!src && src.split("?")[0]?.toLowerCase().endsWith(".pdf");
  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2 text-sm font-medium"><span>{label}</span>{src && <a href={src} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs text-primary hover:underline">Full size <ExternalLink className="h-3 w-3" /></a>}</div>
      {src ? (
        <a href={src} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-xl border border-border/60 bg-muted/30">
          {isPdf ? <div className="flex h-64 flex-col items-center justify-center gap-2 text-muted-foreground"><FileText className="h-10 w-10" /><span className="text-xs">Open PDF document</span></div> : <img src={src} alt={`${label} submitted for identity verification`} className="h-64 w-full object-contain" />}
        </a>
      ) : <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border/60 px-3 text-center text-xs text-muted-foreground"><AlertCircle className="h-5 w-5" /><span>{src === null ? "Document unavailable or not provided. Refresh the review to create a new secure link." : "Not provided"}</span></div>}
      {src && <a href={src} target="_blank" rel="noreferrer" download className="inline-flex items-center gap-1.5 text-xs font-medium text-primary hover:underline"><Download className="h-3.5 w-3.5" />Download securely</a>}
    </div>
  );
}

export function AdminKycTab() {
  const list = useServerFn(adminListKyc);
  const review = useServerFn(adminReviewKyc);
  const revoke = useServerFn(adminRevokeKyc);
  const remove = useServerFn(adminDeleteKyc);
  const [entries, setEntries] = useState<AdminKycEntry[] | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState<(typeof filters)[number]>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const result = await list({});
      setEntries(result.entries);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load KYC submissions");
      setEntries([]);
    }
  }, [list]);

  useEffect(() => { void load(); }, [load]);

  const visible = (entries ?? []).filter((entry) => filter === "all" || entry.status === filter);
  const selected = entries?.find((entry) => entry.id === selectedId) ?? null;

  const decide = async (entry: AdminKycEntry, status: "verified" | "declined") => {
    setBusy(`${entry.id}-${status}`);
    try {
      await review({ data: { userId: entry.userId, status, requestId: crypto.randomUUID() } });
      toast.success(status === "verified" ? "KYC approved — the account is now verified" : "KYC declined — the member can submit again");
      await load();
    } catch (actionError) {
      toast.error(actionError instanceof Error ? actionError.message : "Could not update verification");
    } finally { setBusy(""); }
  };

  const revokeVerification = async (entry: AdminKycEntry) => {
    if (!window.confirm("Revoke this member's verification? They will need to complete KYC again.")) return;
    setBusy(`${entry.id}-revoke`);
    try {
      await revoke({ data: { userId: entry.userId } });
      toast.success("Verification revoked");
      setSelectedId(null);
      await load();
    } catch (actionError) { toast.error(actionError instanceof Error ? actionError.message : "Could not revoke verification"); }
    finally { setBusy(""); }
  };

  const deleteSubmission = async (entry: AdminKycEntry) => {
    if (!window.confirm("Delete this submission and its private documents? This cannot be undone.")) return;
    setBusy(`${entry.id}-delete`);
    try {
      await remove({ data: { userId: entry.userId } });
      toast.success("Submission and private documents deleted");
      setSelectedId(null);
      await load();
    } catch (actionError) { toast.error(actionError instanceof Error ? actionError.message : "Could not delete submission"); }
    finally { setBusy(""); }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">{filters.map((item) => <Button key={item} size="sm" variant={filter === item ? "default" : "outline"} className="capitalize" onClick={() => setFilter(item)}>{item}</Button>)}</div>
      <Card className="glass-card p-4 md:p-6">
        <div className="mb-1 font-semibold">KYC Verification Queue</div>
        <p className="mb-4 text-xs text-muted-foreground">Review every submitted detail and open the private identity documents before making a decision. Secure preview links expire after 10 minutes.</p>
        {error && <div className="mb-4 flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"><span>{error}</span><Button size="sm" variant="outline" onClick={() => void load()}>Retry</Button></div>}
        {entries === null && <div className="space-y-3">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-20" />)}</div>}
        {entries !== null && visible.length === 0 && !error && <div className="py-10 text-center text-sm text-muted-foreground">No submissions in this queue.</div>}
        <div className="space-y-3">{visible.map((entry) => (
          <div key={entry.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/50 p-4 text-sm">
            <div className="min-w-0 w-full sm:w-auto sm:min-w-[200px] sm:flex-1"><div className="font-medium">{entry.fullName}</div><div className="break-all text-xs text-muted-foreground">{entry.accountEmail}</div><div className="mt-1 text-xs text-muted-foreground">Submitted {new Date(entry.submittedAt).toLocaleString()}</div></div>
            <Badge className={`capitalize ${statusClass(entry.status)}`}>{entry.status}</Badge>
            <Button size="sm" variant="outline" onClick={() => setSelectedId(entry.id)}><Fingerprint className="mr-1.5 h-3.5 w-3.5" />Review details</Button>
          </div>
        ))}</div>
      </Card>

      <Dialog open={!!selected} onOpenChange={(open) => { if (!open && !busy) setSelectedId(null); }}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          {selected && <>
            <DialogHeader><DialogTitle className="flex flex-wrap items-center gap-2">KYC review — {selected.fullName}<Badge className={`capitalize ${statusClass(selected.status)}`}>{selected.status}</Badge></DialogTitle></DialogHeader>
            <div className="space-y-6">
              <section><div className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Submitted information</div><dl className="grid gap-4 rounded-xl border border-border/50 p-4 text-sm sm:grid-cols-2 lg:grid-cols-3"><Field label="Legal name" value={selected.fullName} /><Field label="Submitted email" value={selected.email} /><Field label="Submitted phone" value={selected.phone} /><Field label="Residential address" value={selected.address} /><Field label="Document type" value={selected.docType} /><Field label="Submitted" value={new Date(selected.submittedAt).toLocaleString()} /></dl></section>
              <section><div className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Account information</div><dl className="grid gap-4 rounded-xl border border-border/50 p-4 text-sm sm:grid-cols-2"><Field label="Account name" value={selected.accountName} /><Field label="Account email" value={selected.accountEmail} /><Field label="Account phone" value={selected.accountPhone} /><Field label="User ID" value={selected.userId} /></dl></section>
              <section><div className="mb-3 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Identity documents and facial selfie</div><div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3"><DocPreview label={selected.idBack ? "Photo ID — front" : "Identity document"} src={selected.idImage} /><DocPreview label="Photo ID — back" src={selected.idBack} /><DocPreview label="Facial selfie" src={selected.selfie} /></div></section>
              {selected.reviewNote && <div className="rounded-lg bg-muted/50 p-3 text-sm"><span className="font-medium">Review note: </span>{selected.reviewNote}</div>}
              <div className="flex flex-wrap gap-2 border-t border-border/50 pt-4">
                {selected.status !== "verified" && <Button className="bg-success/20 text-success hover:bg-success/30" loading={busy === `${selected.id}-verified`} disabled={!!busy} onClick={() => void decide(selected, "verified")}><CheckCircle2 className="mr-1.5 h-4 w-4" />Approve and verify</Button>}
                {selected.status === "pending" && <Button variant="outline" className="text-destructive" loading={busy === `${selected.id}-declined`} disabled={!!busy} onClick={() => void decide(selected, "declined")}><AlertCircle className="mr-1.5 h-4 w-4" />Decline</Button>}
                {selected.status === "verified" && <Button variant="outline" className="text-destructive" loading={busy === `${selected.id}-revoke`} disabled={!!busy} onClick={() => void revokeVerification(selected)}><ShieldOff className="mr-1.5 h-4 w-4" />Revoke verification</Button>}
                <Button size="sm" variant="outline" className="text-destructive" disabled={!!busy} onClick={() => void deleteSubmission(selected)}><Trash2 className="mr-1.5 h-4 w-4" />Delete submission</Button>
                {busy && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
              </div>
            </div>
          </>}
        </DialogContent>
      </Dialog>
    </div>
  );
}
