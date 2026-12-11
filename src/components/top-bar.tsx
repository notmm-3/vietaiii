import { SidebarTrigger } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Bell, Zap, ChevronDown } from "lucide-react";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useStore } from "@/lib/store";
import { cloudSignOut } from "@/lib/cloud";
import { ThemeToggle } from "@/components/theme-toggle";
import { PanelSwitch } from "@/components/panel-switch";
import { useCryptoPrices, fmtUsd } from "@/lib/prices";
import { useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";

export function TopBar() {
  const { currentUser, logout, notifications, markNotifRead, wallets, impersonatorId, exitImpersonation } = useStore();
  const user = currentUser();
  const wallet = user ? wallets[user.id] : null;
  const prices = useCryptoPrices();
  const navigate = useNavigate();
  const userNotifs = notifications.filter((n) => n.userId === user?.id || n.userId === null);
  const unread = userNotifs.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full min-w-0 items-center gap-2 border-b border-border/60 bg-background/70 px-3 backdrop-blur-xl md:gap-3 md:px-6">
      <SidebarTrigger />
      <div className="hidden items-center gap-4 text-xs md:flex">
        <Badge variant="outline" className="border-success/40 bg-success/10 text-success">● LIVE</Badge>
        <span className="text-muted-foreground">BTC: <span className="text-success font-medium">{fmtUsd(prices.bitcoin.price, 0)}</span></span>
        <span className="text-muted-foreground">ETH: <span className="text-success font-medium">{fmtUsd(prices.ethereum.price, 0)}</span></span>
      </div>
      {wallet && (
        <div className="ml-auto hidden rounded-xl border border-border/60 bg-card/40 px-4 py-1.5 md:block">
          <div className="text-[10px] uppercase tracking-widest text-muted-foreground">Account Balance</div>
          <div className="text-sm font-semibold gradient-text">{fmtUsd(wallet.balance)}</div>
        </div>
      )}
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2 md:ml-3">
        <ThemeToggle />
        <PanelSwitch />
        <Button size="sm" aria-label="Quick Trade" title="Quick Trade" className="gradient-primary w-9 px-0 text-primary-foreground hover:opacity-90 sm:w-auto sm:px-3" onClick={() => navigate({ to: "/live-markets" })}>
          <Zap className="h-4 w-4 sm:mr-1.5" /><span className="hidden sm:inline">Quick Trade</span>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger className="relative inline-flex h-9 w-9 items-center justify-center rounded-md text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
              <Bell className="h-5 w-5" />
              {unread > 0 && (
                <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-destructive px-1 text-[9px] font-bold text-destructive-foreground">
                  {unread > 99 ? "99+" : unread}
                </span>
              )}
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[min(20rem,calc(100vw-1.5rem))]">
            <DropdownMenuLabel>Notifications</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {userNotifs.length === 0 && <div className="p-4 text-center text-sm text-muted-foreground">No notifications</div>}
            {userNotifs.slice(0, 8).map((n) => (
              <DropdownMenuItem key={n.id} onClick={() => markNotifRead(n.id)} className="flex-col items-start gap-0.5">
                <div className="flex w-full items-center gap-2">
                  <span className="font-medium">{n.title}</span>
                  {!n.read && <span className="ml-auto h-2 w-2 rounded-full bg-primary" />}
                </div>
                <span className="text-xs text-muted-foreground">{n.body}</span>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger aria-label="Profile menu" className="inline-flex h-9 shrink-0 items-center justify-center gap-1 rounded-md px-1 text-sm font-medium transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring sm:gap-2 sm:px-2">
              <Avatar className="h-8 w-8"><AvatarFallback className="gradient-primary text-primary-foreground text-xs font-bold">{user?.fullName.split(" ").map((x) => x[0]).join("").slice(0, 2)}</AvatarFallback></Avatar>
              <div className="hidden max-w-[140px] text-left md:block">
                <div className="truncate text-sm font-medium leading-tight">{user?.fullName}</div>
                <div className="text-[10px] leading-tight text-muted-foreground">Trading Account</div>
              </div>
              <ChevronDown className="h-4 w-4 opacity-50" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-[min(14rem,calc(100vw-1.5rem))]">
            <DropdownMenuLabel className="truncate">{user?.email}</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={() => navigate({ to: "/profile" })}>Profile Settings</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => navigate({ to: "/referrals" })}>Referrals</DropdownMenuItem>
            {impersonatorId && <DropdownMenuItem onSelect={() => { exitImpersonation(); navigate({ to: "/admin" }); }}>Return to Admin Panel</DropdownMenuItem>}
            {user?.role === "admin" && !impersonatorId && <DropdownMenuItem onSelect={() => navigate({ to: "/admin" })}>Admin Panel</DropdownMenuItem>}
            <DropdownMenuSeparator />
            <DropdownMenuItem className="text-destructive" onClick={() => { void cloudSignOut(); logout(); toast.success("Signed out"); navigate({ to: "/auth" }); }}>Sign Out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  );
}