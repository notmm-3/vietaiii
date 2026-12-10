import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export const transferMemberFunds = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().trim().email(), amount: z.number().positive().max(1e9), requestId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: result, error } = await context.supabase.rpc("transfer_account_funds", { _email: data.email, _amount: data.amount, _request: data.requestId });
    if (error) throw new Error(error.message.includes("Insufficient") ? "Insufficient balance including the transfer fee" : "Transfer could not be completed. Check the recipient email and your available balance.");
    return z.object({ ok: z.boolean(), fee: z.number(), duplicate: z.boolean() }).parse(result);
  });
export const getTransferFees = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth]).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("site_settings").select("value").eq("key", "transfer_fees").maybeSingle();
  if (error) throw new Error("Transfer fees could not be loaded");
  return z.object({ pct: z.number().min(0), flat: z.number().min(0) }).parse(data?.value ?? { pct: 1.5, flat: 2 });
});
export const saveTransferFees = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ pct: z.number().min(0).max(100), flat: z.number().min(0).max(1e6) }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("site_settings").upsert({ key: "transfer_fees", value: data, updated_at: new Date().toISOString() });
    if (error) throw new Error("Could not save transfer fees");
    return { ok: true };
  });