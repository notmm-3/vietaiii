import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";

export function PublicHeader() {
  return (
    <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
        <Logo />
        <nav className="hidden gap-6 text-sm text-muted-foreground md:flex">
          <Link to="/learn" className="hover:text-foreground">Learning Center</Link>
          <Link to="/faq" className="hover:text-foreground">FAQ</Link>
          <Link to="/about" className="hover:text-foreground">About</Link>
        </nav>
        <Button asChild className="gradient-primary text-primary-foreground"><Link to="/auth">Open Dashboard</Link></Button>
      </div>
    </header>
  );
}
