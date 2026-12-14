import { useState } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Menu, X } from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { CurrencyPicker } from "@/components/currency-picker";
import { Button } from "@/components/ui/button";
import { useStore } from "@/lib/store";

const NAV_ITEMS = [
  { label: "Markets", to: "/platform/$slug", params: { slug: "live-markets" } },
  { label: "AI Bots", to: "/platform/$slug", params: { slug: "ai-bots" } },
  { label: "Learning Center", to: "/learn" },
  { label: "Reviews", to: "/reviews" },
  { label: "About", to: "/about" },
  { label: "Contact", to: "/contact" },
] as const;

export function PublicHeader() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const signedIn = useStore((s) => !!s.currentUserId);
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border/50 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex shrink-0 items-center">
          <Logo />
        </div>

        <nav
          aria-label="Primary navigation"
          className="hidden min-w-0 items-center gap-6 text-sm font-medium text-muted-foreground lg:flex"
        >
          {NAV_ITEMS.map((item) => {
            const active =
              "params" in item
                ? pathname === `/platform/${item.params.slug}`
                : pathname === item.to ||
                  (item.to === "/learn" && pathname.startsWith("/learn"));
            return "params" in item ? (
              <Link
                key={item.label}
                to={item.to}
                params={item.params}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-foreground ${
                  active ? "text-foreground underline decoration-primary decoration-2 underline-offset-8" : ""
                }`}
              >
                {item.label}
              </Link>
            ) : (
              <Link
                key={item.label}
                to={item.to}
                className={`whitespace-nowrap shrink-0 transition-colors hover:text-foreground ${
                  active ? "text-foreground underline decoration-primary decoration-2 underline-offset-8" : ""
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-2">
          <div className="hidden sm:block">
            <CurrencyPicker />
          </div>
          <ThemeToggle />
          <Button
            asChild
            size="sm"
            className="gradient-primary text-primary-foreground whitespace-nowrap shrink-0"
          >
            <Link to={signedIn ? "/dashboard" : "/auth"}>
              {signedIn ? "Open Dashboard" : "Sign In"}
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-border/60 text-foreground transition-colors hover:bg-muted lg:hidden"
          >
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-border/50 bg-background/95 px-4 py-4 backdrop-blur-md lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col space-y-1 text-sm">
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex min-h-11 items-center rounded-md px-3 font-medium text-foreground hover:bg-muted"
            >
              Home
            </Link>
            {NAV_ITEMS.map((item) =>
              "params" in item ? (
                <Link
                  key={item.label}
                  to={item.to}
                  params={item.params}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {item.label}
                </Link>
              ) : (
                <Link
                  key={item.label}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-11 items-center rounded-md px-3 text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  {item.label}
                </Link>
              ),
            )}
            <div className="flex flex-wrap items-center gap-3 border-t border-border/40 pt-3 mt-2 px-1">
              <CurrencyPicker />
              <Button
                asChild
                size="sm"
                variant="outline"
                className="flex-1 min-w-[120px] whitespace-nowrap"
              >
                <Link to="/faq" onClick={() => setMobileOpen(false)}>
                  FAQ
                </Link>
              </Button>
              <Button
                asChild
                size="sm"
                className="flex-1 min-w-[140px] gradient-primary text-primary-foreground whitespace-nowrap"
              >
                <Link
                  to={signedIn ? "/dashboard" : "/auth"}
                  onClick={() => setMobileOpen(false)}
                >
                  {signedIn ? "Dashboard" : "Create Account"}
                </Link>
              </Button>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
