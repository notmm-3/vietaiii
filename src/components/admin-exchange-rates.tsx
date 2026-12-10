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
import { DEFAULT_FX, getFxAdmin, saveFxAdmin, testFxAdmin, type FxConfig } from "@/lib/fx.functions";

type St = Awaited<ReturnType<typeof getFxAdmin>>;
const when = (d?: string | null) => (d ? new Date(d).toLocaleString() : "Never");

export function ExchangeRatesTab() {
  const load = useServerFn(getFxAdmin);
  const save = useServerFn(saveFxAdmin);
  const test = useServerFn(testFxAdmin);
  const [cfg, setCfg] = useState<FxConfig>(DEFAULT_FX);
  const [key, setKey] = useState("");
  const [cmcKey, setCmcKey] = useState("");
  const [st, setSt] = useState<St | null>(null);
  const [busy, setBusy] = useState(false);

  const reload = () => load().then((r) => { setCfg({ ...DEFAULT_FX, ...r.config }); setSt(r); }).catch((e) => toast.error(e.message));
  useEffect(() => { reload(); }, []);

  const run = async (fn: () => Promise<void>) => { setBusy(true); try { await fn(); } catch (e: any) { toast.error(e.message); } finally { setBusy(false); } };
  const onSave = (msg = "Settings saved") => run(async () => {
    await save({ data: { config: cfg, apiKey: key || undefined, cmcApiKey: cmcKey || undefined } });
    setKey(""); setCmcKey(""); toast.success(msg); await reload();
  });
  const onTest = (provider: "fx" | "cmc") => run(async () => {
    const k = provider === "fx" ? key : cmcKey;
    const r = await test({ data: { provider, apiKey: k || undefined } });
    const s = Object.entries(r.sample).filter(([, v]) => v != null).map(([c, v]) => provider === "fx" ? `${v} ${c}` : `${c} $${Number(v).toLocaleString()}`).join(", ");
    if (r.ok) toast.success(`Connected — ${r.count} ${provider === "fx" ? "currencies" : "coins"}. ${s}`);
    else toast.error(r.error || "Test failed");
    await reload();
  });

  const Status = ({ ok, err, has }: { ok: boolean; err?: string | null; has?: boolean }) =>
    !has ? <Badge variant="outline">No API key</Badge> : err ? <Badge variant="destructive">{err}</Badge> : ok ? <Badge className="bg-success text-success-foreground">Connected</Badge> : <Badge variant="outline">Not tested</Badge>;

  return (
    <div className="max-w-3xl space-y-5">
      {/* A — ExchangeRate-API */}
      <Card className="glass-card space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <div><div className="font-semibold">ExchangeRate-API</div><div className="text-xs text-muted-foreground">World currency rates · exchangerate-api.com</div></div>
          <label className="flex items-center gap-2 text-sm">{cfg.fxEnabled ? "On" : "Off"}<Switch checked={cfg.fxEnabled} onCheckedChange={(v) => setCfg({ ...cfg, fxEnabled: v })} /></label>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Status has={st?.fx.hasKey} ok={!!st?.fx.fetchedAt} err={st?.fx.error} />
          <Badge variant="outline">{st?.fx.count ?? 0} currencies</Badge>
          <Badge variant="outline">Last connected: {when(st?.fx.lastConnectedAt)}</Badge>
          <Badge variant="outline">Rates updated: {when(st?.fx.fetchedAt)}</Badge>
        </div>
        <div className="space-y-1.5">
          <Label>API key {st?.fx.hasKey && <span className="text-muted-foreground">(saved — leave blank to keep it)</span>}</Label>
          <Input type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder={st?.fx.hasKey ? "Paste a new key to update" : "Paste your ExchangeRate-API key"} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !key} onClick={() => onSave(st?.fx.hasKey ? "API key updated" : "API key saved")}>{st?.fx.hasKey ? "Update API key" : "Save API key"}</Button>
          <Button disabled={busy} variant="outline" onClick={() => onTest("fx")}>{key ? "Test this key" : "Test connection & refresh rates"}</Button>
        </div>
      </Card>

      {/* B — CoinMarketCap */}
      <Card className="glass-card space-y-4 p-5">
        <div className="flex items-center justify-between gap-3">
          <div><div className="font-semibold">CoinMarketCap</div><div className="text-xs text-muted-foreground">Crypto market prices · coinmarketcap.com/api (Basic free plan supported)</div></div>
          <label className="flex items-center gap-2 text-sm">{cfg.cmcEnabled ? "On" : "Off"}<Switch checked={cfg.cmcEnabled} onCheckedChange={(v) => setCfg({ ...cfg, cmcEnabled: v })} /></label>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <Status has={st?.cmc.hasKey} ok={!!st?.cmc.fetchedAt} err={st?.cmc.error} />
          <Badge variant="outline">{st?.cmc.count ?? 0} coins</Badge>
          <Badge variant="outline">Last connected: {when(st?.cmc.lastConnectedAt)}</Badge>
          <Badge variant="outline">Prices updated: {when(st?.cmc.fetchedAt)}</Badge>
          {st?.cmc.usage && <Badge variant="outline">Credits: {st.cmc.usage.creditsUsedMonth ?? "?"} used this month · {st.cmc.usage.creditsLeftMonth ?? "?"} left{st.cmc.usage.monthlyLimit ? ` of ${st.cmc.usage.monthlyLimit}` : ""}</Badge>}
        </div>
        <div className="space-y-1.5">
          <Label>API key {st?.cmc.hasKey && <span className="text-muted-foreground">(saved — leave blank to keep it)</span>}</Label>
          <Input type="password" value={cmcKey} onChange={(e) => setCmcKey(e.target.value)} placeholder={st?.cmc.hasKey ? "Paste a new key to update" : "Paste your CoinMarketCap API key"} />
          <p className="text-xs text-muted-foreground">Get it at pro.coinmarketcap.com → sign up (Basic, free) → Overview → API Key → Copy. Each refresh uses 1 of your 10,000 monthly credits.</p>
        </div>
        <div className="space-y-1.5">
          <Label>Update coin prices every (minutes)</Label>
          <Input type="number" min={5} max={1440} value={cfg.cmcRefreshMinutes} onChange={(e) => setCfg({ ...cfg, cmcRefreshMinutes: Math.max(5, Math.min(1440, Number(e.target.value) || 15)) })} />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button disabled={busy || !cmcKey} onClick={() => onSave(st?.cmc.hasKey ? "API key updated" : "API key saved")}>{st?.cmc.hasKey ? "Update API key" : "Save API key"}</Button>
          <Button disabled={busy} variant="outline" onClick={() => onTest("cmc")}>{cmcKey ? "Test this key" : "Test connection & refresh prices"}</Button>
        </div>
      </Card>

      {/* C — Global settings */}
      <Card className="glass-card space-y-4 p-5">
        <div className="font-semibold">Global Currency Settings</div>
        <label className="flex items-center justify-between gap-3 text-sm">Let members choose their display currency<Switch checked={cfg.enabled} onCheckedChange={(v) => setCfg({ ...cfg, enabled: v })} /></label>
        <label className="flex items-center justify-between gap-3 text-sm">Update rates automatically<Switch checked={cfg.autoRefresh} onCheckedChange={(v) => setCfg({ ...cfg, autoRefresh: v })} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Crypto price source</Label>
            <Select value={cfg.cmcEnabled ? "cmc" : "orig"} onValueChange={(v) => setCfg({ ...cfg, cmcEnabled: v === "cmc" })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="cmc">CoinMarketCap API</SelectItem><SelectItem value="orig">Original VietAi pricing</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Currency rate source</Label>
            <Select value={cfg.fxEnabled ? "fx" : "orig"} onValueChange={(v) => setCfg({ ...cfg, fxEnabled: v === "fx" })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="fx">ExchangeRate-API</SelectItem><SelectItem value="orig">Original VietAi (USD only)</SelectItem></SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Default display currency</Label>
            <Select value={cfg.defaultCurrency} onValueChange={(v) => setCfg({ ...cfg, defaultCurrency: v })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent className="max-h-72">{(st?.fx.currencies?.length ? st.fx.currencies : ["USD"]).map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label>Update currency rates every (hours)</Label>
            <Input type="number" min={1} max={168} value={cfg.refreshHours} onChange={(e) => setCfg({ ...cfg, refreshHours: Math.max(1, Math.min(168, Number(e.target.value) || 6)) })} />
          </div>
        </div>
        <p className="text-xs text-muted-foreground">Turning an API off switches straight back to the original VietAi system; saved keys are kept. Balances and records are never changed — only how amounts are shown.</p>
        <Button disabled={busy} onClick={() => onSave()} className="gradient-primary text-primary-foreground">Save settings</Button>
      </Card>
    </div>
  );
}
