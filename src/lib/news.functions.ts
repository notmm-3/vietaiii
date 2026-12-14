import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const NEWS_CATEGORIES: Record<string, { label: string; tag: string; q: string }> = {
  crypto: { label: "Bitcoin & Crypto", tag: "CRYPTO", q: "bitcoin | crypto | ethereum" },
  tech: { label: "NVIDIA & Big Tech", tag: "TECH", q: "nvidia | apple | microsoft" },
  stocks: { label: "S&P 500 & Stocks", tag: "STOCKS", q: "\"s&p 500\" | \"stock market\" | nasdaq" },
  forex: { label: "Forex (USD/JPY)", tag: "FX", q: "\"usd/jpy\" | yen | dollar | forex" },
  gold: { label: "Gold & Metals", tag: "GOLD", q: "gold | silver" },
  ai: { label: "Artificial Intelligence", tag: "AI", q: "\"artificial intelligence\" | openai" },
  economy: { label: "Global Economy", tag: "ECON", q: "economy | inflation | gdp" },
  rates: { label: "Rates & Central Banks", tag: "RATES", q: "\"federal reserve\" | \"interest rate\" | ecb" },
};

export type NewsConfig = {
  enabled: boolean;
  countMode: "default" | "custom";
  count: number;
  refreshMode: "default" | "custom";
  refreshValue: number;
  refreshUnit: "minutes" | "hours" | "days" | "weeks";
  categories: string[];
};
export const DEFAULT_NEWS: NewsConfig = {
  enabled: true, countMode: "default", count: 5, refreshMode: "default", refreshValue: 30, refreshUnit: "minutes",
  categories: Object.keys(NEWS_CATEGORIES),
};
export const DEFAULT_COUNT = 5;
export const DEFAULT_REFRESH_MS = 30 * 60_000;

export type Story = { id: string; title: string; url: string; source: string; publishedAt: string; tag: string };
type Cache = { fetchedAt: string | null; lastAttempt: string | null; error: string | null; stories: Story[] };

const UNIT_MS = { minutes: 60_000, hours: 3_600_000, days: 86_400_000, weeks: 604_800_000 };
export function refreshMs(c: NewsConfig) {
  if (c.refreshMode === "default") return DEFAULT_REFRESH_MS;
  const min = c.refreshUnit === "minutes" ? 5 : 1;
  return Math.max(min, c.refreshValue) * UNIT_MS[c.refreshUnit];
}
export function storyCount(c: NewsConfig) {
  return c.countMode === "default" ? DEFAULT_COUNT : Math.min(30, Math.max(1, Math.round(c.count)));
}

async function getAdminClient() {
  return (await import("@/integrations/supabase/client.server")).supabaseAdmin as any;
}
async function readCfg(admin: any): Promise<NewsConfig> {
  const { data } = await admin.from("site_settings").select("value").eq("key", "top_stories").maybeSingle();
  return { ...DEFAULT_NEWS, ...(data?.value ?? {}) };
}
async function readPriv<T>(admin: any, key: string, fb: T): Promise<T> {
  const { data } = await admin.from("private_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value ?? fb) as T;
}
async function writePriv(admin: any, key: string, value: unknown) {
  await admin.from("private_settings").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
}
async function apiKey(admin: any): Promise<string | null> {
  const v = await readPriv<{ key?: string }>(admin, "marketaux_api_key", {});
  return v.key || process.env["MARKETAUX_API_KEY"] || null;
}

async function fetchStories(key: string, cfg: NewsConfig): Promise<Story[]> {
  const cats = cfg.categories.filter((c) => NEWS_CATEGORIES[c]);
  const use = cats.length ? cats : Object.keys(NEWS_CATEGORIES);
  const want = storyCount(cfg);
  const results = await Promise.all(use.map(async (c) => {
    const u = new URL("https://api.marketaux.com/v1/news/all");
    u.searchParams.set("api_token", key);
    u.searchParams.set("language", "en");
    u.searchParams.set("limit", "3");
    u.searchParams.set("search", NEWS_CATEGORIES[c].q);
    const r = await fetch(u.toString());
    const j: any = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j?.error?.message || `News service error (${r.status})`);
    return (j.data ?? []).map((a: any): Story => ({
      id: a.uuid, title: a.title, url: a.url, source: a.source, publishedAt: a.published_at, tag: NEWS_CATEGORIES[c].tag,
    }));
  }));
  const seen = new Set<string>();
  return results.flat()
    .filter((s) => s.title && s.url && !seen.has(s.id) && !seen.has(s.title.toLowerCase()) && (seen.add(s.id), seen.add(s.title.toLowerCase())))
    .sort((a, b) => +new Date(b.publishedAt) - +new Date(a.publishedAt))
    .slice(0, Math.max(want, 30));
}

async function refresh(admin: any, cfg: NewsConfig, cache: Cache): Promise<Cache> {
  const key = await apiKey(admin);
  const now = new Date().toISOString();
  if (!key) return { ...cache, lastAttempt: now, error: "API key not set" };
  try {
    const stories = await fetchStories(key, cfg);
    const next = { fetchedAt: now, lastAttempt: now, error: null, stories: stories.length ? stories : cache.stories };
    await writePriv(admin, "news_cache", next);
    return next;
  } catch (e: any) {
    console.error("news refresh failed", e);
    const next = { ...cache, lastAttempt: now, error: String(e?.message || e) };
    await writePriv(admin, "news_cache", next);
    return next;
  }
}

const EMPTY: Cache = { fetchedAt: null, lastAttempt: null, error: null, stories: [] };

/** Public: cached top stories shared by all visitors. */
export const getTopStories = createServerFn({ method: "GET" }).handler(async () => {
  if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
    return { enabled: false, stories: [] as Story[], fetchedAt: null, error: null };
  }
  const admin = await getAdminClient();
  const cfg = await readCfg(admin);
  if (!cfg.enabled) return { enabled: false, stories: [] as Story[], fetchedAt: null, error: null };
  let cache = await readPriv<Cache>(admin, "news_cache", EMPTY);
  const last = cache.lastAttempt ? +new Date(cache.lastAttempt) : 0;
  // Retry failed attempts at most every 5 minutes; otherwise follow the admin interval.
  const wait = cache.error ? Math.min(refreshMs(cfg), 5 * 60_000) : refreshMs(cfg);
  if (Date.now() - last > wait) cache = await refresh(admin, cfg, cache);
  return { enabled: true, stories: cache.stories.slice(0, storyCount(cfg)), fetchedAt: cache.fetchedAt, error: cache.error ? "Live feed temporarily unavailable" : null };
});

async function assertAdmin(context: any) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Admins only");
}

export const getNewsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context);
    const admin = await getAdminClient();
    const cache = await readPriv<Cache>(admin, "news_cache", EMPTY);
    return { config: await readCfg(admin), hasKey: !!(await apiKey(admin)), fetchedAt: cache.fetchedAt, lastAttempt: cache.lastAttempt, error: cache.error, cached: cache.stories.length };
  });

const cfgSchema = z.object({
  enabled: z.boolean(), countMode: z.enum(["default", "custom"]), count: z.number().min(1).max(30),
  refreshMode: z.enum(["default", "custom"]), refreshValue: z.number().min(1).max(1000),
  refreshUnit: z.enum(["minutes", "hours", "days", "weeks"]), categories: z.array(z.string()).max(20),
});

export const saveNewsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ config: cfgSchema, apiKey: z.string().max(200).optional() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const admin = await getAdminClient();
    const { error } = await admin.from("site_settings").upsert({ key: "top_stories", value: data.config, updated_at: new Date().toISOString() }, { onConflict: "key" });
    if (error) throw new Error(error.message);
    if (data.apiKey && data.apiKey.trim()) {
      await writePriv(admin, "marketaux_api_key", { key: data.apiKey.trim() });
      await writePriv(admin, "news_cache", { ...(await readPriv<Cache>(admin, "news_cache", EMPTY)), lastAttempt: null });
    }
    return { ok: true };
  });

/** Admin: clear cache, force refresh and report status. */
export const refreshNewsAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ clear: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context);
    const admin = await getAdminClient();
    const base = data.clear ? EMPTY : await readPriv<Cache>(admin, "news_cache", EMPTY);
    const next = await refresh(admin, await readCfg(admin), base);
    return { ok: !next.error, error: next.error, count: next.stories.length, fetchedAt: next.fetchedAt };
  });
