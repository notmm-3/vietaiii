import { useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useStore } from "@/lib/store";
import { lastAccountReadAt, refreshAccountLive } from "@/lib/cloud";

/** Data-free private notifications refetch the authoritative account snapshot. */
export function AccountLiveSync() {
  const userId = useStore(s => s.currentUserId);
  const role = useStore(s => s.currentUser()?.role);
  useEffect(() => {
    if (!userId) return;
    let closed = false;
    let debounce: ReturnType<typeof setTimeout> | undefined;
    const channels: ReturnType<typeof supabase.channel>[] = [];
    const refresh = () => {
      if (closed) return;
      if (debounce) clearTimeout(debounce);
      debounce = setTimeout(() => { if (!closed) void refreshAccountLive(); }, 250);
    };
    void (async () => {
      const { data } = await supabase.auth.getSession();
      if (closed || !data.session) return;
      await supabase.realtime.setAuth(data.session.access_token);
      if (closed) return;
      const topics = [`account:${data.session.user.id}`];
      if (role === "admin" && data.session.user.id === userId) topics.push("account:admins");
      for (const topic of topics) {
        let subscribed = false;
        const channel = supabase.channel(topic, { config: { private: true } })
          .on("broadcast", { event: "changed" }, refresh)
          .subscribe(status => {
            if (status === "SUBSCRIBED") {
              if (subscribed || Date.now() - lastAccountReadAt() > 10000) refresh();
              subscribed = true;
            }
          });
        channels.push(channel);
      }
    })();
    return () => {
      closed = true;
      if (debounce) clearTimeout(debounce);
      for (const channel of channels) void supabase.removeChannel(channel);
    };
  }, [userId, role]);
  return null;
}