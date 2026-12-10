import { useNavigate, useRouterState } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Shield, LayoutDashboard } from "lucide-react";
import { useStore } from "@/lib/store";

/** Lets an admin jump between the admin console and the normal user panel (or return from silent user access). */
export function PanelSwitch({ className = "" }: { className?: string }) {
  const user = useStore((s) => s.currentUser());
  const impersonatorId = useStore((s) => s.impersonatorId);
  const exitImpersonation = useStore((s) => s.exitImpersonation);
  const navigate = useNavigate();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (impersonatorId) {
    return (
      <Button
        size="sm"
        variant="outline"
        className={`border-primary/40 bg-primary/10 text-primary hover:bg-primary/20 ${className}`}
        onClick={() => {
          exitImpersonation();
          navigate({ to: "/admin" });
        }}
      >
        <Shield className="mr-1.5 h-4 w-4" />
        <span className="hidden sm:inline">Return to Admin</span>
        <span className="sm:hidden">Admin</span>
      </Button>
    );
  }

  if (user?.role !== "admin" && !user?.agentEnabled) return null;
  if (user.role !== "admin") return <Button size="sm" variant="outline" className={className} onClick={() => navigate({ to: pathname.startsWith("/agent") ? "/dashboard" : "/agent" })}><LayoutDashboard className="mr-1.5 h-4 w-4" />{pathname.startsWith("/agent") ? "My account" : "Agent dashboard"}</Button>;
  const inAdmin = pathname.startsWith("/admin");
  return (
    <Button
      size="sm"
      variant={inAdmin ? "outline" : "default"}
      className={inAdmin ? className : `gradient-primary text-primary-foreground ${className}`}
      onClick={() => navigate({ to: inAdmin ? "/dashboard" : "/admin" })}
    >
      {inAdmin ? <LayoutDashboard className="mr-1.5 h-4 w-4" /> : <Shield className="mr-1.5 h-4 w-4" />}
      <span className="hidden sm:inline">{inAdmin ? "User Panel" : "Admin Panel"}</span>
      <span className="sm:hidden">{inAdmin ? "User" : "Admin"}</span>
    </Button>
  );
}
