import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Activity, RefreshCw } from "lucide-react";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import { listActivity, logActivity, type ActivityRow } from "@/lib/activity.functions";
import { isSilentImpersonation } from "@/lib/session-guard";

function deviceLabel() {
  if (typeof navigator === "undefined") return "";
  const ua = navigator.userAgent;
  const os = /iPhone|iPad/.test(ua) ? "iOS" : /Android/.test(ua) ? "Android" : /Mac/.test(ua) ? "macOS" : /Windows/.test(ua) ? "Windows" : "Other";
  const br = /Edg\//.test(ua) ? "Edge" : /Chrome\//.test(ua) ? "Chrome" : /Firefox\//.test(ua) ? "Firefox" : /Safari\//.test(ua) ? "Safari" : "Browser";
  return `${br} on ${os}`;
}

async function hasSession() {
  const { data } = await supabase.auth.getSession();
  return !!data.session;
}

/** Records sign-ins and new transactions to the cloud so activity is visible on every device. */
export function ActivityLogger() {
  const txs = useStore((s) => s.transactions);
  const cryptoTxs = useStore((s) => s.cryptoTxs);
  const uid = useStore((s) => s.currentUser()?.id);
  const impersonatorId = useStore((s) => s.impersonatorId);
  const seen = useRef<Set<string> | null>(null);
  const seenCrypto = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (!uid || impersonatorId || isSilentImpersonation()) return;
    const key = `activity_signin_${uid}`;
    if (sessionStorage.getItem(key)) return;
    // Mark before awaiting so a strict-mode/remounted effect cannot record the same browser sign-in twice.
    sessionStorage.setItem(key, "1");
    void (async () => {
      if (!(await hasSession()) || isSilentImpersonation()) return;
      logActivity({ data: { kind: "Sign in", detail: "Signed in to account", device: deviceLabel() } }).catch(() => {});
    })();
  }, [uid, impersonatorId]);

  useEffect(() => {
    if (!uid || impersonatorId || isSilentImpersonation()) return;
    const mine = txs.filter((t) => t.userId === uid);
    if (!seen.current) { seen.current = new Set(mine.map((t) => t.id)); return; }
    const fresh = mine.filter((t) => !seen.current!.has(t.id));
    fresh.forEach((t) => seen.current!.add(t.id));
    if (!fresh.length) return;
    void (async () => {
      if (!(await hasSession()) || isSilentImpersonation()) return;
      for (const t of fresh) {
        logActivity({ data: { kind: t.type, detail: `${t.type} $${Number(t.amount).toLocaleString()} · ${t.status}${t.method ? " · " + t.method : ""}`.slice(0, 300), device: deviceLabel() } }).catch(() => {});
      }
    })();
  }, [txs, uid, impersonatorId]);

  useEffect(() => {
    if (!uid || impersonatorId || isSilentImpersonation()) return;
    const mine = cryptoTxs.filter((t) => t.userId === uid && (t.kind === "crypto_deposit" || t.kind === "crypto_withdraw"));
    if (!seenCrypto.current) { seenCrypto.current = new Set(mine.map((t) => t.id)); return; }
    const fresh = mine.filter((t) => !seenCrypto.current!.has(t.id));
    fresh.forEach((t) => seenCrypto.current!.add(t.id));
    if (!fresh.length) return;
    void (async () => {
      if (!(await hasSession()) || isSilentImpersonation()) return;
      for (const t of fresh) {
        const kind = t.kind === "crypto_deposit" ? "Vault deposit" : "Vault withdrawal";
        const detail = `${kind} ${t.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })} ${t.coin} · $${t.usd.toLocaleString()} · ${t.status}`.slice(0, 300);
        logActivity({ data: { kind, detail, device: deviceLabel() } }).catch(() => {});
      }
    })();
  }, [cryptoTxs, uid, impersonatorId]);

  return null;
}

export function ActivityFeed({ all = false }: { all?: boolean }) {
  const [rows, setRows] = useState<ActivityRow[] | null>(null);
  const [err, setErr] = useState("");
  const users = useStore((s) => s.users);
  const load = async () => {
    setErr("");
    try { if (!(await hasSession())) { setErr("Sign in to view activity."); setRows([]); return; } setRows(await listActivity({ data: { all } })); }
    catch (e) { setErr(e instanceof Error ? e.message : "Could not load activity"); setRows([]); }
  };
  useEffect(() => { void load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [all]);
  const who = (id: string) => { const u = users.find((x) => x.id === id); return u ? `${u.fullName} · ${u.email}` : id.slice(0, 8); };

  return (
    <Card className="glass p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-semibold"><Activity className="h-4 w-4 text-primary" /> {all ? "All account activity" : "Account activity (all devices)"}</div>
        <Button size="sm" variant="outline" onClick={() => void load()}><RefreshCw className="h-3.5 w-3.5" /> Refresh</Button>
      </div>
      {err && <div className="mb-3 text-sm text-destructive">{err}</div>}
      {rows === null ? <div className="h-24 animate-pulse rounded-md bg-muted" /> : rows.length === 0 ? (
        <div className="text-sm text-muted-foreground">No activity recorded yet.</div>
      ) : (
        <div className="max-h-[480px] divide-y divide-border overflow-y-auto">
          {rows.map((r) => (
            <div key={r.id} className="flex flex-wrap items-start justify-between gap-2 py-2.5 text-sm">
              <div className="min-w-0">
                <div className="font-medium">{r.kind}</div>
                <div className="break-words text-xs text-muted-foreground">{r.detail}</div>
                {all && <div className="text-xs text-muted-foreground">{who(r.userId)}</div>}
              </div>
              <div className="text-right text-xs text-muted-foreground">
                <div>{new Date(r.createdAt).toLocaleString()}</div>
                <div>{r.device}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
