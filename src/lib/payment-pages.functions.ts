import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { AddressPool } from "./admin-control.functions";

type Context = { userId: string; supabase: any };
async function authorizePayment(context: Context, userId?: string | null) {
  const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (admin) return { admin: true };
  if (!userId) throw new Error("Agents may only create payment pages for assigned members");
  const { data: allowed } = await context.supabase.rpc("agent_can", { _agent: context.userId, _user: userId, _permission: "payments" });
  if (!allowed) throw new Error("Payment pages are not enabled for this member");
  return { admin: false };
}
const docsSchema = z.array(z.object({ path: z.string(), name: z.string() })).max(8);

export const paymentPageAdminList = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async ({ context }) => {
  const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
  if (!admin) throw new Error("Admin access required");
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [pages, submissions] = await Promise.all([supabaseAdmin.from("payment_pages").select("*").order("created_at", { ascending: false }), supabaseAdmin.from("payment_page_submissions").select("*").order("created_at", { ascending: false }).limit(500)]);
  if (pages.error || submissions.error) throw new Error("Could not load payment pages");
  return { pages: pages.data ?? [], submissions: submissions.data ?? [] };
});

export const createPaymentPage = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid(), userId: z.string().uuid().nullable(), title: z.string().trim().min(1).max(120), description: z.string().max(2000), amount: z.number().positive().max(1e9), methodId: z.string().min(1) }).parse(input))
  .handler(async ({ data, context }) => {
    const role = await authorizePayment(context, data.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: poolRow } = await supabaseAdmin.from("site_settings").select("value").eq("key", "address_pool").maybeSingle();
    const pool = poolRow?.value as AddressPool | null;
    const method = pool?.paymentMethods.find(m => m.id === data.methodId && m.active);
    const addresses = pool?.depositAddresses.filter(a => a.active && a.coin === method?.coin && a.network === method.network) ?? [];
    if (!method || !addresses.length) throw new Error("Choose a payment method with an active address");
    if (data.amount < method.minDeposit) throw new Error(`The minimum for this method is $${method.minDeposit}`);
    const selected = addresses[Math.floor(Math.random() * addresses.length)];
    if (!selected) throw new Error("No payment address available");
    const { error } = await supabaseAdmin.from("payment_pages").upsert({ token: data.token, created_by: context.userId, user_id: data.userId, title: data.title, description: data.description, amount: data.amount, method_id: method.id, address_id: selected.id }, { onConflict: "token", ignoreDuplicates: true });
    if (error) throw new Error("Could not create this payment page");
    if (!role.admin) await supabaseAdmin.from("agent_activity").upsert({ id: data.token, agent_id: context.userId, user_id: data.userId, action: "payment_page_created", detail: { title: data.title, amount: data.amount, method: method.name } }, { onConflict: "id", ignoreDuplicates: true });
    return { token: data.token };
  });

export const uploadPaymentDocument = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid(), name: z.string().min(1).max(120), mime: z.enum(["application/pdf", "image/jpeg", "image/png", "image/webp"]), base64: z.string().max(14_000_000) }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: page } = await supabaseAdmin.from("payment_pages").select("*").eq("token", data.token).single();
    if (!page) throw new Error("Payment page not found");
    const role = await authorizePayment(context, page.user_id);
    if (!role.admin && page.created_by !== context.userId) throw new Error("This payment page does not belong to you");
    const docs = docsSchema.parse(page.documents);
    if (docs.length >= 8) throw new Error("A payment page can contain up to 8 documents");
    const raw = atob(data.base64);
    if (raw.length === 0 || raw.length > 10 * 1024 * 1024) throw new Error("Choose a document under 10 MB");
    const bytes = Uint8Array.from(raw, c => c.charCodeAt(0));
    const valid = data.mime === "application/pdf" ? raw.startsWith("%PDF-") : data.mime === "image/png" ? bytes[0] === 137 && raw.slice(1, 4) === "PNG" : data.mime === "image/jpeg" ? bytes[0] === 255 && bytes[1] === 216 : raw.startsWith("RIFF") && raw.slice(8, 12) === "WEBP";
    if (!valid) throw new Error("The document contents do not match its file type");
    const path = `${context.userId}/${data.token}/${crypto.randomUUID()}`;
    const { error } = await supabaseAdmin.storage.from("payment-documents").upload(path, bytes, { contentType: data.mime });
    if (error) throw new Error("Could not upload this document");
    const { error: updateError } = await supabaseAdmin.from("payment_pages").update({ documents: [...docs, { path, name: data.name }] }).eq("token", data.token);
    if (updateError) { await supabaseAdmin.storage.from("payment-documents").remove([path]); throw new Error("Could not attach this document"); }
    if (!role.admin) await supabaseAdmin.from("agent_activity").insert({ agent_id: context.userId, user_id: page.user_id, action: "payment_document_attached", detail: { token: data.token, name: data.name } });
    return { ok: true };
  });

/** Bearer-link read: return only public invoice content, never member identity or balances. */
export const getPublicPaymentPage = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: page } = await supabaseAdmin.from("payment_pages").select("title,description,amount,method_id,address_id,documents").eq("token", data.token).eq("enabled", true).maybeSingle();
    if (!page) return null;
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "address_pool").maybeSingle();
    const pool = row?.value as AddressPool | null;
    const method = pool?.paymentMethods.find(m => m.id === page.method_id && m.active);
    const address = pool?.depositAddresses.find(a => a.id === page.address_id && a.active && a.coin === method?.coin && a.network === method.network);
    const documents = await Promise.all(docsSchema.parse(page.documents).map(async doc => { const signed = await supabaseAdmin.storage.from("payment-documents").createSignedUrl(doc.path, 600); return { name: doc.name, url: signed.data?.signedUrl ?? "" }; }));
    return { title: page.title, description: page.description, amount: Number(page.amount), method: method?.name ?? "", coin: method?.coin ?? "", network: method?.network ?? "", address: address?.address ?? "", documents };
  });

export const submitPublicPaymentReference = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid(), receiptKey: z.string().uuid(), name: z.string().trim().min(2).max(120), email: z.string().trim().email().max(255), reference: z.string().trim().min(5).max(200) }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: page } = await supabaseAdmin.from("payment_pages").select("enabled,method_id,address_id").eq("token", data.token).eq("enabled", true).maybeSingle();
    if (!page) throw new Error("This payment page is unavailable");
    const { data: row } = await supabaseAdmin.from("site_settings").select("value").eq("key", "address_pool").maybeSingle();
    const pool = row?.value as AddressPool | null;
    if (!pool?.paymentMethods.some(m => m.id === page.method_id && m.active) || !pool.depositAddresses.some(a => a.id === page.address_id && a.active)) throw new Error("This payment method is unavailable");
    const email = data.email.toLowerCase();
    const { count } = await supabaseAdmin.from("payment_page_submissions").select("id", { count: "exact", head: true }).eq("payer_email", email).gt("created_at", new Date(Date.now() - 3600000).toISOString());
    if ((count ?? 0) >= 5) throw new Error("Too many payment references. Please try again later.");
    const { error } = await supabaseAdmin.from("payment_page_submissions").upsert({ page_token: data.token, receipt_key: data.receiptKey, payer_name: data.name, payer_email: email, reference: data.reference }, { onConflict: "receipt_key", ignoreDuplicates: true });
    if (error && error.code !== "23505") throw new Error("Could not submit this reference");
    return { ok: true };
  });

export const adminUpdatePaymentPage = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid(), enabled: z.boolean() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_pages").update({ enabled: data.enabled }).eq("token", data.token);
    if (error) throw new Error("Could not update this page");
    return { ok: true };
  });
export const adminReviewPaymentReference = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid(), status: z.enum(["confirmed", "declined"]) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("payment_page_submissions").update({ status: data.status }).eq("id", data.id).eq("status", "pending");
    if (error) throw new Error("Could not review this reference");
    return { ok: true };
  });