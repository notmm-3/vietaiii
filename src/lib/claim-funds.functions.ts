import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ClaimFund = {
  balance: number;
  profit: number;
  deposit: number;
  withdrawal: number;
  bonus: number;
};
export type ClaimFundEntry = ClaimFund & { email: string; claimed: boolean; createdAt: string; setupEnabled?: boolean; approved?: boolean };

type Ctx = { supabase: any; userId: string };

async function assertAdmin(context: Ctx) {
  const { data } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!data) throw new Error("Admins only");
}

async function readAll(admin: any): Promise<Record<string, ClaimFundEntry>> {
  const { data, error } = await admin.from("site_settings").select("value").eq("key", "claim_funds").maybeSingle();
  if (error) throw new Error(error.message);
  return (data?.value ?? {}) as Record<string, ClaimFundEntry>;
}

const fundSchema = z.object({
  email: z.string().email(),
  balance: z.number().min(0).max(1e12),
  profit: z.number().min(0).max(1e12),
  deposit: z.number().min(0).max(1e12),
  withdrawal: z.number().min(0).max(1e12),
  bonus: z.number().min(0).max(1e12),
  setupEnabled: z.boolean().optional(),
});

/** Admin: list all claim-fund setups. */
export const getClaimFunds = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const map = await readAll(supabaseAdmin);
    return Object.values(map).sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  });

/** Admin: create or replace a claim fund for an email. */
export const setClaimFund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: ClaimFund & { email: string; setupEnabled?: boolean }) => fundSchema.parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const key = data.email.trim().toLowerCase();
    const { error } = await context.supabase.rpc("admin_save_claim_fund", { _email: key, _entry: { ...data, email: key, setupEnabled: data.setupEnabled ?? false } });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Admin: delete a claim fund. */
export const deleteClaimFund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: { email: string }) => z.object({ email: z.string().email() }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { error } = await context.supabase.rpc("admin_save_claim_fund", { _email: data.email.trim().toLowerCase(), _entry: {}, _delete: true });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const approveClaimFund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().email() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { data: result, error } = await context.supabase.rpc("admin_approve_claim_fund", { _email: data.email.trim().toLowerCase() });
    if (error) throw new Error(error.message);
    return z.object({ credited: z.boolean(), claimed: z.boolean() }).parse(result);
  });

/** Signed-in user: atomically claims once and credits the cloud wallet on the first eligible sign-in. */
export const claimMyFund = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.rpc("claim_my_fund");
    if (error) throw new Error(error.message);
    if (!data) return null;
    return fundSchema.omit({ email: true, setupEnabled: true }).parse(data);
  });

/** Sends a fixed, member-specific diversification notice for one Claim Funds entry. */
export const sendClaimFundNotice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().email(), requestId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    await assertAdmin(context as Ctx);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.trim().toLowerCase();
    const map = await readAll(supabaseAdmin);
    const entry = map[email];
    if (!entry) throw new Error("This Claim Funds entry no longer exists");
    const { data: profile } = await supabaseAdmin.from("profiles").select("id, full_name").eq("email", email).maybeSingle();
    const subject = "Diversification information for your VietAi account";
    const message = "Before claiming, withdrawing or reinvesting profits, take time to review how your funds are allocated. Diversifying across different assets and avoiding concentration in one product may help manage risk, but it does not guarantee profits or prevent losses. Only make decisions that suit your financial circumstances and risk tolerance.";
    const { resolveAccountNotice } = await import("./account-notices.server");
    const notice = await resolveAccountNotice("claim_diversification", { title: subject, message });
    if (!notice.enabled) return { ok: false, error: "This account notice is disabled." };
    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      const result = await sendTemplateEmail("account-notification", email, {
        templateData: {
          name: profile?.full_name || undefined,
          title: notice.title,
          message: notice.message,
          rows: [{ label: "Account", value: email }, { label: "Claim status", value: entry.claimed ? "Claimed" : "Available to claim" }],
          ctaLabel: "Review your account",
          ctaUrl: "https://vietai.dev/dashboard",
        },
        idempotencyKey: `claim-diversification-${data.requestId}`,
      });
      if (!result.sent) return { ok: false, error: "This recipient has unsubscribed or cannot receive app emails." };
      await supabaseAdmin.from("sent_emails").insert({ user_id: profile?.id ?? null, to_email: email, subject: notice.title, body: notice.message, kind: "claim_diversification" });
      return { ok: true, error: "" };
    } catch (error) {
      console.error("[claim-funds] diversification email failed", error);
      const code = error && typeof error === "object" && "code" in error ? String(error.code) : "";
      return { ok: false, error: code === "emails_disabled" ? "App emails are disabled." : code === "domain_not_verified" ? "Sender verification is pending." : "Email could not be sent. Check delivery activity and try again." };
    }
  });
