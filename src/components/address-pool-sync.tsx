import { useEffect, useRef } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useStore, realAddresses, type DepositAddress, type PaymentMethod } from "@/lib/store";
import { getAddressPool, saveAddressPool } from "@/lib/admin-control.functions";

/**
 * Keeps the deposit address pool identical on every device: users always load the
 * admin's saved pool; admin edits are saved online automatically.
 */
export function AddressPoolSync() {
  const userId = useStore((s) => s.currentUserId);
  const isAdmin = useStore((s) => s.currentUser()?.role === "admin");
  const fetchPool = useServerFn(getAddressPool);
  const savePool = useServerFn(saveAddressPool);
  const loaded = useRef(false);
  const saving = useRef(false);

  useEffect(() => {
    loaded.current = false;
    if (!userId) return;
    let cancelled = false;
    const load = async () => {
      if (saving.current) return;
      const { supabase } = await import("@/integrations/supabase/client");
      const { data } = await supabase.auth.getSession();
      if (!data.session || cancelled) return;
      try {
        const pool = await fetchPool();
        if (cancelled) return;
        const st = useStore.getState();
        if (pool) {
          useStore.setState({ settings: { ...st.settings,
            depositAddresses: realAddresses(pool.depositAddresses as DepositAddress[]),
            paymentMethods: (pool.paymentMethods as PaymentMethod[]) ?? st.settings.paymentMethods } });
        } else {
          const local = realAddresses(st.settings.depositAddresses);
          useStore.setState({ settings: { ...st.settings, depositAddresses: local } });
          if (st.currentUser()?.role === "admin") {
            savePool({ data: { depositAddresses: local as any, paymentMethods: st.settings.paymentMethods as any } }).catch(() => {});
          }
        }
        loaded.current = true;
      } catch { /* retry on focus, reconnect, and the next poll */ }
    };
    void load();
    const retry = () => { if (document.visibilityState === "visible") void load(); };
    const interval = setInterval(retry, 15000);
    window.addEventListener("focus", retry);
    window.addEventListener("online", retry);
    return () => { cancelled = true; clearInterval(interval); window.removeEventListener("focus", retry); window.removeEventListener("online", retry); };
  }, [userId, fetchPool, savePool]);

  useEffect(() => {
    if (!isAdmin) return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const unsub = useStore.subscribe((s, prev) => {
      if (!loaded.current) return;
      if (s.settings.depositAddresses === prev.settings.depositAddresses && s.settings.paymentMethods === prev.settings.paymentMethods) return;
      clearTimeout(timer);
      saving.current = true;
      timer = setTimeout(() => {
        const cur = useStore.getState().settings;
        savePool({ data: { depositAddresses: realAddresses(cur.depositAddresses) as any, paymentMethods: cur.paymentMethods as any } }).finally(() => { saving.current = false; }).catch(() => {});
      }, 600);
    });
    return () => { unsub(); clearTimeout(timer); };
  }, [isAdmin, savePool]);

  return null;
}
