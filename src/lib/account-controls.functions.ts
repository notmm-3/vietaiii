import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { ACCOUNT_NOTICES } from "./account-notices";

export const getAccountNotices = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!admin) throw new Error("Admin access required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("account_notice_templates").select("*");
  if (error) throw new Error("Could not load account notices");
  return ACCOUNT_NOTICES.map(([kind, title, message]) => data?.find(r => r.kind === kind) ?? { kind, title, message, enabled: true });
});

export const saveAccountNotice = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ kind: z.string(), title: z.string().trim().min(1).max(120), message: z.string().trim().min(1).max(2000), enabled: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin || !ACCOUNT_NOTICES.some(([k]) => k === data.kind)) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("account_notice_templates").upsert({ ...data, updated_at: new Date().toISOString() });
    if (error) throw new Error("Could not save this notice");
    return { ok: true };
  });

export const setAccountAvailability = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), withdrawalsEnabled: z.boolean(), cashoutEnabled: z.boolean(), withdrawalReason: z.string().max(1000), cashoutReason: z.string().max(1000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: agent } = await context.supabase.rpc("agent_can", { _agent: context.userId, _user: data.userId, _permission: "restrictions" });
    if (!admin && !agent) throw new Error("You do not have access to this member");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("account_restrictions").upsert({ user_id: data.userId, withdrawals_enabled: data.withdrawalsEnabled, cashout_enabled: data.cashoutEnabled, withdrawal_reason: data.withdrawalReason, cashout_reason: data.cashoutReason, updated_at: new Date().toISOString() });
    if (error) throw new Error("Could not update availability");
    if (agent && !admin) await supabaseAdmin.from("agent_activity").insert({ agent_id: context.userId, user_id: data.userId, action: "availability_updated", detail: data });
    return { ok: true };
  });

export const getAccountAvailability = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: agent } = await context.supabase.rpc("agent_can", { _agent: context.userId, _user: data.userId, _permission: "restrictions" });
    if (!admin && !agent && data.userId !== context.userId) throw new Error("You do not have access to this member");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: restriction, error } = await supabaseAdmin.from("account_restrictions").select("*").eq("user_id", data.userId).maybeSingle();
    if (error) throw new Error("Could not load account availability");
    return { withdrawalsEnabled: restriction?.withdrawals_enabled ?? true, cashoutEnabled: restriction?.cashout_enabled ?? true, withdrawalReason: restriction?.withdrawal_reason ?? "", cashoutReason: restriction?.cashout_reason ?? "" };
  });