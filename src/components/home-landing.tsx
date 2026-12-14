import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowRight,
  BarChart3,
  Bot,
  ChevronRight,
  Cpu,
  Globe2,
  Lock,
  Menu,
  Pickaxe,
  Radio,
  ShieldCheck,
  TrendingUp,
  Users,
  X,
} from "lucide-react";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { TopStories } from "@/components/top-stories";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { getLiveFinancialFeed } from "@/lib/financial-feed.functions";
import type { MarketQuote } from "@/lib/financial-feed.types";
import { useStore } from "@/lib/store";
import homeHeroNyc from "@/assets/home-hero-nyc.jpg";
import heroTrading from "@/assets/hero-trading.jpg";
import aiBotsImg from "@/assets/ai-bots.jpg";
import copyTradersImg from "@/assets/copy-traders.jpg";
import miningFarmImg from "@/assets/mining-farm.jpg";
import goldMiningImg from "@/assets/gold-mining.jpg";
import signalsAppImg from "@/assets/signals-app.jpg";
import homeAnalysts from "@/assets/home-analysts.jpg";
import homeDatacenter from "@/assets/home-datacenter.jpg";
import homeMarkets from "@/assets/home-markets.jpg";
import securityImg from "@/assets/security.jpg";

const PLATFORM_SUITES = [
  {
    slug: "live-markets",
    title: "Live Markets & Charts",
    tag: "Execution",
    desc: "Trade crypto, forex, equities and indices with real-time charting, depth telemetry, and instant order routing.",
    image: heroTrading,
    icon: BarChart3,
  },
  {
    slug: "ai-bots",
    title: "AI Trading Bots",
    tag: "Automation",
    desc: "Deploy automated strategies across 24/7 digital-asset cycles with configurable risk bands and transparent accruals.",
    image: aiBotsImg,
    icon: Bot,
  },
  {
    slug: "copy-trading",
    title: "Copy Trading",
    tag: "Social Alpha",
    desc: "Mirror verified top traders automatically with proportional position sizing, live P&L tracking, and instant pause/stop.",
    image: copyTradersImg,
    icon: Users,
  },
  {
    slug: "mining",
    title: "Cloud Mining",
    tag: "Hashrate",
    desc: "Access managed industrial hashrate contracts with daily rewards and zero hardware overhead or power maintenance.",
    image: miningFarmImg,
    icon: Cpu,
  },
  {
    slug: "gold-mining",
    title: "Gold Mining",
    tag: "Commodities",
    desc: "Allocate to USD-denominated gold-extraction capacity designed for steady daily output alongside crypto markets.",
    image: goldMiningImg,
    icon: Pickaxe,
  },
  {
    slug: "premium-signals",
    title: "Premium Signals",
    tag: "Research",
    desc: "Receive analyst-verified trade setups with explicit entry zones, invalidation stops, and profit targets.",
    image: signalsAppImg,
    icon: Radio,
  },
] as const;

function formatPrice(q: MarketQuote): string {
  if (q.assetClass === "index") {
    return q.price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(q.price);
}

export function HomeLanding() {
  const signedIn = useStore((s) => !!s.currentUserId);
  const [mobileMenu, setMobileMenu] = useState(false);
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);

  useEffect(() => {
    let active = true;
    void getLiveFinancialFeed({})
      .then((snap) => {
        if (active && Array.isArray(snap.quotes)) {
          setQuotes(snap.quotes);
        }
      })
      .catch(() => {
        /* keep empty on offline load */
      });
    return () => {
      active = false;
    };
  }, []);

  const heroQuotes = quotes.slice(0, 3);
  const marketQuotes = quotes.slice(0, 6);

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col">
      {/* Main Platform Header */}
      <header className="sticky top-0 z-40 border-b border-border/50 bg-background/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 md:px-8">
          <div className="flex items-center gap-7">
            <Logo />
            <nav className="hidden items-center gap-6 text-sm text-muted-foreground lg:flex">
              <a href="#markets" className="hover:text-foreground">Markets</a>
              <a href="#platform" className="hover:text-foreground">Platform</a>
              <Link to="/learn" className="hover:text-foreground">Learning Center</Link>
              <Link to="/reviews" className="hover:text-foreground">Reviews</Link>
              <Link to="/about" className="hover:text-foreground">About</Link>
            </nav>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            <Button asChild size="sm" className="gradient-primary text-primary-foreground">
              <Link to={signedIn ? "/dashboard" : "/auth"}>
                {signedIn ? "Open Dashboard" : "Sign In / Trade"}
              </Link>
            </Button>
            <button
              type="button"
              onClick={() => setMobileMenu((v) => !v)}
              aria-label={mobileMenu ? "Close menu" : "Open menu"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-border/60 lg:hidden"
            >
              {mobileMenu ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenu && (
          <div className="border-t border-border/50 bg-background px-4 py-4 lg:hidden">
            <nav className="flex flex-col space-y-2 text-sm">
              <a href="#markets" onClick={() => setMobileMenu(false)} className="rounded px-2 py-1.5 hover:bg-muted">Markets</a>
              <a href="#platform" onClick={() => setMobileMenu(false)} className="rounded px-2 py-1.5 hover:bg-muted">Platform</a>
              <Link to="/learn" onClick={() => setMobileMenu(false)} className="rounded px-2 py-1.5 hover:bg-muted">Learning Center</Link>
              <Link to="/reviews" onClick={() => setMobileMenu(false)} className="rounded px-2 py-1.5 hover:bg-muted">Reviews</Link>
              <Link to="/about" onClick={() => setMobileMenu(false)} className="rounded px-2 py-1.5 hover:bg-muted">About</Link>
            </nav>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden border-b border-border/40 bg-hero">
          <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:px-8 lg:grid-cols-12 lg:py-20">
            <div className="space-y-6 lg:col-span-6">
              <Badge variant="outline" className="border-primary/40 bg-primary/10 text-primary">
                Multi-Asset Crypto, Stock &amp; AI Investment Platform
              </Badge>
              <h1 className="font-[Space_Grotesk] text-4xl font-bold leading-tight tracking-tight sm:text-5xl lg:text-[3.25rem]">
                Trade Global Markets With{" "}
                <span className="gradient-text">AI Precision</span> &amp; Live Intelligence
              </h1>
              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                VIET AI brings automated trading bots, verified copy trading, crypto vaults, cloud &amp; gold mining, and real-time market analytics together in one secure platform.
              </p>

              <div className="flex flex-wrap gap-3 pt-1">
                <Button asChild size="lg" className="gradient-primary text-primary-foreground">
                  <Link to={signedIn ? "/dashboard" : "/auth"}>
                    {signedIn ? "Go to Dashboard" : "Create Free Account"}
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <Link to="/learn">
                    Explore Learning Center
                  </Link>
                </Button>
              </div>

              <div className="grid grid-cols-3 gap-4 border-t border-border/40 pt-6">
                <div>
                  <div className="font-mono text-2xl font-bold text-foreground">24/7</div>
                  <div className="text-xs text-muted-foreground">AI Bot Execution</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-primary">100+</div>
                  <div className="text-xs text-muted-foreground">Chart Indicators</div>
                </div>
                <div>
                  <div className="font-mono text-2xl font-bold text-success">Multi-Layer</div>
                  <div className="text-xs text-muted-foreground">Vault Custody &amp; KYC</div>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative overflow-hidden rounded-2xl border border-border/60 bg-card/70 p-2 shadow-2xl">
                <img
                  src={homeHeroNyc}
                  alt="VIET AI Global Financial Markets"
                  className="aspect-[16/10] w-full rounded-xl object-cover"
                />
                {heroQuotes.length > 0 && (
                  <div className="mt-3 grid grid-cols-2 gap-3 p-2 sm:grid-cols-3">
                    {heroQuotes.map((q) => {
                      const up = q.change24h >= 0;
                      return (
                        <div key={q.symbol} className="rounded-lg border border-border/50 bg-background/70 px-3 py-2">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-semibold">{q.symbol.replace("^", "").replace("=F", "")}</span>
                            <span className={`text-[10px] font-semibold ${up ? "text-success" : "text-destructive"}`}>
                              {up ? "+" : ""}{q.change24h.toFixed(2)}%
                            </span>
                          </div>
                          <div className="mt-0.5 font-mono text-sm font-bold">
                            {formatPrice(q)}
                          </div>
                          <div className="truncate text-[10px] text-muted-foreground">{q.name}</div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Live Market Assets Strip */}
        <section id="markets" className="border-b border-border/40 bg-card/30">
          <div className="mx-auto max-w-7xl px-4 py-10 md:px-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-[Space_Grotesk] text-2xl font-bold">Live Market Benchmarks</h2>
                <p className="text-sm text-muted-foreground">
                  Track flagship digital assets and equity benchmarks, then open full interactive charts inside the terminal.
                </p>
              </div>
              <Button asChild variant="outline" size="sm">
                <Link to={signedIn ? "/live-markets" : "/platform/$slug"} params={{ slug: "live-markets" }}>
                  Open Live Markets <ChevronRight className="ml-1 h-4 w-4" />
                </Link>
              </Button>
            </div>

            {marketQuotes.length === 0 ? (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                {["BTC", "ETH", "SOL", "S&P 500", "NASDAQ", "GOLD"].map((sym) => (
                  <Card key={sym} className="glass-card p-4">
                    <div className="font-mono text-sm font-bold">{sym}</div>
                    <div className="mt-2 text-xs text-muted-foreground">Fetching live quote...</div>
                  </Card>
                ))}
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
                {marketQuotes.map((q) => {
                  const up = q.change24h >= 0;
                  return (
                    <Card key={q.symbol} className="glass-card p-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold">
                          {q.symbol.replace("^", "").replace("=F", "")}
                        </span>
                        <span className={`text-[11px] font-semibold ${up ? "text-success" : "text-destructive"}`}>
                          {up ? "+" : ""}{q.change24h.toFixed(2)}%
                        </span>
                      </div>
                      <div className="mt-2 font-mono text-lg font-bold">{formatPrice(q)}</div>
                      <div className="mt-1 truncate text-xs text-muted-foreground">{q.name}</div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Platform Product Suites */}
        <section id="platform" className="mx-auto max-w-7xl px-4 py-14 md:px-8">
          <div className="max-w-2xl">
            <Badge variant="outline" className="border-primary/40 text-primary">
              Platform Architecture
            </Badge>
            <h2 className="mt-3 font-[Space_Grotesk] text-3xl font-bold sm:text-4xl">
              Six Specialized Tools Built for Modern Portfolio Execution
            </h2>
            <p className="mt-3 text-muted-foreground">
              Explore every product module individually or combine automation, copy trading, and digital asset custody in one workspace.
            </p>
          </div>

          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {PLATFORM_SUITES.map((suite) => (
              <Link
                key={suite.slug}
                to="/platform/$slug"
                params={{ slug: suite.slug }}
                className="group"
              >
                <Card className="glass-card flex h-full flex-col overflow-hidden transition-colors group-hover:border-primary/60">
                  <div className="aspect-[16/9] w-full overflow-hidden bg-muted">
                    <img
                      src={suite.image}
                      alt={suite.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center justify-between">
                      <Badge variant="outline" className="border-primary/40 text-primary">
                        {suite.tag}
                      </Badge>
                      <suite.icon className="h-4 w-4 text-muted-foreground group-hover:text-primary" />
                    </div>
                    <h3 className="mt-3 font-[Space_Grotesk] text-xl font-semibold">
                      {suite.title}
                    </h3>
                    <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">
                      {suite.desc}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                      Explore {suite.title} <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>

        {/* Institutional Infrastructure & Top Market Stories */}
        <section className="border-y border-border/40 bg-card/25">
          <div className="mx-auto grid max-w-7xl gap-8 px-4 py-14 md:px-8 lg:grid-cols-12">
            <div className="space-y-6 lg:col-span-7">
              <div>
                <Badge variant="outline" className="border-primary/40 text-primary">
                  Custody &amp; Research Operations
                </Badge>
                <h2 className="mt-3 font-[Space_Grotesk] text-3xl font-bold">
                  Engineered for Security, Clarity &amp; Multi-Device Control
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  From encrypted crypto vaults and role-verified withdrawals to live desk analytics, VIET AI pairs modern execution tools with disciplined account protection.
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <Card className="glass-card overflow-hidden">
                  <img src={homeDatacenter} alt="Infrastructure" className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <Globe2 className="h-4 w-4 text-primary" /> Global Liquidity Routing
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Synchronized multi-device portfolios, real-time swaps, and low-latency market telemetry.
                    </p>
                  </div>
                </Card>

                <Card className="glass-card overflow-hidden">
                  <img src={securityImg} alt="Account Security" className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <ShieldCheck className="h-4 w-4 text-success" /> KYC &amp; Vault Protection
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Identity verification controls, custody safeguards, and audited transaction records.
                    </p>
                  </div>
                </Card>

                <Card className="glass-card overflow-hidden">
                  <img src={homeAnalysts} alt="Market Analysts" className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <TrendingUp className="h-4 w-4 text-primary" /> Dedicated Market Research
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Structured technical setups, macro indicators, and risk-adjusted portfolio metrics.
                    </p>
                  </div>
                </Card>

                <Card className="glass-card overflow-hidden">
                  <img src={homeMarkets} alt="Portfolio Telemetry" className="h-36 w-full object-cover" />
                  <div className="p-4">
                    <div className="flex items-center gap-2 font-semibold">
                      <BarChart3 className="h-4 w-4 text-primary" /> Real-Time Portfolio Analytics
                    </div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Monitor unrealized P&amp;L, active lock terms, and asset allocation across all linked accounts.
                    </p>
                    <Link
                      to="/learn"
                      className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                    >
                      Explore Guides <ArrowRight className="h-3 w-3" />
                    </Link>
                  </div>
                </Card>
              </div>
            </div>

            <div className="space-y-4 lg:col-span-5">
              <TopStories />
              <Card className="glass-card space-y-3 p-5">
                <div className="flex items-center gap-2 text-sm font-semibold">
                  <Lock className="h-4 w-4 text-primary" /> Ready to Start?
                </div>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Open an account to access AI trading bots, copy trading, crypto vaults, and real-time portfolio tools.
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" className="gradient-primary text-primary-foreground">
                    <Link to="/auth">Open Account</Link>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <Link to="/learn">Learning Center</Link>
                  </Button>
                </div>
              </Card>
            </div>
          </div>
        </section>
      </main>

      {/* Platform Footer */}
      <footer className="border-t border-border/50 bg-card/30 px-4 py-12 md:px-8">
        <div className="mx-auto grid max-w-7xl gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-3">
            <Logo />
            <p className="text-xs leading-relaxed text-muted-foreground">
              Modern multi-asset trading, AI automation, copy trading, digital vaults, and daily market research.
            </p>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Platform</h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li><Link to="/platform/$slug" params={{ slug: "live-markets" }} className="hover:text-foreground">Live Markets</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "ai-bots" }} className="hover:text-foreground">AI Trading Bots</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "copy-trading" }} className="hover:text-foreground">Copy Trading</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "mining" }} className="hover:text-foreground">Cloud Mining</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "gold-mining" }} className="hover:text-foreground">Gold Mining</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "premium-signals" }} className="hover:text-foreground">Premium Signals</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Resources</h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li><Link to="/learn" className="hover:text-foreground">Learning Center</Link></li>
              <li><Link to="/blog" className="hover:text-foreground">Blog</Link></li>
              <li><Link to="/faq" className="hover:text-foreground">FAQ</Link></li>
              <li><Link to="/help" className="hover:text-foreground">Help Center</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-foreground">Company &amp; Legal</h3>
            <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
              <li><Link to="/company" className="hover:text-foreground">Company</Link></li>
              <li><Link to="/about" className="hover:text-foreground">About</Link></li>
              <li><Link to="/reviews" className="hover:text-foreground">Member Reviews</Link></li>
              <li><Link to="/careers" className="hover:text-foreground">Careers</Link></li>
              <li><Link to="/help" className="hover:text-foreground">Help Center</Link></li>
              <li><Link to="/contact" className="hover:text-foreground">Contact</Link></li>
              <li><Link to="/privacy" className="hover:text-foreground">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-foreground">Terms &amp; Conditions</Link></li>
            </ul>
          </div>
        </div>

        <div className="mx-auto mt-10 max-w-7xl border-t border-border/40 pt-6 text-xs text-muted-foreground">
          © {new Date().getFullYear()} VIET AI. Digital asset and equity trading involves market risk. All research and briefings are informational only.
        </div>
      </footer>
    </div>
  );
}
