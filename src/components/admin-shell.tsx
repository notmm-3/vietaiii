import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { PanelSwitch } from "@/components/panel-switch";
import { useStore } from "@/lib/store";
import { cloudSignOut } from "@/lib/cloud";
import { toast } from "sonner";
import { LogOut } from "lucide-react";

/** Standalone chrome for the admin console — deliberately separate from the user dashboard shell. */
export function AdminShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const logout = useStore((s) => s.logout);
  const user = useStore((s) => s.currentUser());

  return (
    <div className="min-h-screen w-full bg-gradient-to-b from-muted/40 to-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/80 backdrop-blur-xl">
        <div className="flex h-16 w-full min-w-0 items-center gap-1.5 px-3 sm:gap-2 md:gap-3 md:px-6">
          <div className="min-w-0 shrink-0">
            <Logo />
          </div>
          <Badge variant="outline" className="hidden shrink-0 border-primary/40 bg-primary/10 text-primary sm:inline-flex">
            ADMIN CONSOLE
          </Badge>
          <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
            <span className="hidden max-w-[200px] truncate text-xs text-muted-foreground lg:inline">{user?.email}</span>
            <ThemeToggle />
            <PanelSwitch />
            <Button
              size="sm"
              variant="ghost"
              aria-label="Sign out"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              onClick={() => { void cloudSignOut(); logout(); toast.success("Signed out"); navigate({ to: "/auth" }); }}
            >
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>
      <main className="app-page-content w-full min-w-0 p-3 md:p-6">{children}</main>
    </div>
  );
}
