import { useEffect, useMemo, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { EMAIL_TEMPLATES, renderCustomEmail } from "@/lib/email-templates";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { adminNotifyUsers, emailLogList, emailDeliveryEvents, emailLogDelete, generateAdminMailDraft } from "@/lib/chat.functions";
import { Send, Trash2, X, Eye, Sparkles, Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";

/** Admin: compose and send one member-specific account email, with live preview and delivery history. */
export function SendEmailTab() {
  const users = useStore((s) => s.users);
  const localSent = useStore((s) => s.sentEmails);
  const [cloudSent, setCloudSent] = useState<typeof localSent>([]);
  const sent = [...cloudSent, ...localSent.filter(e => !cloudSent.some(c => c.id === e.id))];
  const sendReal = useServerFn(adminNotifyUsers);
  const loadLog = useServerFn(emailLogList);
  const loadEvents = useServerFn(emailDeliveryEvents);
  const [events, setEvents] = useState<{ timestamp: string; recipient: string; event_type: string; status?: string }[]>([]);
  const [eventError, setEventError] = useState("");
  const [sending, setSending] = useState(false);
  const [collapsed, setCollapsed] = useState<string[]>([]);
  const [viewEmail, setViewEmail] = useState<typeof localSent[number] | null>(null);
  const deleteLog = useServerFn(emailLogDelete);
  const editor = useRef<HTMLDivElement>(null);
  const refresh = async () => {
    try { setCloudSent((await loadLog()).emails); const result = await loadEvents(); setEvents(result.events); setEventError(result.error); }
    catch { toast.error("Could not load email history"); }
  };
  useEffect(() => { void refresh(); }, []);
  const sendEmail = useStore((s) => s.sendAdminEmail);
  const removeEmail = useStore((s) => s.deleteSentEmail);

  const [recipients, setRecipients] = useState<string[]>([]);
  const [extra, setExtra] = useState("");
  const [search, setSearch] = useState("");
  const [subject, setSubject] = useState("");
  const [showSubject, setShowSubject] = useState(true);
  const [body, setBody] = useState("");
  const [templateId, setTemplateId] = useState("none");
  const [mailTopic, setMailTopic] = useState("");
  const [mailTone, setMailTone] = useState<"professional" | "urgent" | "welcome" | "update">("professional");
  const [generatingMail, setGeneratingMail] = useState(false);
  const runGenerateDraft = useServerFn(generateAdminMailDraft);

  const members = users.filter((u) => u.role !== "admin");
  const filtered = members.filter((u) => `${u.fullName} ${u.email}`.toLowerCase().includes(search.toLowerCase()));
  const toggle = (email: string) =>
    setRecipients((r) => (r.includes(email) ? [] : [email]));

  const addExtra = () => {
    const list = extra.split(/[\s,;]+/).map((e) => e.trim().toLowerCase()).filter((e) => /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e));
    if (!list.length) { toast.error("Enter a valid email address"); return; }
    setRecipients([list[0]]);
    setExtra("");
  };

  const applyTemplate = (id: string) => {
    setTemplateId(id);
    const t = EMAIL_TEMPLATES.find((x) => x.id === id);
    if (!t) return;
    setSubject(t.subject ?? t.name);
    setBody(t.render(t.sample).replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
  };

  const handleGenerateMail = async () => {
    setGeneratingMail(true);
    const recipient = users.find((u) => u.email.toLowerCase() === recipients[0]);
    const topicText = mailTopic.trim() || "Account portfolio & security update";
    const greetingName = recipient?.fullName || "Valued Investor";
    try {
      const draft = await runGenerateDraft({
        data: {
          topic: topicText,
          tone: mailTone,
          recipientName: recipient?.fullName,
        },
      });
      setSubject(draft.subject);
      setBody(draft.body);
      setTemplateId("none");
      toast.success(draft.source === "ai" ? "Mail draft generated" : "Mail draft prepared");
    } catch {
      const localSubjects: Record<typeof mailTone, string> = {
        professional: `VIET AI Account Notice: ${topicText}`.slice(0, 110),
        urgent: `Action Required: ${topicText}`.slice(0, 110),
        welcome: `Welcome to VIET AI — ${topicText}`.slice(0, 110),
        update: `VIET AI Platform Update: ${topicText}`.slice(0, 110),
      };
      const localBodies: Record<typeof mailTone, string> = {
        professional: `Hello ${greetingName},\n\nWe are writing regarding ${topicText} on your VIET AI account.\n\nPlease sign in to your dashboard to review your latest balances, active services, and notices. If you need assistance, reach out via Support Center.\n\nBest regards,\nVIET AI Client Desk`,
        urgent: `Hello ${greetingName},\n\nImportant update concerning ${topicText}.\n\nPlease sign in to your VIET AI dashboard today to review your account status and complete any requested verification step.\n\nSincerely,\nVIET AI Support`,
        welcome: `Welcome ${greetingName},\n\nYour VIET AI trading and wealth account is ready. Fund your wallet, explore Mirror Market, or activate AI Trading Bots directly from your dashboard.\n\nWarm regards,\nVIET AI Team`,
        update: `Hello ${greetingName},\n\nHere is a quick update on ${topicText} across VIET AI.\n\nSign in to inspect your active positions and portfolio performance.\n\nBest,\nVIET AI Team`,
      };
      setSubject(localSubjects[mailTone]);
      setBody(localBodies[mailTone]);
      setTemplateId("none");
      toast.success("Mail draft generated");
    } finally {
      setGeneratingMail(false);
    }
  };

  const previewName = users.find((u) => u.email.toLowerCase() === recipients[0])?.fullName;
  const html = useMemo(() => renderCustomEmail(subject, body, recipients.length === 1 ? previewName : undefined, showSubject), [subject, body, recipients, previewName, showSubject]);

  const send = async () => {
    if (recipients.length !== 1) { toast.error("Select one recipient for this account update"); return; }
    if (!subject.trim()) { toast.error("Enter a subject"); return; }
    if (!body.trim()) { toast.error("Enter a message"); return; }
    setSending(true);
    try {
      const email = recipients[0];
      const member = users.find(u => u.email.toLowerCase() === email);
      const result = await sendReal({ data: { recipients: [{ email, name: member?.fullName ?? "", userId: member?.id ?? null }],
        subject, body, showSubject, requestId: crypto.randomUUID() } });
      if (!result.ok) { toast.error(result.error); return; }
      toast.success("Email sent");
      setSubject(""); setBody(""); setRecipients([]);
      await refresh();
    } catch { toast.error("Email could not be sent. Check the details and try again."); }
    finally { setSending(false); }
  };

  const reuse = (email: typeof localSent[number]) => {
    setShowSubject(email.showSubject ?? true);
    setSubject(email.subject); setBody(email.body); setRecipients([email.to]); setTemplateId("none");
    setCollapsed(c => Array.from(new Set([...c, email.id])));
    editor.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="space-y-4">
      <div ref={editor} className="grid gap-4 lg:grid-cols-2">
        <Card className="glass-card space-y-3 p-4 md:p-6">
          <div className="font-semibold">Send an email</div>
          <div>
            <div className="flex items-center justify-between">
              <Label>Recipients ({recipients.length})</Label>
              <div className="flex gap-2">
                
                <Button size="sm" variant="ghost" className="h-7" onClick={() => setRecipients([])}>Clear</Button>
              </div>
            </div>
            <Input className="mt-1" placeholder="Search members" value={search} onChange={(e) => setSearch(e.target.value)} />
            <div className="mt-2 max-h-44 space-y-1 overflow-y-auto rounded-lg border border-border/50 p-2">
              {filtered.length === 0 && <div className="py-2 text-center text-xs text-muted-foreground">No members found</div>}
              {filtered.map((u) => {
                const e = u.email.toLowerCase();
                return (
                  <label key={u.id} className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm hover:bg-muted/50">
                    <Checkbox checked={recipients.includes(e)} onCheckedChange={() => toggle(e)} />
                    <span className="truncate">{u.fullName} — <span className="text-muted-foreground">{u.email}</span></span>
                  </label>
                );
              })}
            </div>
            <div className="mt-2 flex gap-2">
              <Input placeholder="Recipient email" value={extra} onChange={(e) => setExtra(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") addExtra(); }} />
              <Button variant="outline" onClick={addExtra}>Add</Button>
            </div>
            {recipients.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1">
                {recipients.map((r) => (
                  <Badge key={r} variant="outline" className="gap-1">
                    {r}
                    <button type="button" aria-label={`Remove ${r}`} onClick={() => toggle(r)}><X className="h-3 w-3" /></button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
          <div className="space-y-2 rounded-lg border border-primary/25 bg-primary/5 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                <Sparkles className="h-3.5 w-3.5" /> Quick Mail Generator
              </span>
              <span className="text-[11px] text-muted-foreground">Auto-fills subject &amp; message</span>
            </div>
            <div className="grid gap-2 sm:grid-cols-[1fr_140px_auto]">
              <Input
                placeholder="Topic or prompt (e.g. KYC approval, Withdrawal processed)..."
                value={mailTopic}
                onChange={(e) => setMailTopic(e.target.value)}
              />
              <Select value={mailTone} onValueChange={(v) => setMailTone(v as typeof mailTone)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="professional">Professional</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                  <SelectItem value="welcome">Welcome</SelectItem>
                  <SelectItem value="update">Platform Update</SelectItem>
                </SelectContent>
              </Select>
              <Button
                type="button"
                variant="outline"
                className="whitespace-nowrap border-primary/40 text-primary hover:bg-primary/10"
                disabled={generatingMail || sending}
                onClick={() => void handleGenerateMail()}
              >
                {generatingMail ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" /> : <Sparkles className="mr-1.5 h-3.5 w-3.5" />}
                Generate Mail
              </Button>
            </div>
          </div>
          <div>
            <Label>Start from a template</Label>
            <Select value={templateId} onValueChange={applyTemplate}>
              <SelectTrigger><SelectValue placeholder="Blank email" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Blank email</SelectItem>
                {EMAIL_TEMPLATES.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div><Label>Subject</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
          <div className="flex items-center justify-between gap-4"><Label htmlFor="email-show-subject">Show subject inside email</Label><Switch id="email-show-subject" checked={showSubject} onCheckedChange={setShowSubject} disabled={sending} /></div>
          <div><Label>Message</Label><Textarea rows={8} value={body} onChange={(e) => setBody(e.target.value)} /></div>
          <Button className="w-full gradient-primary text-primary-foreground" disabled={sending} onClick={() => void send()}>
            <Send className="mr-2 h-4 w-4" /> {sending ? "Sending…" : "Send to"} {recipients.length || 0} recipient{recipients.length === 1 ? "" : "s"}
          </Button>
        </Card>

        <Card className="glass-card p-4 md:p-6">
          <div className="font-semibold">Preview</div>
          <p className="text-xs text-muted-foreground">This is exactly what recipients will see in their inbox.</p>
          <div className="mt-3 overflow-hidden rounded-xl border border-border/60 bg-card">
            <iframe title="Email preview" srcDoc={html} className="h-[620px] w-full" />
          </div>
        </Card>
      </div>

      <Card className="glass-card p-4 md:p-6">
        <div className="mb-3 font-semibold">Sent emails ({sent.length})</div>
        {sent.length === 0 && <div className="py-8 text-center text-sm text-muted-foreground">No emails sent yet.</div>}
        <div className="space-y-2">
          {sent.map((e) => (
            <div key={e.id} className="rounded-lg border border-border/40 p-3 text-sm">
              <div className="flex flex-wrap items-center gap-2">
                <div className="font-medium">{e.subject}</div>
                <Badge variant="outline">{e.to}</Badge>
                <Button size="sm" variant="outline" onClick={() => reuse(e)}>Use</Button>
                <Button size="sm" variant="outline" onClick={() => setViewEmail(e)}><Eye className="mr-1 h-3.5 w-3.5" />View</Button>
                {e.template && <Badge variant="outline" className="text-primary">{e.template}</Badge>}
                <Button size="sm" variant="outline" className="ml-auto h-8 text-destructive" aria-label="Delete email log" onClick={() => { if (!window.confirm("Delete this email log? This cannot unsend an email.")) return; void deleteLog({ data: { id: e.id } }).then(async () => { removeEmail(e.id); await refresh(); toast.success("Removed from log"); }).catch(() => toast.error("Could not delete this log")); }}>
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              </div>
              <div className="mt-1 text-[11px] text-muted-foreground">{new Date(e.createdAt).toLocaleString()}</div>
            </div>
          ))}
        </div>
      </Card>
      <Dialog open={!!viewEmail} onOpenChange={open => { if (!open) setViewEmail(null); }}><DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto"><DialogHeader><DialogTitle>{viewEmail?.subject}</DialogTitle><DialogDescription>To {viewEmail?.to} · {viewEmail ? new Date(viewEmail.createdAt).toLocaleString() : ""}</DialogDescription></DialogHeader>{viewEmail && <iframe title="Sent email" sandbox="" srcDoc={renderCustomEmail(viewEmail.subject, viewEmail.body, users.find(u => u.id === viewEmail.userId)?.fullName, viewEmail.showSubject ?? true)} className="h-[620px] w-full rounded-lg border border-border" />}</DialogContent></Dialog>
      <Card className="glass-card p-4"><div className="mb-3 font-semibold">Website email delivery activity</div>{eventError && <p>{eventError}</p>}{events.map((e, i) => <div key={`${e.timestamp}-${i}`} className="border-b border-border py-2 text-sm"><span>{e.recipient}</span> · <Badge variant="outline">{e.event_type}</Badge> {e.status} <span className="text-muted-foreground">{new Date(e.timestamp).toLocaleString()}</span></div>)}</Card>
    </div>
  );
}
