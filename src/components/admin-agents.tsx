import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { adminListAgents, adminSaveAgent, adminAssignAgentMember } from "@/lib/agents.functions";
import { AGENT_PERMISSIONS, ADMIN_ONLY_FEATURES } from "@/lib/agent-permissions";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";

type AgentData = Awaited<ReturnType<typeof adminListAgents>>;
export function AgentsTab() {
  const users = useStore(s => s.users).filter(u => u.role !== "admin" && u.id.includes("-"));
  const load = useServerFn(adminListAgents);
  const save = useServerFn(adminSaveAgent);
  const assign = useServerFn(adminAssignAgentMember);
  const [data, setData] = useState<AgentData | null>(null);
  const [error, setError] = useState("");
  const [userId, setUserId] = useState("");
  const [enabled, setEnabled] = useState(true);
  const [permissions, setPermissions] = useState<Record<string, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [audit, setAudit] = useState<AgentData["activity"][number] | null>(null);
  const refresh = async () => { try { setData(await load()); setError(""); } catch { setError("Could not load agents"); } };
  useEffect(() => { void refresh(); }, []);
  const choose = (id: string) => { setUserId(id); const agent = data?.accounts.find(a => a.user_id === id); setEnabled(agent?.enabled ?? true); setPermissions((agent?.permissions ?? {}) as Record<string, boolean>); };
  const name = (id: string | null) => users.find(u => u.id === id)?.email ?? id ?? "—";
  return <div className="space-y-6">
    {error && <div role="alert">{error}<Button variant="outline" onClick={() => void refresh()}>Retry</Button></div>}
    <Card className="space-y-4 p-4"><h2 className="font-semibold">Agent access</h2><Select value={userId} onValueChange={choose}><SelectTrigger aria-label="Agent account"><SelectValue placeholder="Choose a member to grant agent access" /></SelectTrigger><SelectContent>{users.map(u => <SelectItem key={u.id} value={u.id}>{u.fullName} · {u.email}</SelectItem>)}</SelectContent></Select>{userId && <><label className="flex items-center justify-between text-sm">Agent dashboard enabled<Switch checked={enabled} onCheckedChange={setEnabled} /></label><div className="grid gap-3 sm:grid-cols-2">{AGENT_PERMISSIONS.map(p => <label key={p.key} className="flex items-center justify-between gap-3 rounded-lg border border-border p-3 text-sm"><span>{p.label}</span><Switch checked={permissions[p.key] === true} onCheckedChange={v => setPermissions(ps => ({ ...ps, [p.key]: v }))} /></label>)}</div><Button loading={busy} onClick={async () => { setBusy(true); try { await save({ data: { userId, enabled, permissions } }); await refresh(); toast.success("Agent permissions saved"); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not save agent"); } finally { setBusy(false); } }}>Save agent access</Button></>}</Card>
    <section className="space-y-2"><h2 className="font-semibold">Agents ({data?.accounts.length ?? 0})</h2>{data?.accounts.map(a => <div key={a.user_id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3"><div><span>{name(a.user_id)}</span><Badge className="ml-2" variant="outline">{a.enabled ? "Enabled" : "Disabled"}</Badge><div className="text-xs text-muted-foreground">{data.assignments.filter(s => s.agent_id === a.user_id).length} assigned members</div></div><Button variant="outline" size="sm" onClick={() => choose(a.user_id)}>Edit access</Button></div>)}</section>
    <section className="space-y-3"><h2 className="font-semibold">Member assignments</h2>{users.map(u => <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-2 text-sm"><div className="min-w-0 break-all">{u.fullName} · {u.email}</div><Select value={data?.assignments.find(a => a.user_id === u.id)?.agent_id ?? "none"} onValueChange={async v => { try { await assign({ data: { userId: u.id, agentId: v === "none" ? null : v } }); await refresh(); toast.success("Member assignment updated"); } catch (e) { toast.error(e instanceof Error ? e.message : "Could not assign member"); } }}><SelectTrigger className="w-64" aria-label={`Agent for ${u.email}`}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="none">Unassigned</SelectItem>{data?.accounts.filter(a => a.enabled && a.user_id !== u.id).map(a => <SelectItem key={a.user_id} value={a.user_id}>{name(a.user_id)}</SelectItem>)}</SelectContent></Select></div>)}</section>
    <section><h2 className="mb-2 font-semibold">Admin-only features</h2><ul className="grid gap-2 text-sm text-muted-foreground sm:grid-cols-2">{ADMIN_ONLY_FEATURES.map(f => <li key={f}>{f}</li>)}</ul></section>
    <section><div className="mb-3 flex justify-between"><h2 className="font-semibold">Agent activity</h2><Button size="sm" variant="outline" onClick={() => void refresh()}>Refresh</Button></div>{!data?.activity.length && <p className="text-sm text-muted-foreground">No agent activity yet.</p>}{data?.activity.map(a => <div key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-border py-3 text-sm"><div><div>{a.action.replaceAll("_", " ")}</div><div className="break-all text-xs text-muted-foreground">{name(a.agent_id)} · {name(a.user_id)} · {new Date(a.created_at).toLocaleString()}</div></div><Button size="sm" variant="outline" onClick={() => setAudit(a)}>View details</Button></div>)}</section>
    <Dialog open={!!audit} onOpenChange={v => { if (!v) setAudit(null); }}><DialogContent className="max-h-[80vh] overflow-y-auto"><DialogHeader><DialogTitle>Agent activity details</DialogTitle></DialogHeader><pre className="whitespace-pre-wrap break-all text-sm">{JSON.stringify(audit?.detail, null, 2)}</pre></DialogContent></Dialog>
  </div>;
}