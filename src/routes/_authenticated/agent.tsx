import { createFileRoute, Link, useRouter, type ErrorComponentProps } from "@tanstack/react-router";
import { queryOptions, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { agentDashboard, createAgentSignupLink, agentAdjustMember, agentAssignService, agentSendMemberEmail } from "@/lib/agents.functions";
import { chatAdminReply } from "@/lib/chat.functions";
import { PaymentPageComposer } from "@/components/payment-page-composer";
import { AccountAvailabilityButton } from "@/components/account-availability";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { fmtUsd } from "@/lib/prices";
import { useStore } from "@/lib/store";
import { toast } from "sonner";

const agentQuery = queryOptions({ queryKey: ["agent-dashboard"], queryFn: () => agentDashboard(), refetchInterval: 15000, retry: false });
export const Route = createFileRoute("/_authenticated/agent")({
  head: () => ({ meta: [{ title: "Agent workspace — VietAi" }, { name: "description", content: "Manage your assigned VietAi members, support conversations and permitted account actions." }, { property: "og:title", content: "Agent workspace — VietAi" }, { property: "og:description", content: "Your assigned members and permitted account actions." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }),
  ssr: false,
  loader: ({ context }) => context.queryClient.ensureQueryData(agentQuery),
  component: AgentWorkspace,
  errorComponent: AgentAccessStatus,
});
function AgentAccessStatus({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  const unavailable = error instanceof Error && error.message.includes("agent action is not enabled");
  return <section className="mx-auto max-w-xl space-y-4 py-12">
    <h1 className="text-2xl font-semibold">{unavailable ? "Agent access is not enabled" : "Agent workspace unavailable"}</h1>
    <p className="text-sm text-muted-foreground">{unavailable ? "Your administrator must enable agent access for this account. Member assignments and permitted actions will appear here once granted." : "Your workspace could not be loaded. Check your connection and try again."}</p>
    <div className="flex flex-wrap gap-2"><Button onClick={() => { void router.invalidate(); reset(); }}>Try again</Button><Button variant="outline" asChild><Link to="/dashboard">Account dashboard</Link></Button></div>
  </section>;
}
function AgentWorkspace() {
  const { data } = useSuspenseQuery(agentQuery);
  const queryClient = useQueryClient();
  const refresh = () => void queryClient.invalidateQueries({ queryKey: agentQuery.queryKey });
  const invite = useServerFn(createAgentSignupLink);
  const adjust = useServerFn(agentAdjustMember);
  const service = useServerFn(agentAssignService);
  const email = useServerFn(agentSendMemberEmail);
  const reply = useServerFn(chatAdminReply);
  const bots = useStore(s => s.bots);
  const traders = useStore(s => s.traders);
  const mining = useStore(s => s.miningPlans);
  const [memberId, setMemberId] = useState("");
  const [busy, setBusy] = useState(false);
  const [operation, setOperation] = useState("profit");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<"bot" | "copy" | "mining">("bot");
  const [refId, setRefId] = useState("");
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [requestId, setRequestId] = useState<string | null>(null);
  const options = kind === "bot" ? bots : kind === "copy" ? traders : mining;
  const selected = data.members.find(m => m.id === memberId);
  const wallet = data.wallets.find(w => w.user_id === memberId);
  const perform = async (operation: string) => {
    if (!memberId || busy) return;
    if (!window.confirm(`Apply this ${operation === "email" ? "account email" : operation === "service" ? "service assignment" : "manual adjustment"} to ${selected?.email}?`)) return;
    setBusy(true);
    const id = requestId ?? crypto.randomUUID(); setRequestId(id);
    try {
      if (operation === "email") { const r = await email({ data: { userId: memberId, subject, body, requestId: id } }); if (!r.ok) throw new Error(r.error); }
      else if (operation === "service") await service({ data: { userId: memberId, kind, refId, invested: Number(amount), requestId: id } });
      else await adjust({ data: { userId: memberId, amount: Number(amount), note, requestId: id, profit: operation === "profit" } });
      setRequestId(null); setAmount(""); setNote(""); setSubject(""); setBody(""); refresh(); toast.success("Account action completed");
    } catch (e) { toast.error(e instanceof Error ? e.message : "This action could not be completed"); }
    finally { setBusy(false); }
  };
  const actions = [{ value: "profit", label: "Manual profit adjustment", permission: "profit" }, { value: "adjustment", label: "Balance adjustment", permission: "transactions" }, { value: "service", label: "Assign service", permission: "services" }, { value: "email", label: "Account email", permission: "email" }].filter(a => data.permissions[a.permission]);
  const activeAction = actions.some(a => a.value === operation) ? operation : actions[0]?.value ?? "";
  return <div className="space-y-6"><header className="flex flex-wrap items-center justify-between gap-4"><div><h1 className="text-2xl font-semibold">Agent workspace</h1><p className="text-sm text-muted-foreground">{data.members.length} assigned members</p></div>{data.permissions.invites && <Button loading={busy} onClick={async () => { setBusy(true); try { const link = await invite(); await navigator.clipboard.writeText(`${window.location.origin}/join/${link.token}`); refresh(); toast.success("Signup link copied"); } catch { toast.error("Could not create signup link"); } finally { setBusy(false); } }}>Generate signup link</Button>}</header>
    <Tabs defaultValue="members"><TabsList className="h-auto flex-wrap"><TabsTrigger value="members">Members</TabsTrigger>{data.permissions.history && <TabsTrigger value="history">Transactions</TabsTrigger>}{data.permissions.chat && <TabsTrigger value="chat">Live chat</TabsTrigger>}{data.permissions.payments && <TabsTrigger value="payments">Payment pages</TabsTrigger>}{data.permissions.invites && <TabsTrigger value="invites">Signup links</TabsTrigger>}</TabsList>
      <TabsContent value="members" className="space-y-4"><div className="grid gap-4 lg:grid-cols-[1fr_1fr]"><div className="space-y-2">{data.members.length === 0 && <p className="py-8 text-muted-foreground">No members assigned yet.</p>}{data.members.map(m => <Card key={m.id} className={`space-y-3 p-4 ${m.id === memberId ? "border-primary" : ""}`}><div className="font-semibold">{m.full_name}</div><div className="break-all text-sm text-muted-foreground">{m.email}</div>{data.permissions.balances && <div className="text-sm">Balance {fmtUsd(Number(data.wallets.find(w => w.user_id === m.id)?.balance ?? 0))}</div>}<Button variant="outline" size="sm" onClick={() => { setMemberId(m.id); setOperation(actions[0]?.value ?? ""); setRequestId(null); }}>Select member</Button></Card>)}</div><section className="space-y-4">{selected ? <><h2 className="font-semibold">{selected.full_name}</h2>{data.permissions.balances && <div className="flex flex-wrap gap-3 text-sm"><Badge variant="outline">Balance {fmtUsd(Number(wallet?.balance ?? 0))}</Badge><Badge variant="outline">Profit {fmtUsd(Number(wallet?.total_profit ?? 0))}</Badge></div>}{data.permissions.restrictions && <AccountAvailabilityButton userId={selected.id} />}{actions.length > 0 && <><Select value={activeAction} onValueChange={v => { setOperation(v); setRequestId(null); }}><SelectTrigger aria-label="Agent account action"><SelectValue /></SelectTrigger><SelectContent>{actions.map(a => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent></Select>{activeAction === "email" ? <><div><Label>Subject</Label><Input value={subject} onChange={e => setSubject(e.target.value)} /></div><div><Label>Account message</Label><Textarea rows={6} value={body} onChange={e => setBody(e.target.value)} /></div></> : <><div><Label>Amount (USD)</Label><Input type="number" value={amount} onChange={e => setAmount(e.target.value)} /></div>{activeAction === "service" ? <><Select value={kind} onValueChange={v => { setKind(v as typeof kind); setRefId(""); }}><SelectTrigger aria-label="Service type"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="bot">AI bot</SelectItem><SelectItem value="copy">Copy trading</SelectItem><SelectItem value="mining">Crypto / gold mining</SelectItem></SelectContent></Select><Select value={refId} onValueChange={setRefId}><SelectTrigger aria-label="Service"><SelectValue placeholder="Choose a service" /></SelectTrigger><SelectContent>{options.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}</SelectContent></Select></> : <div><Label>Adjustment reason</Label><Textarea value={note} onChange={e => setNote(e.target.value)} /></div>}</>}<Button loading={busy} onClick={() => { void perform(activeAction); }}>Apply to member</Button></>}</> : <p className="text-sm text-muted-foreground">No member selected</p>}</section></div></TabsContent>
      <TabsContent value="history"><div className="overflow-x-auto"><table className="w-full text-sm"><thead><tr className="text-left text-muted-foreground"><th className="py-3">Member</th><th>Type</th><th>Amount</th><th>Status</th><th>Date</th></tr></thead><tbody>{data.transactions.map(t => <tr key={t.id} className="border-t border-border"><td className="py-3">{data.members.find(m => m.id === t.user_id)?.email}</td><td>{t.type}</td><td>{fmtUsd(Number(t.amount))}</td><td>{t.status}</td><td>{new Date(t.created_at ?? "").toLocaleString()}</td></tr>)}</tbody></table></div></TabsContent>
      <TabsContent value="chat" className="space-y-3">{!data.messages.length && <p className="py-8 text-muted-foreground">No member messages yet.</p>}{data.messages.map(m => <Card key={m.id} className="space-y-3 p-4"><div className="flex flex-wrap gap-2"><span className="font-medium">{m.name}</span><span className="text-sm text-muted-foreground">{m.email}</span><Badge variant="outline">{m.status}</Badge></div><p className="whitespace-pre-wrap text-sm">{m.body}</p>{m.reply && <p className="whitespace-pre-wrap border-l-2 border-primary pl-3 text-sm">{m.reply}</p>}{m.status !== "closed" && <><Textarea aria-label={`Reply to ${m.name}`} value={drafts[m.id] ?? ""} onChange={e => setDrafts(ds => ({ ...ds, [m.id]: e.target.value }))} /><Button loading={busy} size="sm" onClick={async () => { setBusy(true); try { await reply({ data: { id: m.id, reply: drafts[m.id] ?? "" } }); setDrafts(ds => ({ ...ds, [m.id]: "" })); refresh(); toast.success("Reply sent"); } catch { toast.error("Could not send this reply"); } finally { setBusy(false); } }}>Send reply</Button></>}</Card>)}</TabsContent>
      <TabsContent value="payments"><Select value={memberId} onValueChange={setMemberId}><SelectTrigger aria-label="Payment recipient"><SelectValue placeholder="Choose assigned member" /></SelectTrigger><SelectContent>{data.members.map(m => <SelectItem key={m.id} value={m.id}>{m.email}</SelectItem>)}</SelectContent></Select>{memberId && <div className="mt-4"><PaymentPageComposer userId={memberId} /></div>}</TabsContent>
      <TabsContent value="invites" className="space-y-3">{data.links.map(l => <div key={l.token} className="space-y-1 border-b border-border py-3"><a href={`/join/${l.token}`} className="break-all text-sm text-primary">Open signup link</a><div className="text-xs text-muted-foreground">Expires {new Date(l.expires_at).toLocaleDateString()}</div><Button size="sm" variant="outline" onClick={async () => { await navigator.clipboard.writeText(`${window.location.origin}/join/${l.token}`); toast.success("Link copied"); }}>Copy</Button></div>)}</TabsContent>
    </Tabs>
  </div>;
}