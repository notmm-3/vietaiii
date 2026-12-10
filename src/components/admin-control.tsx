import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import {
  getAdminControl, setAdminLimit, setUserAdmin, saveAutoTradeRules, DEFAULT_AUTO_RULE, type AutoRule,
} from "@/lib/admin-control.functions";

function RuleEditor({ rule, onChange }: { rule: AutoRule; onChange: (r: AutoRule) => void }) {
  return (
    <div className="grid gap-2 sm:grid-cols-4">
      <div><Label className="text-xs">Result</Label>
        <Select value={rule.outcome} onValueChange={(v) => onChange({ ...rule, outcome: v as AutoRule["outcome"] })}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="profit">Always profit</SelectItem>
            <SelectItem value="loss">Always loss</SelectItem>
            <SelectItem value="random">Random (win rate)</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div><Label className="text-xs">Min %</Label><Input type="number" value={rule.minPct} onChange={(e) => onChange({ ...rule, minPct: Number(e.target.value) })} /></div>
      <div><Label className="text-xs">Max %</Label><Input type="number" value={rule.maxPct} onChange={(e) => onChange({ ...rule, maxPct: Number(e.target.value) })} /></div>
      <div><Label className="text-xs">Win rate %</Label><Input type="number" disabled={rule.outcome !== "random"} value={rule.winRate} onChange={(e) => onChange({ ...rule, winRate: Number(e.target.value) })} /></div>
    </div>
  );
}

async function hasSession() {
  const { supabase } = await import("@/integrations/supabase/client");
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

async function guarded<T>(fn: () => Promise<T>): Promise<T> {
  if (!(await hasSession())) throw new Error("Your session expired — please sign in again to manage admin settings.");
  return fn();
}

export function AdminRightsTab() {
  const users = useStore((s) => s.users);
  const load = useServerFn(getAdminControl);
  const saveLimit = useServerFn(setAdminLimit);
  const toggle = useServerFn(setUserAdmin);
  const [adminIds, setAdminIds] = useState<string[]>([]);
  const [max, setMax] = useState(3);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const refresh = () => guarded(() => load()).then((r) => { setAdminIds(r.adminIds); setMax(r.maxAdmins); }).catch((e) => toast.error(e.message));
  useEffect(() => { void refresh(); }, []);

  const list = users.filter((u) => (u.email + u.fullName).toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="space-y-4">
      <Card className="glass-card p-4">
        <div className="flex flex-wrap items-end gap-3">
          <div><Label>Maximum number of admins</Label><Input type="number" min={1} value={max} onChange={(e) => setMax(Number(e.target.value))} className="w-32" /></div>
          <Button onClick={() => guarded(() => saveLimit({ data: { max } })).then(() => toast.success("Admin limit saved")).catch((e) => toast.error(e.message))}>Save limit</Button>
          <Badge variant="outline">{adminIds.length} / {max} admins</Badge>
        </div>
      </Card>
      <Card className="glass-card p-4">
        <Input placeholder="Search users..." value={q} onChange={(e) => setQ(e.target.value)} className="mb-3" />
        <div className="space-y-2">
          {list.map((u) => {
            const isAdm = adminIds.includes(u.id);
            return (
              <div key={u.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border/40 p-3 text-sm">
                <div><div className="font-medium">{u.fullName}</div><div className="text-xs text-muted-foreground">{u.email}</div></div>
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className={isAdm ? "text-primary" : ""}>{isAdm ? "admin" : "user"}</Badge>
                  <Button size="sm" variant={isAdm ? "outline" : "default"} disabled={busy === u.id}
                    onClick={async () => {
                      setBusy(u.id);
                      try { await guarded(() => toggle({ data: { userId: u.id, admin: !isAdm } })); toast.success(isAdm ? "Admin rights removed" : "Admin rights granted"); await refresh(); }
                      catch (e) { toast.error((e as Error).message); }
                      finally { setBusy(null); }
                    }}>
                    {isAdm ? "Remove admin" : "Make admin"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

export function AutoTradeTab() {
  const users = useStore((s) => s.users);
  const load = useServerFn(getAdminControl);
  const save = useServerFn(saveAutoTradeRules);
  const [def, setDef] = useState<AutoRule>(DEFAULT_AUTO_RULE);
  const [rules, setRules] = useState<Record<string, AutoRule>>({});
  const [q, setQ] = useState("");

  useEffect(() => {
    guarded(() => load()).then((r) => { setDef(r.auto.default ?? DEFAULT_AUTO_RULE); setRules(r.auto.users ?? {}); }).catch((e) => toast.error(e.message));
  }, []);

  const persist = () => guarded(() => save({ data: { default: def, users: rules } })).then(() => toast.success("Auto Trade AI settings saved")).catch((e) => toast.error(e.message));
  const list = users.filter((u) => (u.email + u.fullName).toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-4">
      <Card className="glass-card space-y-3 p-4">
        <div className="font-semibold">Default result for all users</div>
        <p className="text-xs text-muted-foreground">Profit/loss is a percentage of the trade amount, picked between min and max.</p>
        <RuleEditor rule={def} onChange={setDef} />
        <Button onClick={persist}>Save</Button>
      </Card>
      <Card className="glass-card space-y-3 p-4">
        <div className="font-semibold">Per-user results</div>
        <Input placeholder="Search users..." value={q} onChange={(e) => setQ(e.target.value)} />
        {list.map((u) => {
          const r = rules[u.id];
          return (
            <div key={u.id} className="space-y-2 rounded-lg border border-border/40 p-3 text-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><div className="font-medium">{u.fullName}</div><div className="text-xs text-muted-foreground">{u.email}</div></div>
                {r
                  ? <Button size="sm" variant="outline" onClick={() => { const n = { ...rules }; delete n[u.id]; setRules(n); }}>Use default</Button>
                  : <Button size="sm" onClick={() => setRules({ ...rules, [u.id]: { ...def } })}>Custom result</Button>}
              </div>
              {r && <RuleEditor rule={r} onChange={(nr) => setRules({ ...rules, [u.id]: nr })} />}
            </div>
          );
        })}
        <Button onClick={persist}>Save</Button>
      </Card>
    </div>
  );
}
