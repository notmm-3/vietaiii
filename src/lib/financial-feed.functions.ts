import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

/** Public: fetch cached or fresh live financial market quotes & categorized news. */
export const getLiveFinancialFeed = createServerFn({ method: "GET" }).handler(
  async () => {
    const { collectLiveFinancialSnapshot } = await import(
      "./financial-feed.server"
    );
    return await collectLiveFinancialSnapshot(false);
  },
);

/** Admin: force a fresh pull of all live market quotes and news stories. */
export const collectFreshFinancialFeed = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data } = await context.supabase.rpc("has_role", {
      _user_id: context.userId,
      _role: "admin",
    });
    if (!data) throw new Error("Admins only");
    const { collectLiveFinancialSnapshot } = await import(
      "./financial-feed.server"
    );
    return await collectLiveFinancialSnapshot(true);
  });
