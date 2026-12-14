import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type AutoRule = { outcome: "profit" | "loss" | "random"; minPct: number; maxPct: number; winRate: number };
export const DEFAULT_AUTO_RULE: AutoRule = { outcome: "random", minPct: 5, maxPct: 20, winRate: 60 };

const ruleSchema = z.object({
  outcome: z.enum(["profit", "loss", "random"]),
  minPct: z.number().min(0).max(1000),
  maxPct: z.number().min(0).max(1000),
  winRate: z.number().min(0).max(100),
});

type Ctx = { supabase: any; userId: string };

async function assertAdmin(context: Ctx) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Admins only");
}

async function readSetting<T>(admin: any, key: string, fallback: T): Promise<T> {
  const { data } = await admin.from("site_settings").select("value").eq("key", key).maybeSingle();
  return (data?.value ?? fallback) as T;
}

async function writeSetting(admin: any, key: string, value: unknown) {
  const { error } = await admin.from("site_settings").upsert({ key, value, updated_at: new Date().toISOString() }, { onConflict: "key" });
  if (error) throw new Error(error.message);
}

/** Admin: current admin list + limit + auto-trade rules. */
export const getAdminControl = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
    const cfg = await readSetting(supabaseAdmin, "admin_limit", { max: 3 });
    const auto = await readSetting(supabaseAdmin, "auto_trade_rules", { default: DEFAULT_AUTO_RULE, users: {} as Record<string, AutoRule> });
    return { adminIds: (roles ?? []).map((r) => r.user_id), maxAdmins: Number(cfg.max ?? 3), auto };
  });

export const setAdminLimit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { max: number }) => z.object({ max: z.number().int().min(1).max(100) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "admin_limit", { max: data.max });
    return { ok: true };
  });

export const setUserAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { userId: string; admin: boolean }) => z.object({ userId: z.string().uuid(), admin: z.boolean() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    if (data.userId === context.userId && !data.admin) throw new Error("You can't remove your own admin rights");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    if (data.admin) {
      const { data: roles } = await supabaseAdmin.from("user_roles").select("user_id").eq("role", "admin");
      const cfg = await readSetting(supabaseAdmin, "admin_limit", { max: 3 });
      const ids = (roles ?? []).map((r) => r.user_id);
      if (!ids.includes(data.userId) && ids.length >= Number(cfg.max ?? 3)) {
        throw new Error(`Admin limit reached (${cfg.max}). Raise the limit first.`);
      }
      const { error } = await supabaseAdmin.from("user_roles").upsert({ user_id: data.userId, role: "admin" }, { onConflict: "user_id,role" });
      if (error) throw new Error(error.message);
    } else {
      const { error } = await supabaseAdmin.from("user_roles").delete().eq("user_id", data.userId).eq("role", "admin");
      if (error) throw new Error(error.message);
    }
    return { ok: true };
  });

export const saveAutoTradeRules = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { default: AutoRule; users: Record<string, AutoRule> }) =>
    z.object({ default: ruleSchema, users: z.record(z.string(), ruleSchema) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "auto_trade_rules", data);
    return { ok: true };
  });

/** Signed-in user: the auto-trade rule that applies to their account. */
export const getMyAutoTradeRule = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const auto = await readSetting(supabaseAdmin, "auto_trade_rules", { default: DEFAULT_AUTO_RULE, users: {} as Record<string, AutoRule> });
    return (auto.users?.[context.userId] ?? auto.default ?? DEFAULT_AUTO_RULE) as AutoRule;
  });

export type MenuBadges = { tags: string[]; items: Record<string, string>; glitter?: boolean; hideHeaders?: boolean };

/** Signed-in: menu tag overrides (item title -> tag, "" = no tag). */
export const getMenuBadges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await readSetting<MenuBadges | null>(supabaseAdmin, "menu_badges", null);
  });

export const saveMenuBadges = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: MenuBadges) => z.object({
    tags: z.array(z.string().trim().min(1).max(20)).max(50),
    items: z.record(z.string(), z.string().max(20)),
    glitter: z.boolean().optional(),
    hideHeaders: z.boolean().optional(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "menu_badges", data);
    return { ok: true };
  });

const addrSchema = z.object({
  id: z.string().min(1).max(100), coin: z.string().min(1).max(20), network: z.string().max(40),
  label: z.string().max(80).optional().nullable(), address: z.string().trim().min(1).max(400), active: z.boolean(),
});
type PoolAddr = { id: string; coin: string; network: string; label?: string | null; address: string; active: boolean };
type PoolMethod = { id: string; name: string; coin: string; network: string; instructions?: string; minDeposit: number; active: boolean };
export type AddressPool = { depositAddresses: PoolAddr[]; paymentMethods: PoolMethod[] };

/** Signed-in: the admin-managed deposit address pool + deposit methods (shared across all devices). */
export const getAddressPool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await readSetting<AddressPool | null>(supabaseAdmin, "address_pool", null);
  });

export const saveAddressPool = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: AddressPool) => z.object({
    depositAddresses: z.array(addrSchema).max(500),
    paymentMethods: z.array(z.object({ id: z.string(), name: z.string(), coin: z.string(), network: z.string(), instructions: z.string().optional(), minDeposit: z.number(), active: z.boolean() })).max(200),
  }).parse(d) as AddressPool)
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "address_pool", data);
    return { ok: true };
  });

export type WelcomeBonus = { enabled: boolean; usd: number; coin: string; enabledAt?: string };
const DEFAULT_WELCOME: WelcomeBonus = { enabled: false, usd: 0, coin: "USDT" };

export const getWelcomeBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    return await readSetting<WelcomeBonus>(supabaseAdmin, "welcome_bonus", DEFAULT_WELCOME);
  });

export const saveWelcomeBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: WelcomeBonus) => z.object({
    enabled: z.boolean(), usd: z.number().min(0).max(1e9), coin: z.string().trim().min(1).max(20),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const prev = await readSetting<WelcomeBonus>(supabaseAdmin, "welcome_bonus", DEFAULT_WELCOME);
    // Only accounts created after the bonus is switched on count as "new users".
    const enabledAt = data.enabled ? (prev.enabled && prev.enabledAt ? prev.enabledAt : new Date().toISOString()) : undefined;
    await writeSetting(supabaseAdmin, "welcome_bonus", { ...data, enabledAt });
    return { ok: true };
  });

export const DEFAULT_SERVICE_LIMIT = 4;

/** Signed-in: the shared limit on active services per member (0 = no limit). */
export const getServiceLimit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cfg = await readSetting<{ limit: number }>(supabaseAdmin, "service_limit", { limit: DEFAULT_SERVICE_LIMIT });
    const n = Number(cfg.limit);
    return Number.isFinite(n) && n >= 0 ? Math.floor(n) : DEFAULT_SERVICE_LIMIT;
  });

export const saveServiceLimit = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { limit: number }) => z.object({ limit: z.number().int().min(0).max(1000) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "service_limit", { limit: data.limit });
    return { ok: true };
  });

/** Signed-in user: receive the welcome bonus once, if enabled and the account is new. */
export const claimWelcomeBonus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const cfg = await readSetting<WelcomeBonus>(supabaseAdmin, "welcome_bonus", DEFAULT_WELCOME);
    if (!cfg.enabled || !(cfg.usd > 0) || !cfg.enabledAt) return null;
    const { data: profile } = await supabaseAdmin.from("profiles").select("created_at").eq("id", context.userId).maybeSingle();
    if (!profile?.created_at || new Date(profile.created_at) < new Date(cfg.enabledAt)) return null;
    const claimed = await readSetting<Record<string, string>>(supabaseAdmin, "welcome_bonus_claimed", {});
    if (claimed[context.userId]) return null;
    await writeSetting(supabaseAdmin, "welcome_bonus_claimed", { ...claimed, [context.userId]: new Date().toISOString() });
    return { coin: cfg.coin, usd: cfg.usd };
  });

export type AdminNotificationEvents = {
  deposit: boolean;
  withdrawal: boolean;
  kyc: boolean;
  support: boolean;
  loan: boolean;
  auth: boolean;
  investments: boolean;
  trading: boolean;
  transfers: boolean;
  wallet: boolean;
  engagement: boolean;
};

export type AdminNotificationConfig = {
  email: string;
  events: AdminNotificationEvents;
};

export const DEFAULT_ADMIN_NOTIFICATIONS: AdminNotificationConfig = {
  email: "",
  events: {
    deposit: true,
    withdrawal: true,
    kyc: true,
    support: true,
    loan: true,
    auth: true,
    investments: true,
    trading: true,
    transfers: true,
    wallet: true,
    engagement: true,
  },
};

export const getAdminNotificationSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const raw = await readSetting<Partial<AdminNotificationConfig>>(supabaseAdmin, "admin_notifications", DEFAULT_ADMIN_NOTIFICATIONS);
    return {
      email: raw?.email ?? "",
      events: {
        ...DEFAULT_ADMIN_NOTIFICATIONS.events,
        ...(raw?.events ?? {}),
      },
    };
  });

export const saveAdminNotificationSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: AdminNotificationConfig) => z.object({
    email: z.string().trim().max(255).refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid email address"),
    events: z.object({
      deposit: z.boolean().default(true),
      withdrawal: z.boolean().default(true),
      kyc: z.boolean().default(true),
      support: z.boolean().default(true),
      loan: z.boolean().default(true),
      auth: z.boolean().default(true),
      investments: z.boolean().default(true),
      trading: z.boolean().default(true),
      transfers: z.boolean().default(true),
      wallet: z.boolean().default(true),
      engagement: z.boolean().default(true),
    }),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "admin_notifications", data);
    return { ok: true };
  });

export type ContactInfoConfig = { email: string; phone: string };

export const getContactInfo = createServerFn({ method: "GET" })
  .handler(async () => {
    try {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      return await readSetting<ContactInfoConfig | null>(supabaseAdmin, "contact_info", null);
    } catch {
      return null;
    }
  });

export const saveContactInfo = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ContactInfoConfig) => z.object({
    email: z.string().trim().max(255).refine((v) => !v || z.string().email().safeParse(v).success, "Enter a valid email address"),
    phone: z.string().trim().max(60),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await writeSetting(supabaseAdmin, "contact_info", data);
    return { ok: true };
  });

