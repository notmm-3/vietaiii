import { useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { DEFAULT_NEWS, NEWS_CATEGORIES, getNewsAdmin, refreshNewsAdmin, saveNewsAdmin, type NewsConfig } from "@/lib/news.functions";

export function TopStoriesTab() {
  const load = useServerFn(getNewsAdmin);
  const save = useServerFn(saveNewsAdmin);
  const refresh = useServerFn(refreshNewsAdmin);
  const [cfg, setCfg] = useState<NewsConfig>(DEFAULT_NEWS);
  const [key, setKey] = useState("");
  const [status, setStatus] = useState<{ hasKey: boolean; fetchedAt: string | null; error: string | null; cached: number } | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = () => load().then((r) => { setCfg(r.config); setStatus(r); }).catch((e) => toast.error(e.message));
  useEffect(() => { reload(); }, []);
  const set = (p: Partial<NewsConfig>) => setCfg((c) => ({ ...c, ...p }));

  const onSave = async () => {
    setBusy(true);
    try { await save({ data: { config: cfg, apiKey: key || undefined } }); setKey(""); toast.success("Top Stories settings saved"); await reload(); }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };
  const onRefresh = async (clear: boolean) => {
    setBusy(true);
    try {
      const r = await refresh({ data: { clear } });
      if (r.ok) toast.success(`Fetched ${r.count} stories`);
      else toast.error(r.error || "Refresh failed");
      await reload();
    }
    catch (e: any) { toast.error(e.message); } finally { setBusy(false); }
  };

  return (
    <Card className="glass-card max-w-2xl space-y-5 p-5">
      <div className="flex items-center justify-between gap-3">
        <div><div className="font-semibold">Top Stories</div><div className="text-xs text-muted-foreground">Live financial news from Marketaux on the dashboard.</div></div>
        <Switch checked={cfg.enabled} onCheckedChange={(v) => set({ enabled: v })} />
      </div>

      <div className="space-y-1">
        <Label>Marketaux API key</Label>
        <Input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={status?.hasKey ? "Saved — enter a new key to replace it" : "Paste your API token"} />
        <div className="flex flex-wrap gap-2 text-[11px]">
          <Badge variant="outline" className={status?.hasKey ? "text-success" : "text-destructive"}>{status?.hasKey ? "Key saved" : "No key"}</Badge>
          <Badge variant="outline" className={status?.error ? "text-destructive" : "text-success"}>{status?.error ? `Error: ${status.error}` : status?.fetchedAt ? "Connected" : "Not checked"}</Badge>
          <span className="text-muted-foreground">Last successful refresh: {status?.fetchedAt ? new Date(status.fetchedAt).toLocaleString() : "never"} · {status?.cached ?? 0} cached</span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1">
          <Label>Stories displayed</Label>
          <Select value={cfg.countMode} onValueChange={(v) => set({ countMode: v as any })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="default">Default (5)</SelectItem><SelectItem value="custom">Custom</SelectItem></SelectContent>
          </Select>
          {cfg.countMode === "custom" && <Input type="number" min={1} max={30} value={cfg.count} onChange={(e) => set({ count: Number(e.target.value) || 1 })} />}
        </div>
        <div className="space-y-1">
          <Label>Update stories every</Label>
          <Select value={cfg.refreshMode} onValueChange={(v) => set({ refreshMode: v as any })}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent><SelectItem value="default">Default (30 minutes)</SelectItem><SelectItem value="custom">Custom</SelectItem></SelectContent>
          </Select>
          {cfg.refreshMode === "custom" && (
            <div className="flex gap-2">
              <Input type="number" min={1} value={cfg.refreshValue} onChange={(e) => set({ refreshValue: Number(e.target.value) || 1 })} />
              <Select value={cfg.refreshUnit} onValueChange={(v) => set({ refreshUnit: v as any })}>
                <SelectTrigger className="w-32"><SelectValue /></SelectTrigger>
                <SelectContent>{["minutes", "hours", "days", "weeks"].map((u) => <SelectItem key={u} value={u}>{u}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between"><Label>Categories</Label>
          <button className="text-[11px] text-primary hover:underline" onClick={() => set({ categories: DEFAULT_NEWS.categories })}>Use default (all)</button></div>
        <div className="grid gap-2 sm:grid-cols-2">
          {Object.entries(NEWS_CATEGORIES).map(([id, c]) => (
            <label key={id} className="flex items-center gap-2 text-sm">
              <input type="checkbox" checked={cfg.categories.includes(id)} onChange={(e) => set({ categories: e.target.checked ? [...cfg.categories, id] : cfg.categories.filter((x) => x !== id) })} />
              {c.label}
            </label>
          ))}
        </div>
        <div className="text-[11px] text-muted-foreground">Each category uses one request per refresh — fewer categories or longer intervals save your plan's daily limit.</div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="gradient-primary text-primary-foreground" onClick={onSave} disabled={busy}>Save settings</Button>
        <Button variant="outline" onClick={() => onRefresh(false)} disabled={busy}>Test & refresh now</Button>
        <Button variant="outline" onClick={() => onRefresh(true)} disabled={busy}>Clear cache</Button>
        <Button variant="ghost" onClick={() => setCfg({ ...DEFAULT_NEWS, enabled: cfg.enabled })} disabled={busy}>Reset to defaults</Button>
      </div>
    </Card>
  );
}
