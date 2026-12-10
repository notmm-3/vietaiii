import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { ClaimFundEntry } from "./claim-funds.functions";

export const getSignupInvitation = createServerFn({ method: "GET" })
  .inputValidator((input: unknown) => z.object({ token: z.string().uuid() }).parse(input))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: link } = await supabaseAdmin.from("account_signup_links").select("*").eq("token", data.token).eq("enabled", true).gt("expires_at", new Date().toISOString()).maybeSingle();
    if (!link) return null;
    if (link.kind === "agent" && link.agent_id) {
      const { data: agent } = await supabaseAdmin.from("agent_accounts").select("enabled,permissions").eq("user_id", link.agent_id).maybeSingle();
      const permissions = agent?.permissions as Record<string, unknown> | undefined;
      if (!agent?.enabled || permissions?.invites !== true) return null;
      return { kind: "agent" as const, email: "" };
    }
    const { data: setting } = await supabaseAdmin.from("site_settings").select("value").eq("key", "claim_funds").maybeSingle();
    const entry = (setting?.value as Record<string, ClaimFundEntry> | null)?.[link.email ?? ""];
    if (!entry?.setupEnabled || entry.claimed) return null;
    return { kind: "claim" as const, email: link.email ?? "" };
  });

export const createClaimSignupLink = createServerFn({ method: "POST" }).middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ email: z.string().email() }).parse(input))
  .handler(async ({ data, context }) => {
    const { data: admin } = await context.supabase.rpc("has_role", { _user_id: context.userId, _role: "admin" });
    if (!admin) throw new Error("Admin access required");
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const email = data.email.toLowerCase().trim();
    const { data: setting } = await supabaseAdmin.from("site_settings").select("value").eq("key", "claim_funds").maybeSingle();
    const entry = (setting?.value as Record<string, ClaimFundEntry> | null)?.[email];
    if (!entry?.setupEnabled || entry.claimed) throw new Error("Enable password setup for this unclaimed entry first");
    const { data: link, error } = await supabaseAdmin.from("account_signup_links").insert({ kind: "claim", email }).select("token").single();
    if (error) throw new Error("Could not generate an account setup link");
    return link;
  });