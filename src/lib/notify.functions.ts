import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const SITE = "https://vietai.dev";

const rowSchema = z.object({ label: z.string().max(60), value: z.string().max(200) });
const input = z.object({
  kind: z.string().min(1).max(40),
  title: z.string().min(1).max(120),
  message: z.string().max(2000).default(""),
  rows: z.array(rowSchema).max(12).default([]),
  path: z.string().max(80).optional(),
  /** Another recipient: admins may target anyone; members only for "transfer_received". */
  toEmail: z.string().email().max(255).optional(),
  toName: z.string().max(120).optional(),
  idKey: z.string().max(120).optional(),
});

async function deliver(to: string, data: Record<string, unknown>, idKey?: string) {
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
  try {
    const r = await sendTemplateEmail("account-notification", to, { templateData: data, idempotencyKey: idKey });
    return { sent: r.sent };
  } catch (e) {
    console.error("[notify] email failed", e);
    return { sent: false };
  }
}

/** Sends one account email (deposit, withdrawal, loan, vault, transfer, support…). */
export const sendAccountEmail = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => input.parse(d))
  .handler(async ({ data, context }) => {
    const selfEmail = (context.claims as { email?: string }).email ?? "";
    let to = selfEmail;
    let name = data.toName;
    let payload = { title: data.title, message: data.message, rows: data.rows };

    if (data.toEmail && data.toEmail.toLowerCase() !== selfEmail.toLowerCase()) {
      const { data: isAdmin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
      if (isAdmin) {
        to = data.toEmail;
      } else if (data.kind === "transfer_received") {
        const amount = data.rows.find((r) => r.label === "Amount")?.value ?? "";
        to = data.toEmail;
        name = undefined;
        payload = {
          title: "You received funds",
          message: `${selfEmail} sent you ${amount} through an internal VietAi transfer. It is already in your trading balance.`,
          rows: [{ label: "Amount", value: amount }, { label: "From", value: selfEmail }],
        };
      } else {
        return { sent: false };
      }
    }
    if (!to) return { sent: false };
    const { resolveAccountNotice } = await import("./account-notices.server");
    const notice = await resolveAccountNotice(data.kind, payload);
    if (!notice.enabled) return { sent: false };
    const result = await deliver(to, {
      ...payload, name,
      title: notice.title, message: notice.message,
      ctaLabel: "Open VietAi", ctaUrl: `${SITE}${data.path ?? "/dashboard"}`,
    }, data.idKey ? `${data.kind}-${data.idKey}` : undefined);
    if (result.sent) {
      const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
      const { data: recipient } = await supabaseAdmin.from("profiles").select("id").eq("email", to).maybeSingle();
      await supabaseAdmin.from("sent_emails").insert({ user_id: recipient?.id ?? null, to_email: to, subject: notice.title, body: notice.message, kind: data.kind });
    }
    return result;
  });

// Basic per-isolate throttle for the public chat receipt.
const recent = new Map<string, number>();

/** Public: confirms a support/live-chat message was received (fixed wording). */
export const sendSupportReceipt = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => z.object({
    email: z.string().email().max(255),
    name: z.string().max(120).default(""),
    subject: z.string().max(120).default(""),
    chatId: z.string().max(80).optional(),
  }).parse(d))
  .handler(async ({ data }) => {
    const key = data.email.toLowerCase();
    const last = recent.get(key) ?? 0;
    if (Date.now() - last < 5 * 60_000) return { sent: false };
    recent.set(key, Date.now());
    return deliver(data.email, {
      name: data.name || undefined,
      title: "We received your message",
      message: "Thanks for contacting VietAi support. Our agents are busy right now, but your message is in the queue and you'll get a reply in the chat and by email as soon as an agent responds.",
      rows: data.subject ? [{ label: "Subject", value: data.subject }] : [],
      ctaLabel: "Visit VietAi", ctaUrl: `${SITE}/support`,
    }, data.chatId ? `support-receipt-${data.chatId}` : undefined);
  });

const adminEventKindSchema = z.enum([
  "deposit",
  "withdrawal",
  "kyc",
  "support",
  "loan",
  "auth",
  "investments",
  "trading",
  "transfers",
  "wallet",
  "engagement",
]);

const adminEventInput = z.object({
  event: adminEventKindSchema,
  title: z.string().min(1).max(160),
  message: z.string().max(2000).default(""),
  rows: z.array(rowSchema).max(12).default([]),
  path: z.string().max(80).optional(),
  idKey: z.string().max(120).optional(),
  fallbackEmail: z.string().email().max(255).optional(),
});

export async function dispatchAdminAlertServer(params: {
  category: z.infer<typeof adminEventKindSchema>;
  title: string;
  summary: string;
  details?: { label: string; value: string }[];
  path?: string;
  idKey?: string;
  fallbackEmail?: string;
}) {
  try {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "admin_notifications").maybeSingle();
    const cfg = row?.value as { email?: string; events?: Record<string, boolean> } | null | undefined;
    const recipient = (cfg?.email ?? params.fallbackEmail ?? "").trim();
    const enabled = cfg?.events ? cfg.events[params.category] !== false : Boolean(params.fallbackEmail || recipient);
    if (!recipient || !enabled) return { sent: false };
    const result = await deliver(recipient, {
      title: params.title,
      message: params.summary,
      rows: params.details ?? [],
      ctaLabel: "Open Admin Panel",
      ctaUrl: `${SITE}${params.path ?? "/admin"}`,
    }, params.idKey ? `admin-${params.category}-${params.idKey}` : undefined);
    if (result.sent) {
      const { data: adminProfile } = await supabaseAdmin.from("profiles").select("id").eq("email", recipient).maybeSingle();
      await supabaseAdmin.from("sent_emails").insert({
        user_id: adminProfile?.id ?? null,
        to_email: recipient,
        subject: params.title.slice(0, 120),
        body: params.summary.slice(0, 4000),
        kind: `admin_${params.category}`,
      });
    }
    return result;
  } catch {
    return { sent: false };
  }
}

/** Public-safe contact / editorial inquiry notification helper. */
export const notifyAdminServer = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      category: adminEventKindSchema,
      title: z.string().min(1).max(160),
      summary: z.string().max(2000).default(""),
      details: z.array(rowSchema).max(12).default([]),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    return await dispatchAdminAlertServer({
      category: data.category,
      title: data.title,
      summary: data.summary,
      details: data.details,
    });
  });

/** Sends an alert email to the admin-configured notification recipient when an event is enabled. */
export const notifyAdminEvent = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => adminEventInput.parse(d))
  .handler(async ({ data }) => {
    return await dispatchAdminAlertServer({
      category: data.event,
      title: data.title,
      summary: data.message,
      details: data.rows,
      path: data.path,
      idKey: data.idKey,
      fallbackEmail: data.fallbackEmail,
    });
  });


