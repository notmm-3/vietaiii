import { ActivityLogger } from "@/components/activity-feed";
import { createFileRoute, Outlet, redirect, useNavigate, useRouterState } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { SidebarProvider, SidebarInset } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { TopBar } from "@/components/top-bar";
import { AdminShell } from "@/components/admin-shell";
import { useStore } from "@/lib/store";
import { authenticatedIdentity, matchesSession } from "@/lib/auth-session";
import { refreshCloud, lastAccountReadAt, cloudSignOut } from "@/lib/cloud";
import { setSilentImpersonation } from "@/lib/session-guard";
import { useMenuBadges } from "@/lib/menu-badges";
import { AccountRestrictedNotice } from "@/components/account-restricted-banner";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ context }) => {
    const identity = await authenticatedIdentity();
    if (!identity) {
      setSilentImpersonation(false);
      useStore.setState({ currentUserId: null, impersonatorId: null });
      context.queryClient.clear();
      throw redirect({ to: "/auth", replace: true });
    }
    const stInitial = useStore.getState();
    const impersonator = stInitial.impersonatorId
      ? stInitial.users.find((u) => u.id === stInitial.impersonatorId)
      : null;
    if (stInitial.impersonatorId && (!impersonator || impersonator.role !== "admin" || impersonator.suspended)) {
      setSilentImpersonation(false);
      useStore.setState({ impersonatorId: null });
    }
    const impersonating = !!useStore.getState().impersonatorId;
    setSilentImpersonation(impersonating);

    const existingUser = useStore.getState().currentUser();
    if ((!impersonating && existingUser?.suspended) || impersonator?.suspended) {
      await cloudSignOut();
      useStore.setState({ currentUserId: null, impersonatorId: null });
      context.queryClient.clear();
      throw redirect({ to: "/auth", search: { blocked: "1" }, replace: true });
    }
    if (
      !matchesSession(useStore.getState().currentUserId, identity.id, useStore.getState().impersonatorId) ||
      Date.now() - lastAccountReadAt() > 10000
    ) {
      const result = await refreshCloud();
      const impNow = useStore.getState().impersonatorId;
      if (!impNow && useStore.getState().currentUser()?.suspended) {
        await cloudSignOut();
        useStore.setState({ currentUserId: null, impersonatorId: null });
        context.queryClient.clear();
        throw redirect({ to: "/auth", search: { blocked: "1" }, replace: true });
      }
      if (!result.ok) {
        if (/blocked/i.test(result.error ?? "")) {
          await cloudSignOut();
          useStore.setState({ currentUserId: null, impersonatorId: null });
          context.queryClient.clear();
          throw redirect({ to: "/auth", search: { blocked: "1" }, replace: true });
        }
        throw new Error(result.error ?? "Your account could not be loaded. Please try again.");
      }
    }
    const finalState = useStore.getState();
    const activeUser = finalState.currentUser();
    if (!finalState.impersonatorId && activeUser?.suspended) {
      await cloudSignOut();
      useStore.setState({ currentUserId: null, impersonatorId: null });
      context.queryClient.clear();
      throw redirect({ to: "/auth", search: { blocked: "1" }, replace: true });
    }
    if (!matchesSession(finalState.currentUserId, identity.id, finalState.impersonatorId) || !activeUser) {
      throw new Error("Your account could not be loaded. Please sign in again.");
    }
  },
  head: () => ({ meta: [{ name: "robots", content: "noindex, nofollow" }] }),
  component: Layout,
});

function Layout() {
  const user = useStore((s) => s.currentUser());
  const impersonatorId = useStore((s) => s.impersonatorId);
  const tick = useStore((s) => s.tick);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const hideHeaders = useMenuBadges((s) => !!s.data?.hideHeaders);
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
    setSilentImpersonation(!!impersonatorId);
  }, [impersonatorId]);
  useEffect(() => { if (!mounted) return; const t = setInterval(tick, 3000); return () => clearInterval(t); }, [mounted, tick]);
  useEffect(() => {
    if (user?.suspended && !impersonatorId) {
      void cloudSignOut().then(() => {
        void navigate({ to: "/auth", search: { blocked: "1" }, replace: true });
      });
    }
  }, [user?.suspended, impersonatorId, navigate]);

  if (!mounted) return null;
  if (!user || (user.suspended && !impersonatorId))
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-muted-foreground">
        Loading your account…
      </div>
    );

  if (pathname.startsWith("/admin") && user.role === "admin") {
    return (
      <AdminShell>
        <AccountRestrictedNotice />
        <ActivityLogger />
        <Outlet />
      </AdminShell>
    );
  }

  return (
    <SidebarProvider>
      <div className="flex min-h-screen w-full min-w-0">
        <AppSidebar />
        <SidebarInset className="flex flex-1 flex-col">
          <TopBar />
          <AccountRestrictedNotice />
          <ActivityLogger />
          <main className={`app-page-content${hideHeaders ? " hide-page-headers" : ""} w-full min-w-0 flex-1 px-3 py-4 md:p-6`}>
            <Outlet />
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}