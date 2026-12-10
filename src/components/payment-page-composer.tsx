import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { createPaymentPage, uploadPaymentDocument, paymentPageAdminList, adminUpdatePaymentPage, adminReviewPaymentReference } from "@/lib/payment-pages.functions";
import { getAddressPool, type AddressPool } from "@/lib/admin-control.functions";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { toast } from "sonner";
import { fmtUsd } from "@/lib/prices";

async function documentBase64(file: File) { return new Promise<string>((resolve, reject) => { const reader = new FileReader(); reader.onerror = reject; reader.onload = () => resolve(String(reader.result).split(",")[1] ?? ""); reader.readAsDataURL(file); }); }
export function PaymentPageComposer({ userId, onCreated }: { userId?: string | null; onCreated?: () => void }) {
  const create = useServerFn(createPaymentPage);
  const upload = useServerFn(uploadPaymentDocument);
  const loadPool = useServerFn(getAddressPool);
  const [pool, setPool] = useState<AddressPool | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [amount, setAmount] = useState("");
  const [methodId, setMethodId] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [requestToken, setRequestToken] = useState<string | null>(null);
  useEffect(() => { void loadPool().then(setPool).catch(() => toast.error("Could not load payment methods")); }, []);
  const methods = pool?.paymentMethods.filter(m => m.active && pool.depositAddresses.some(a => a.active && a.coin === m.coin && a.network === m.network)) ?? [];
  return <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (busy) return; setBusy(true); const token = requestToken ?? crypto.randomUUID(); setRequestToken(token); try {
    const created = await create({ data: { token, userId: userId ?? null, title, description, amount: Number(amount), methodId } });
    setLink(`${window.location.origin}/pay/${created.token}`);
    for (const file of files) { await upload({ data: { token: created.token, name: file.name, mime: file.type as "application/pdf" | "image/jpeg" | "image/png" | "image/webp", base64: await documentBase64(file) } }); }
    setFiles([]); setRequestToken(null); onCreated?.(); toast.success("Payment page created");
  } catch (err) { toast.error(err instanceof Error ? err.message : "Could not create payment page"); } finally { setBusy(false); } }}>
    <div><Label htmlFor="payment-title">Payment title</Label><Input id="payment-title" required value={title} onChange={e => setTitle(e.target.value)} maxLength={120} /></div>
    <div><Label htmlFor="payment-description">Description</Label><Textarea id="payment-description" value={description} onChange={e => setDescription(e.target.value)} maxLength={2000} /></div>
    <div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="payment-amount">Amount (USD)</Label><Input id="payment-amount" type="number" required min={0.01} step="0.01" value={amount} onChange={e => setAmount(e.target.value)} /></div><div><Label>Payment method</Label><Select value={methodId} onValueChange={setMethodId}><SelectTrigger aria-label="Payment page method"><SelectValue placeholder="Choose active payment method" /></SelectTrigger><SelectContent>{methods.map(m => <SelectItem key={m.id} value={m.id}>{m.name} · {m.coin} / {m.network}</SelectItem>)}</SelectContent></Select></div></div>
    <div><Label htmlFor="payment-documents">Public page documents</Label><Input id="payment-documents" type="file" multiple accept="application/pdf,image/png,image/jpeg,image/webp" onChange={e => { const selected = Array.from(e.target.files ?? []); if (selected.length > 8 || selected.some(f => f.size > 10 * 1024 * 1024)) { toast.error("Choose up to 8 documents, each under 10 MB"); e.target.value = ""; return; } setFiles(selected); }} /><p className="mt-1 text-xs text-muted-foreground">Anyone with the payment link can view these documents. Do not attach private identity documents.</p></div>
    <Button type="submit" loading={busy} disabled={!methods.length || !methodId}>Create payment link</Button>
    {link && <div className="space-y-2 rounded-lg border border-border p-3"><a href={link} target="_blank" rel="noopener noreferrer" className="break-all text-sm text-primary">{link}</a><Button type="button" variant="outline" size="sm" className="block" onClick={async () => { await navigator.clipboard.writeText(link); toast.success("Payment link copied"); }}>Copy link</Button></div>}
  </form>;
}
export function PaymentLinksTab() {
  const users = useStore(s => s.users).filter(u => u.role !== "admin" && u.id.includes("-"));
  const [userId, setUserId] = useState("none");
  const [data, setData] = useState<Awaited<ReturnType<typeof paymentPageAdminList>> | null>(null);
  const list = useServerFn(paymentPageAdminList);
  const toggle = useServerFn(adminUpdatePaymentPage);
  const review = useServerFn(adminReviewPaymentReference);
  const refresh = () => void list().then(setData).catch(() => toast.error("Could not load payment pages"));
  useEffect(refresh, []);
  return <div className="space-y-6"><Select value={userId} onValueChange={setUserId}><SelectTrigger aria-label="Payment page member"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Public payment · no linked member</SelectItem>{users.map(u => <SelectItem key={u.id} value={u.id}>{u.email}</SelectItem>)}</SelectContent></Select><PaymentPageComposer userId={userId === "none" ? null : userId} onCreated={refresh} />
    <section><h2 className="mb-3 font-semibold">Payment pages</h2>{data?.pages.map(p => <div key={p.token} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 text-sm"><div><div>{p.title} · {fmtUsd(Number(p.amount))}</div><a className="break-all text-xs text-primary" href={`/pay/${p.token}`} target="_blank" rel="noopener noreferrer">Open payment page</a></div><label className="flex items-center gap-2">Enabled<Switch checked={p.enabled} onCheckedChange={async enabled => { try { await toggle({ data: { token: p.token, enabled } }); refresh(); } catch { toast.error("Could not update page"); } }} /></label></div>)}</section>
    <section><h2 className="mb-3 font-semibold">Payment references</h2>{!data?.submissions.length && <p className="text-sm text-muted-foreground">No payment references yet.</p>}{data?.submissions.map(s => <div key={s.id} className="space-y-2 border-b border-border py-3 text-sm"><div>{s.payer_name} · {s.payer_email} <Badge variant="outline">{s.status}</Badge></div><div className="break-all text-muted-foreground">{s.reference}</div>{s.status === "pending" && <div className="flex gap-2">{(["confirmed", "declined"] as const).map(status => <Button size="sm" variant="outline" key={status} onClick={async () => { if (!window.confirm(`${status === "confirmed" ? "Confirm" : "Decline"} this payment reference? Check the actual payment before confirming.`)) return; try { await review({ data: { id: s.id, status } }); refresh(); } catch { toast.error("Could not update reference"); } }}>{status === "confirmed" ? "Confirm receipt" : "Decline"}</Button>)}</div>}</div>)}</section>
  </div>;
}