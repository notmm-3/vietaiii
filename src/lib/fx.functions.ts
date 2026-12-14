import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** enabled = global currency switching. fxEnabled / cmcEnabled pick the API vs the original VietAi source. */
export type FxConfig = {
  enabled: boolean;
  fxEnabled: boolean;
  cmcEnabled: boolean;
  defaultCurrency: string;
  autoRefresh: boolean;
  refreshHours: number;
  cmcRefreshMinutes: number;
};
export const DEFAULT_FX: FxConfig = { enabled: true, fxEnabled: true, cmcEnabled: false, defaultCurrency: "USD", autoRefresh: true, refreshHours: 6, cmcRefreshMinutes: 15 };

type FxCache = { fetchedAt: string | null; providerUpdated: string | null; error: string | null; rates: Record<string, number>; lastConnectedAt?: string | null };
const EMPTY: FxCache = { fetchedAt: null, providerUpdated: null, error: null, rates: {} };
export type CryptoQuote = { price: number; change24h: number };
type CmcCache = { fetchedAt: string | null; lastConnectedAt: string | null; error: string | null; prices: Record<string, CryptoQuote> };
const EMPTY_CMC: CmcCache = { fetchedAt: null, lastConnectedAt: null, error: null, prices: {} };

/** CoinMarketCap asset IDs (stable; symbols can collide). */
export const CMC_IDS: Record<string, number> = {
  BTC: 1, LTC: 2, XRP: 52, DOGE: 74, USDT: 825, ETH: 1027, BNB: 1839, TRX: 1958, LINK: 1975, ADA: 2010,
  USDC: 3408, ATOM: 3794, MATIC: 3890, SOL: 5426, AVAX: 5805, SHIB: 5994, DOT: 6636, TON: 11419,
};

async function adminClient() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin as any;
}
async function readSite(admin: any): Promise<FxConfig> {
  const { data } = await admin.from("site_settings").select("value").eq("key", "fx_rates").maybeSingle();
  return { ...DEFAULT_FX, ...(data?.value ?? {}) };
}
async function readPriv<T>(admin: any, key: string, fb: T): Promise<T> {
  const { data } = await admin.from("private_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value ?? fb) as T;
}
async function writePriv(admin: any, key: string, value: unknown) {
  await admin.from("private_settings").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
}
async function fxKey(admin: any) {
  const v = await readPriv<{ key?: string }>(admin, "exchangerate_api_key", {});
  return v.key || process.env["EXCHANGE_RATE_API_KEY"] || null;
}
async function cmcKey(admin: any) {
  const v = await readPriv<{ key?: string }>(admin, "coinmarketcap_api_key", {});
  return v.key || process.env["COINMARKETCAP_API_KEY"] || null;
}

/* ---------- ExchangeRate-API (GET /v6/{key}/latest/USD) ---------- */
async function fetchRates(key: string): Promise<FxCache> {
  const now = new Date().toISOString();
  try {
    const res = await fetch(`https://v6.exchangerate-api.com/v6/${encodeURIComponent(key)}/latest/USD`);
    const j: any = await res.json().catch(() => ({}));
    if (j.result !== "success" || !j.conversion_rates) return { ...EMPTY, error: `Provider error: ${j["error-type"] ?? res.status}` };
    return { fetchedAt: now, lastConnectedAt: now, providerUpdated: j.time_last_update_utc ?? null, error: null, rates: j.conversion_rates };
  } catch {
    return { ...EMPTY, error: "Could not reach ExchangeRate-API" };
  }
}
async function refreshFx(admin: any, prev: FxCache): Promise<FxCache> {
  const key = await fxKey(admin);
  if (!key) { const n = { ...prev, error: "No API key saved" }; await writePriv(admin, "fx_cache", n); return n; }
  const r = await fetchRates(key);
  const next = r.error ? { ...prev, error: r.error } : r; // keep last good rates
  await writePriv(admin, "fx_cache", next);
  return next;
}

/* ---------- CoinMarketCap (Basic plan: /v2/cryptocurrency/quotes/latest, /v1/key/info) ---------- */
async function fetchCmc(key: string): Promise<CmcCache> {
  const now = new Date().toISOString();
  try {
    const ids = Object.values(CMC_IDS).join(",");
    const res = await fetch(`https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest?id=${ids}&convert=USD`, {
      headers: { "X-CMC_PRO_API_KEY": key, Accept: "application/json" },
    });
    const j: any = await res.json().catch(() => ({}));
    if (!res.ok || j.status?.error_code) return { ...EMPTY_CMC, error: `Provider error: ${j.status?.error_message ?? res.status}` };
    const prices: Record<string, CryptoQuote> = {};
    for (const [sym, id] of Object.entries(CMC_IDS)) {
      const q = j.data?.[String(id)]?.quote?.USD;
      if (q && typeof q.price === "number") prices[sym] = { price: q.price, change24h: q.percent_change_24h ?? 0 };
    }
    return { fetchedAt: now, lastConnectedAt: now, error: null, prices };
  } catch {
    return { ...EMPTY_CMC, error: "Could not reach CoinMarketCap" };
  }
}
async function refreshCmc(admin: any, prev: CmcCache): Promise<CmcCache> {
  const key = await cmcKey(admin);
  if (!key) { const n = { ...prev, error: "No API key saved" }; await writePriv(admin, "cmc_cache", n); return n; }
  const r = await fetchCmc(key);
  const next = r.error ? { ...prev, error: r.error } : r;
  await writePriv(admin, "cmc_cache", next);
  return next;
}
async function cmcUsage(key: string) {
  try {
    const res = await fetch("https://pro-api.coinmarketcap.com/v1/key/info", { headers: { "X-CMC_PRO_API_KEY": key, Accept: "application/json" } });
    const j: any = await res.json();
    const u = j.data?.usage, p = j.data?.plan;
    if (!u) return null;
    return { creditsUsedToday: u.current_day?.credits_used ?? null, creditsUsedMonth: u.current_month?.credits_used ?? null, creditsLeftMonth: u.current_month?.credits_left ?? null, monthlyLimit: p?.credit_limit_monthly ?? null };
  } catch { return null; }
}

/** Public: active display rates + crypto reference prices (cached server-side; never exposes keys). */
export const getFxRates = createServerFn({ method: "GET" }).handler(async () => {
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    return { enabled: false, rates: {} as Record<string, number>, updated: null as string | null, crypto: {} as Record<string, CryptoQuote>, defaultCurrency: "USD" };
  }
  const admin = await adminClient();
  const cfg = await readSite(admin);
  let rates: Record<string, number> = {};
  let updated: string | null = null;
  if (cfg.enabled && cfg.fxEnabled) {
    let cache = await readPriv<FxCache>(admin, "fx_cache", EMPTY);
    const age = cache.fetchedAt ? Date.now() - new Date(cache.fetchedAt).getTime() : Infinity;
    if (cfg.autoRefresh && age > cfg.refreshHours * 3_600_000) cache = await refreshFx(admin, cache);
    rates = cache.rates ?? {};
    updated = cache.providerUpdated;
  }
  let crypto: Record<string, CryptoQuote> = {};
  if (cfg.cmcEnabled) {
    let c = await readPriv<CmcCache>(admin, "cmc_cache", EMPTY_CMC);
    const age = c.fetchedAt ? Date.now() - new Date(c.fetchedAt).getTime() : Infinity;
    if (cfg.autoRefresh && age > cfg.cmcRefreshMinutes * 60_000) c = await refreshCmc(admin, c);
    crypto = c.prices ?? {};
  }
  return { enabled: cfg.enabled && cfg.fxEnabled, rates, updated, crypto, defaultCurrency: cfg.defaultCurrency };
});

async function assertAdmin(context: any) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Admins only");
}

export const getFxAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const admin = await adminClient();
    const c = await readPriv<FxCache>(admin, "fx_cache", EMPTY);
    const m = await readPriv<CmcCache>(admin, "cmc_cache", EMPTY_CMC);
    const ck = await cmcKey(admin);
    return {
      config: await readSite(admin),
      fx: { hasKey: !!(await fxKey(admin)), fetchedAt: c.fetchedAt, lastConnectedAt: c.lastConnectedAt ?? c.fetchedAt, providerUpdated: c.providerUpdated, error: c.error, count: Object.keys(c.rates ?? {}).length, currencies: Object.keys(c.rates ?? {}).sort() },
      cmc: { hasKey: !!ck, fetchedAt: m.fetchedAt, lastConnectedAt: m.lastConnectedAt, error: m.error, count: Object.keys(m.prices ?? {}).length, usage: ck ? await cmcUsage(ck) : null },
    };
  });

const keyRe = z.string().trim().max(100).regex(/^[A-Za-z0-9-]*$/, "Invalid key").optional();

export const saveFxAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    config: z.object({
      enabled: z.boolean(), fxEnabled: z.boolean(), cmcEnabled: z.boolean(),
      defaultCurrency: z.string().regex(/^[A-Z]{3}$/), autoRefresh: z.boolean(),
      refreshHours: z.number().min(1).max(168), cmcRefreshMinutes: z.number().min(5).max(1440),
    }),
    apiKey: keyRe,
    cmcApiKey: keyRe,
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const admin = await adminClient();
    const { error } = await admin.from("site_settings").upsert({ key: "fx_rates", value: data.config, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    if (data.apiKey) await writePriv(admin, "exchangerate_api_key", { key: data.apiKey });
    if (data.cmcApiKey) await writePriv(admin, "coinmarketcap_api_key", { key: data.cmcApiKey });
    return { ok: true };
  });

/** Admin: test the saved key (or a new one before saving) and refresh. */
export const testFxAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ provider: z.enum(["fx", "cmc"]).default("fx"), apiKey: z.string().trim().max(100).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const admin = await adminClient();
    if (data.provider === "cmc") {
      const r = data.apiKey ? await fetchCmc(data.apiKey) : await refreshCmc(admin, await readPriv<CmcCache>(admin, "cmc_cache", EMPTY_CMC));
      const p = r.prices ?? {};
      return { ok: !r.error, error: r.error, count: Object.keys(p).length, sample: { BTC: p.BTC?.price, ETH: p.ETH?.price, USDT: p.USDT?.price } as Record<string, number | undefined> };
    }
    const r = data.apiKey ? await fetchRates(data.apiKey) : await refreshFx(admin, await readPriv<FxCache>(admin, "fx_cache", EMPTY));
    return { ok: !r.error, error: r.error, count: Object.keys(r.rates ?? {}).length, sample: { EUR: r.rates?.EUR, GBP: r.rates?.GBP, NGN: r.rates?.NGN } as Record<string, number | undefined> };
  });
