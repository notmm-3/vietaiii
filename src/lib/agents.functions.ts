import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { AGENT_PERMISSIONS, type AgentPermission } from "./agent-permissions";

type Context = { userId: string; supabase: any };
async function requireAdmin(context: Context) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Admin access required");
}
async function requireAgent(context: Context, permission?: AgentPermission, userId?: string) {
  const { data, error } = await context.supabase.from("agent_accounts").select("enabled,permissions").eq("user_id", context.userId).maybeSingle();
  if (error || !data?.enabled || (permission && data.permissions?.[permission] !== true)) throw new Error("This agent action is not enabled");
  if (userId) {
    const { data: allowed } = await context.supabase.rpc("agent_can", { _agent: context.userId, _user: userId, _permission: permission ?? "balances" });
    if (!allowed) throw new Error("This member is not assigned to you");
  }
  return data as { enabled: boolean; permissions: Record<string, boolean> };
}

export const adminListAgents = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAdmin(context);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [accounts, assignments, activity, links] = await Promise.all([
    supabaseAdmin.from("agent_accounts").select("*"), supabaseAdmin.from("agent_assignments").select("*"),
    supabaseAdmin.from("agent_activity").select("*").order("created_at", { ascending: false }).limit(500),
    supabaseAdmin.from("account_signup_links").select("*").eq("kind", "agent").order("created_at", { ascending: false }),
  ]);
  if (accounts.error || assignments.error || activity.error || links.error) throw new Error("Could not load agents");
  return { accounts: accounts.data ?? [], assignments: assignments.data ?? [], activity: activity.data ?? [], links: links.data ?? [] };
});

export const adminSaveAgent = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), enabled: z.boolean(), permissions: z.record(z.boolean()) }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admin } = await supabaseAdmin.rpc("has_role", { _user_id: data.userId, _role: "admin" });
    if (admin) throw new Error("Admins already have an admin panel. Choose a member account.");
    const permissions = Object.fromEntries(AGENT_PERMISSIONS.map(p => [p.key, data.permissions[p.key] === true]));
    const { error } = await supabaseAdmin.from("agent_accounts").upsert({ user_id: data.userId, enabled: data.enabled, permissions });
    if (error) throw new Error("Could not save agent access");
    return { ok: true };
  });

export const adminAssignAgentMember = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), agentId: z.string().uuid().nullable() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: admin } = await supabaseAdmin.rpc("has_role", { _user_id: data.userId, _role: "admin" });
    if (admin || data.userId === data.agentId) throw new Error("Choose a member, not an admin or the agent's own account");
    const result = data.agentId ? await supabaseAdmin.from("agent_assignments").upsert({ user_id: data.userId, agent_id: data.agentId }) : await supabaseAdmin.from("agent_assignments").delete().eq("user_id", data.userId);
    if (result.error) throw new Error("Could not update this assignment");
    return { ok: true };
  });

export const createAgentSignupLink = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  await requireAgent(context, "invites");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("account_signup_links").insert({ kind: "agent", agent_id: context.userId }).select("token,expires_at").single();
  if (error) throw new Error("Could not generate your signup link");
  await supabaseAdmin.from("agent_activity").insert({ agent_id: context.userId, action: "signup_link_created", detail: { token: data.token } });
  return data;
});

export const agentDashboard = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const agent = await requireAgent(context);
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data: assignments, error } = await supabaseAdmin.from("agent_assignments").select("user_id").eq("agent_id", context.userId);
  if (error) throw new Error("Could not load assigned members");
  const ids = (assignments ?? []).map(a => a.user_id);
  const [profiles, wallets, transactions, messages, links] = await Promise.all([
    ids.length ? supabaseAdmin.from("profiles").select("id,full_name,email,is_verified,created_at").in("id", ids) : Promise.resolve({ data: [] }),
    ids.length && agent.permissions.balances ? supabaseAdmin.from("wallets").select("user_id,balance,total_profit,bonus").in("user_id", ids) : Promise.resolve({ data: [] }),
    ids.length && agent.permissions.history ? supabaseAdmin.from("transactions").select("*").in("user_id", ids).order("created_at", { ascending: false }).limit(500) : Promise.resolve({ data: [] }),
    ids.length && agent.permissions.chat ? supabaseAdmin.from("support_messages").select("*").in("user_id", ids).order("created_at", { ascending: false }).limit(500) : Promise.resolve({ data: [] }),
    supabaseAdmin.from("account_signup_links").select("token,enabled,expires_at").eq("agent_id", context.userId).eq("kind", "agent"),
  ]);
  return { permissions: agent.permissions, members: profiles.data ?? [], wallets: wallets.data ?? [], transactions: transactions.data ?? [], messages: messages.data ?? [], links: links.data ?? [] };
});

export const agentAdjustMember = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), amount: z.number().finite().min(-1e9).max(1e9).refine(n => n !== 0), note: z.string().trim().min(1).max(500), requestId: z.string().uuid(), profit: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("agent_credit", { _user: data.userId, _amount: data.amount, _note: data.note, _request: data.requestId, _profit: data.profit });
    if (error) throw new Error("Adjustment was not applied. Check your permissions and the member's balance.");
    return result;
  });

export const agentAssignService = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), kind: z.enum(["bot", "copy", "mining"]), refId: z.string().min(1).max(100), invested: z.number().min(0).max(1e9), requestId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAgent(context, "services", data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("service_connections").upsert({ id: data.requestId, user_id: data.userId, kind: data.kind, ref_id: data.refId, invested: data.invested, units: 1, progress: data.kind === "copy" ? data.invested : 0, active: true }, { onConflict: "id", ignoreDuplicates: true });
    if (error) throw new Error("Service could not be assigned. The member's service limit may be reached.");
    await supabaseAdmin.from("agent_activity").upsert({ id: data.requestId, agent_id: context.userId, user_id: data.userId, action: "service_assigned", detail: data }, { onConflict: "id", ignoreDuplicates: true });
    return { ok: true };
  });

export const agentSendMemberEmail = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ userId: z.string().uuid(), subject: z.string().trim().min(1).max(120), body: z.string().trim().min(1).max(2000), requestId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await requireAgent(context, "email", data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: profile } = await supabaseAdmin.from("profiles").select("email,full_name").eq("id", data.userId).single();
    if (!profile) throw new Error("Member not found");
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const result = await sendTemplateEmail("account-notification", profile.email, { templateData: { name: profile.full_name || undefined, title: data.subject, message: data.body, ctaLabel: "Open your account", ctaUrl: "https://vietai.dev/dashboard" }, idempotencyKey: `agent-email-${data.requestId}` });
    if (!result.sent) return { ok: false, error: "This recipient cannot receive account emails." };
    await supabaseAdmin.from("sent_emails").upsert({ id: data.requestId, user_id: data.userId, to_email: profile.email, subject: data.subject, body: data.body, kind: "agent_account_update" }, { onConflict: "id", ignoreDuplicates: true });
    await supabaseAdmin.from("agent_activity").upsert({ id: data.requestId, agent_id: context.userId, user_id: data.userId, action: "account_email_sent", detail: { subject: data.subject, body: data.body } }, { onConflict: "id", ignoreDuplicates: true });
    return { ok: true, error: "" };
  });