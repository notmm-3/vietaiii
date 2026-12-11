import { useRouterState } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { isAccountReady, onAccountReady } from "@/lib/boot-state";

/** Full-screen glass loader shown during route navigation. */
export function PageLoader() {
  const status = useRouterState({ select: (s) => s.status });
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const [visible, setVisible] = useState(false);
  const first = useRef(true);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Brief overlay on each path change (skipped on first paint).
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setVisible(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setVisible(false), 380);
    return () => { if (timer.current) clearTimeout(timer.current); };
  }, [pathname]);

  // Only show after the page has loaded in the browser, never on the first render.
  const [mounted, setMounted] = useState(false);
  const [stuck, setStuck] = useState(false);
  // On a full page refresh, a signed-in member sees the loader until their balances have loaded.
  const [booting, setBooting] = useState(false);
  useEffect(() => {
    setMounted(true);
    if (isAccountReady()) return;
    setBooting(true);
    let alive = true;
    Promise.resolve()
      .then(() => supabase.auth.getSession())
      .then(({ data }) => { if (alive && !data?.session) setBooting(false); })
      .catch(() => setBooting(false));
    const off = onAccountReady(() => setBooting(false));
    const t = setTimeout(() => setBooting(false), 10000);
    return () => { alive = false; off(); clearTimeout(t); };
  }, []);

  // Stay up while the router is resolving; failsafe hides it after 8s.
  useEffect(() => {
    setStuck(false);
    if (status !== "pending") return;
    const t = setTimeout(() => setStuck(true), 8000);
    return () => clearTimeout(t);
  }, [status]);

  const show = mounted && (booting || visible || (status === "pending" && !stuck));
  return (
    <div
      aria-hidden={!show}
      role="status"
      className={`page-loader fixed inset-0 z-[100] flex items-center justify-center bg-background/60 backdrop-blur-md transition-opacity duration-300 ${show ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0"}`}
    >
      <div className="flex flex-col items-center gap-4">
        <div className="relative h-16 w-16">
          <div className="absolute inset-0 rounded-full gradient-primary opacity-30 blur-xl" />
          <div className="loader-ring absolute inset-0 rounded-full" />
          <div className="absolute inset-[22%] rounded-full gradient-primary opacity-80 animate-pulse" />
        </div>
        <span className="text-xs font-medium tracking-widest text-muted-foreground">LOADING</span>
      </div>
    </div>
  );
}

/** Fades/slides page content in on each route change. */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  return <div key={pathname} className="page-enter">{children}</div>;
}
