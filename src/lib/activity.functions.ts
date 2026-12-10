import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

export type ActivityRow = { id: string; userId: string; kind: string; detail: string; device: string; createdAt: string };

const map = (r: any): ActivityRow => ({ id: r.id, userId: r.user_id, kind: r.kind, detail: r.detail, device: r.device, createdAt: r.created_at });

export const logActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ kind: z.string().min(1).max(60), detail: z.string().max(300).default(""), device: z.string().max(160).default("") }).parse(d))
  .handler(async ({ data, context }) => {
    const { error } = await (context.supabase as any).from("account_activity").insert({ user_id: context.userId, ...data });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/** Own activity for members; admins may pass `all` to see every account. RLS enforces access. */
export const listActivity = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ all: z.boolean().default(false) }).parse(d ?? {}))
  .handler(async ({ data, context }) => {
    let q = (context.supabase as any).from("account_activity").select("*").order("created_at", { ascending: false }).limit(300);
    if (!data.all) q = q.eq("user_id", context.userId);
    const { data: rows, error } = await q;
    if (error) throw new Error(error.message);
    return (rows ?? []).map(map);
  });
