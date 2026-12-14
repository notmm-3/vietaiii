import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { emailPresentationKind } from "./email-presentation";

const msgSchema = z.object({
  chatId: z.string().min(6).max(80),
  name: z.string().max(120).default(""),
  email: z.string().email().max(255),
  subject: z.string().max(120).default(""),
  body: z.string().min(1).max(2000),
  aiReply: z.string().max(4000).optional(),
});

const rowSchema = z.object({
  id: z.string(), userId: z.string().nullable(), chatId: z.string(), name: z.string(), email: z.string(),
  subject: z.string(), body: z.string(), channel: z.string(), aiReply: z.string().nullable(),
  reply: z.string().nullable(), status: z.string(), createdAt: z.string(),
});
export type ChatRow = z.infer<typeof rowSchema>;

function mapRow(r: Record<string, unknown>): ChatRow {
  return {
    id: String(r.id), userId: (r.user_id as string) ?? null, chatId: String(r.chat_id),
    name: String(r.name ?? ""), email: String(r.email ?? ""), subject: String(r.subject ?? ""),
    body: String(r.body ?? ""), channel: String(r.channel ?? "chat"),
    aiReply: (r.ai_reply as string) ?? null, reply: (r.reply as string) ?? null,
    status: String(r.status ?? "open"), createdAt: String(r.created_at),
  };
}

async function requireAdmin(context: { supabase: any; userId: string }) {
  const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!isAdmin) throw new Error("Admin access required");
}

/** Member send: attaches the verified account id so the conversation follows them across devices. */
export const chatSendMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => msgSchema.parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("support_messages").insert({
      user_id: context.userId, chat_id: data.chatId, name: data.name, email: data.email,
      subject: data.subject, body: data.body, channel: "chat", ai_reply: data.aiReply ?? null, status: "open",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Guest send: no account, identified only by the unguessable chat id stored on the visitor's device. */
export const chatSendGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => msgSchema.parse(d))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return { ok: true };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("support_messages").insert({
      user_id: null, chat_id: data.chatId, name: data.name, email: data.email,
      subject: data.subject, body: data.body, channel: "chat", ai_reply: data.aiReply ?? null, status: "open",
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Member fetch: every message on their account, newest first. */
export const chatFetchMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("support_messages")
      .select("*").eq("user_id", context.userId).order("created_at", { ascending: true }).limit(500);
    if (error) throw new Error(error.message);
    return { messages: (data ?? []).map(mapRow) };
  });

/** Guest fetch: the chat id acts as the secret that unlocks one conversation. */
export const chatFetchGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ chatId: z.string().min(6).max(80) }).parse(d))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return { messages: [] as ChatRow[] };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: rows, error } = await supabaseAdmin.from("support_messages")
      .select("*").eq("chat_id", data.chatId).is("user_id", null).order("created_at", { ascending: true }).limit(200);
    if (error) throw new Error(error.message);
    return { messages: (rows ?? []).map(mapRow) };
  });

/** Member or guest closes their own conversation; it stays visible to admins. */
export const chatCloseMember = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ chatId: z.string().min(6).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("support_messages").update({ status: "closed" })
      .eq("chat_id", data.chatId).eq("user_id", context.userId).neq("status", "closed");
    return { ok: true };
  });

export const chatCloseGuest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({ chatId: z.string().min(6).max(80) }).parse(d))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return { ok: true };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("support_messages").update({ status: "closed" })
      .eq("chat_id", data.chatId).is("user_id", null).neq("status", "closed");
    return { ok: true };
  });

/** Admin: the full support inbox across every visitor and device. */
export const chatAdminList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("support_messages")
      .select("*").order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    return { messages: (data ?? []).map(mapRow) };
  });

/** Admin reply: saved to the conversation, logged, and emailed to the visitor. */
export const chatAdminReply = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string(), reply: z.string().min(1).max(4000) }).parse(d))
  .handler(async ({ data, context }) => {
    const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    const { data: original } = await context.supabase.from("support_messages").select("user_id").eq("id", data.id).maybeSingle();
    const { data: agentAllowed } = original?.user_id ? await context.supabase.rpc("agent_can", { _agent: context.userId, _user: original.user_id, _permission: "chat" }) : { data: false };
    if (!isAdmin && !agentAllowed) throw new Error("This chat is not assigned to you");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: msg, error } = await supabaseAdmin.from("support_messages")
      .update({ reply: data.reply, status: "answered" }).eq("id", data.id).neq("status", "closed").select().single();
    if (error) throw new Error(error.message);
    const row = mapRow(msg);
    if (!isAdmin) await supabaseAdmin.from("agent_activity").insert({ agent_id: context.userId, user_id: row.userId, action: "chat_reply", detail: { messageId: row.id, reply: data.reply } });
    await supabaseAdmin.from("sent_emails").insert({
      user_id: row.userId, to_email: row.email, subject: `Support reply: ${row.subject}`.slice(0, 120),
      body: data.reply, kind: "support_reply",
    });
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    try {
      await sendTemplateEmail("account-notification", row.email, {
        templateData: {
          title: `Support reply: ${row.subject}`.slice(0, 120), name: row.name || undefined,
          message: data.reply, rows: [{ label: "Your message", value: row.body.slice(0, 200) }],
          ctaLabel: "Open VietAi", ctaUrl: "https://vietai.dev/support",
        },
        idempotencyKey: `support-reply-${row.id}`,
      });
    } catch (e) {
      console.error("[chat] reply email failed", e);
    }
    return { ok: true };
  });

/** Admin close: ends the conversation for the visitor but keeps it in the admin inbox. */
export const chatAdminClose = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ chatId: z.string().min(6).max(80) }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await supabaseAdmin.from("support_messages").update({ status: "closed" }).eq("chat_id", data.chatId).neq("status", "closed");
    return { ok: true };
  });

export const chatAdminDelete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("support_messages").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: every email the website has sent, visible from any admin device. */
export const emailLogList = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("sent_emails")
      .select("*").order("created_at", { ascending: false }).limit(500);
    if (error) throw new Error(error.message);
    return {
      emails: (data ?? []).map((r: Record<string, unknown>) => ({
        id: String(r.id), userId: (r.user_id as string) ?? null, to: String(r.to_email ?? ""),
        subject: String(r.subject ?? ""), body: String(r.body ?? ""), kind: String(r.kind ?? "notification"),
        showSubject: r.kind !== "account_update_no_subject",
        createdAt: String(r.created_at),
      })),
    };
  });

export const emailLogDelete = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string() }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("sent_emails").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Sends one expected account/support update, never a mailing-list campaign. */
export const adminNotifyUsers = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({
    recipients: z.array(z.object({ email: z.string().email().max(255), name: z.string().max(120).default(""), userId: z.string().nullable().default(null) })).length(1),
    subject: z.string().min(1).max(120), body: z.string().min(1).max(4000),
    showSubject: z.boolean().default(true),
    event: z.string().max(300).optional(), requestId: z.string().uuid(),
  }).parse(d))
  .handler(async ({ data, context }) => {
    await requireAdmin(context);
    const recipient = data.recipients[0];
    if (!recipient) throw new Error("Select a recipient");
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    try {
      const result = await sendTemplateEmail("account-notification", recipient.email, {
        templateData: { title: data.subject, showSubject: data.showSubject, name: recipient.name || undefined, message: data.body,
          ctaLabel: "Open VietAi", ctaUrl: "https://www.vietai.dev/dashboard" },
        idempotencyKey: `admin-account-${data.requestId}`,
      });
      if (!result.sent) return { ok: false, sent: 0, total: 1, error: "This recipient has unsubscribed or cannot receive app emails." };
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      await supabaseAdmin.from("sent_emails").insert({ user_id: recipient.userId, to_email: recipient.email,
        subject: data.subject, body: data.body, kind: emailPresentationKind(data.showSubject) });
      return { ok: true, sent: 1, total: 1, error: "" };
    } catch (error) {
      console.error("[admin-email] send failed", error);
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
      return { ok: false, sent: 0, total: 1, error: code === "domain_not_verified" ? "Sender verification is pending."
        : code === "emails_disabled" ? "App emails are disabled."
        : code === "rate_limited" ? "Email sending limit reached. Try again later." : "Email could not be sent. Please try again later." };
    }
  });

export const emailDeliveryEvents = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await requireAdmin(context);
    const apiKey = process.env['LOVABLE_API_KEY'];
    if (!apiKey) return { events: [], error: "Email sending is not configured." };
    try {
      const { listEmailLogs } = await import('@lovable.dev/email-js');
      const result = await listEmailLogs({ limit: 100 }, { apiKey });
      return { events: result.data, error: "" };
    } catch { return { events: [], error: "Email delivery activity is temporarily unavailable." }; }
  });
