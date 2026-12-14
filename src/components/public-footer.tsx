import { Link } from "@tanstack/react-router";
import { Logo } from "@/components/logo";

export function PublicFooter() {
  return (
    <footer className="border-t border-border/50 bg-card/30 px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-3">
          <Logo />
          <p className="text-xs leading-relaxed text-muted-foreground">
            Multi-asset trading workspace combining live market execution, AI trading bots, verified copy trading, crypto vaults, and cloud &amp; gold mining.
          </p>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-foreground">Platform</h3>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>
              <Link to="/platform/$slug" params={{ slug: "live-markets" }} className="hover:text-foreground">
                Live Markets
              </Link>
            </li>
            <li>
              <Link to="/platform/$slug" params={{ slug: "ai-bots" }} className="hover:text-foreground">
                AI Trading Bots
              </Link>
            </li>
            <li>
              <Link to="/platform/$slug" params={{ slug: "copy-trading" }} className="hover:text-foreground">
                Copy Trading
              </Link>
            </li>
            <li>
              <Link to="/platform/$slug" params={{ slug: "mining" }} className="hover:text-foreground">
                Cloud Mining
              </Link>
            </li>
            <li>
              <Link to="/platform/$slug" params={{ slug: "gold-mining" }} className="hover:text-foreground">
                Gold Mining
              </Link>
            </li>
            <li>
              <Link to="/platform/$slug" params={{ slug: "premium-signals" }} className="hover:text-foreground">
                Premium Signals
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-foreground">Resources</h3>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>
              <Link to="/learn" className="hover:text-foreground">
                Learning Center
              </Link>
            </li>
            <li>
              <Link to="/blog" className="hover:text-foreground">
                Blog &amp; Notes
              </Link>
            </li>
            <li>
              <Link to="/faq" className="hover:text-foreground">
                FAQ
              </Link>
            </li>
            <li>
              <Link to="/help" className="hover:text-foreground">
                Help Center
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-xs font-semibold tracking-wider text-foreground">Company &amp; Legal</h3>
          <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
            <li>
              <Link to="/company" className="hover:text-foreground">
                Company
              </Link>
            </li>
            <li>
              <Link to="/about" className="hover:text-foreground">
                About VIET AI
              </Link>
            </li>
            <li>
              <Link to="/reviews" className="hover:text-foreground">
                Member Reviews
              </Link>
            </li>
            <li>
              <Link to="/careers" className="hover:text-foreground">
                Careers
              </Link>
            </li>
            <li>
              <Link to="/contact" className="hover:text-foreground">
                Contact
              </Link>
            </li>
            <li>
              <Link to="/privacy" className="hover:text-foreground">
                Privacy Policy
              </Link>
            </li>
            <li>
              <Link to="/terms" className="hover:text-foreground">
                Terms &amp; Conditions
              </Link>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto mt-10 flex max-w-7xl flex-col gap-2 border-t border-border/40 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <span>© {new Date().getFullYear()} VIET AI. All rights reserved.</span>
        <span>Trading digital assets, equities, and commodities carries risk of loss.</span>
      </div>
    </footer>
  );
}
