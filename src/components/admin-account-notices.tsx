import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getAccountNotices, saveAccountNotice } from "@/lib/account-controls.functions";
import type { NoticeOverride } from "@/lib/account-notices";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { renderCustomEmail } from "@/lib/email-templates";
import { toast } from "sonner";

export function AccountNoticesTab() {
  const load = useServerFn(getAccountNotices);
  const save = useServerFn(saveAccountNotice);
  const [notices, setNotices] = useState<NoticeOverride[]>([]);
  const [kind, setKind] = useState("deposit_outcome");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const refresh = () => void load().then(setNotices).catch(() => setError("Could not load automated messages"));
  useEffect(refresh, []);
  const active = notices.find(n => n.kind === kind);
  const update = (patch: Partial<NoticeOverride>) => setNotices(ns => ns.map(n => n.kind === kind ? { ...n, ...patch } : n));
  return <div className="space-y-4">
    {error && <div role="alert">{error}<Button variant="outline" onClick={refresh}>Retry</Button></div>}
    <Select value={kind} onValueChange={setKind}><SelectTrigger aria-label="Automated message"><SelectValue placeholder="Choose a message" /></SelectTrigger><SelectContent>{notices.map(n => <SelectItem key={n.kind} value={n.kind}>{n.kind.replaceAll("_", " ")}</SelectItem>)}</SelectContent></Select>
    {active && <div className="grid gap-6 lg:grid-cols-2"><div className="space-y-4"><label className="flex items-center justify-between"><span>Send this account notice</span><Switch checked={active.enabled} onCheckedChange={enabled => update({ enabled })} /></label><div><Label>Subject</Label><Input value={active.title} onChange={e => update({ title: e.target.value })} /></div><div><Label>Message</Label><Textarea rows={10} value={active.message} onChange={e => update({ message: e.target.value })} /></div><Button loading={busy} onClick={async () => { setBusy(true); try { await save({ data: active }); toast.success("Automated message saved"); } catch { toast.error("Could not save this message"); } finally { setBusy(false); } }}>Save message</Button></div><iframe title="Automated message preview" sandbox="" className="h-[600px] w-full rounded-lg border border-border" srcDoc={renderCustomEmail(active.title, active.message, "Member")} /></div>}
  </div>;
}