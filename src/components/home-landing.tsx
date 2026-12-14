import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from "@/components/ui/carousel";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { TradingViewTicker, TradingViewMini } from "@/components/tradingview";
import { Sparkline } from "@/components/mini-sparkline";
import { useCryptoPrices, fmtUsd } from "@/lib/prices";
import { loadCloudReviews } from "@/lib/reviews-cloud";
import { getContactInfo } from "@/lib/admin-control.functions";
import { useStore } from "@/lib/store";
import {
  ShieldCheck, Zap, Bot, Copy, BarChart3, PieChart, Globe,
  ArrowRight, Check, Star, Users, Award, LineChart, Lock, Rocket, TrendingUp,
  Cpu, Menu, X, Building2, Layers, GraduationCap, Activity, Server, Mail, Phone, FileCheck2,
} from "lucide-react";
import nycImg from "@/assets/home-hero-nyc.jpg";
import marketsImg from "@/assets/home-markets.jpg";
import dataCenterImg from "@/assets/home-datacenter.jpg";
import analystsImg from "@/assets/home-analysts.jpg";
import heroImg from "@/assets/hero-trading.jpg";
import miningImg from "@/assets/mining-farm.jpg";
import aiImg from "@/assets/ai-bots.jpg";
import copyImg from "@/assets/copy-traders.jpg";
import securityImg from "@/assets/security.jpg";
import signalsImg from "@/assets/signals-app.jpg";

function MobileNav() {
  const [open, setOpen] = useState(false);
  const links = [
    { label: "Markets", href: "#markets" },
    { label: "Features", href: "#features" },
    { label: "Mining", href: "#mining" },
    { label: "Plans", href: "#plans" },
    { label: "Reviews", to: "/reviews" },
    { label: "About", to: "/about" },
    { label: "Sign in", to: "/auth" },
    { label: "Get Started", to: "/auth", search: { mode: "register" } },
  ];

  return (
    <div className="md:hidden">
      <Button variant="ghost" size="icon" onClick={() => setOpen(!open)} aria-label="Toggle menu">
        {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
      </Button>
      {open && (
        <div className="fixed inset-x-0 top-14 z-50 border-b border-border/40 bg-background/95 backdrop-blur-xl px-4 py-4 shadow-lg">
          <div className="flex flex-col gap-3 text-sm">
            {links.map((l) =>
              l.to ? (
                <Link
                  key={l.label}
                  to={l.to}
                  search={l.search as any}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted"
                >
                  {l.label}
                </Link>
              ) : (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-muted-foreground hover:bg-muted"
                >
                  {l.label}
                </a>
              )
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function useReveal() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current; if (!root) return;
    const els = root.querySelectorAll<HTMLElement>(".reveal");
    if (typeof IntersectionObserver === "undefined") { els.forEach((e) => e.classList.add("in")); return; }
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);
  return ref;
}

function SectionHead({ label, title, desc, center }: { label: string; title: string; desc: string; center?: boolean }) {
  return (
    <div className={`reveal mb-12 ${center ? "mx-auto max-w-3xl text-center" : "max-w-3xl"}`}>
      <div className="mb-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary">
        <span className="h-px w-8 bg-primary/60" />{label}
      </div>
      <h2 className="h-display text-3xl font-bold leading-tight md:text-5xl">{title}</h2>
      <p className={`mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground md:text-lg ${center ? "mx-auto" : ""}`}>{desc}</p>
    </div>
  );
}

const DEMO_INDICES = [
  { name: "S&P 500", value: "5,842.31", chg: "+0.64%", up: true },
  { name: "NASDAQ", value: "18,437.90", chg: "+0.91%", up: true },
  { name: "Dow Jones", value: "42,116.05", chg: "-0.12%", up: false },
];

function DemoDashboard() {
  return (
    <div className="float rounded-2xl border border-border/60 bg-card/70 p-5 shadow-2xl backdrop-blur-xl">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs uppercase tracking-widest text-muted-foreground">Market overview</div>
          <div className="h-display text-lg font-semibold">Global Equities</div>
        </div>
        <Badge variant="outline" className="shrink-0 border-border/60 text-[10px] text-muted-foreground">Demonstration data</Badge>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {DEMO_INDICES.map((i) => (
          <div key={i.name} className="min-w-0 rounded-lg border border-border/50 bg-background/40 p-2.5">
            <div className="truncate text-[10px] uppercase tracking-wider text-muted-foreground">{i.name}</div>
            <div className="h-mono mt-1 truncate text-sm font-semibold">{i.value}</div>
            <div className={`h-mono text-xs ${i.up ? "text-success" : "text-destructive"}`}>{i.chg}</div>
          </div>
        ))}
      </div>
      <svg viewBox="0 0 400 140" className="draw mt-4 h-32 w-full" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="hg" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.35" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[35, 70, 105].map((y) => <line key={y} x1="0" x2="400" y1={y} y2={y} stroke="var(--border)" strokeDasharray="3 5" />)}
        <path d="M0,110 L30,102 L60,106 L90,90 L120,94 L150,76 L180,82 L210,64 L240,70 L270,52 L300,58 L330,40 L360,44 L400,24 L400,140 L0,140 Z" fill="url(#hg)" />
        <path className="line" d="M0,110 L30,102 L60,106 L90,90 L120,94 L150,76 L180,82 L210,64 L240,70 L270,52 L300,58 L330,40 L360,44 L400,24" fill="none" stroke="var(--primary)" strokeWidth="2.5" />
      </svg>
      <div className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-lg border border-border/50 bg-background/40 p-3">
          <div className="text-muted-foreground">Portfolio allocation</div>
          <div className="mt-2 flex h-2 overflow-hidden rounded-full">
            <span className="w-[48%] bg-primary" /><span className="w-[27%] bg-accent" /><span className="w-[15%] bg-success" /><span className="w-[10%] bg-muted-foreground/40" />
          </div>
          <div className="mt-2 flex justify-between text-[10px] text-muted-foreground"><span>Equities</span><span>Bonds</span><span>Alt.</span><span>Cash</span></div>
        </div>
        <div className="rounded-lg border border-border/50 bg-background/40 p-3">
          <div className="text-muted-foreground">Trend indicator</div>
          <div className="mt-1 flex items-center gap-1.5 font-semibold text-success"><TrendingUp className="h-4 w-4" />Moderately bullish</div>
          <div className="mt-1 text-[10px] text-muted-foreground">Illustrative signal</div>
        </div>
      </div>
    </div>
  );
}

export function HomeLanding() {
  useEffect(() => { void loadCloudReviews(); }, []);
  const user = useStore((s) => s.currentUser());
  const storeEmail = useStore((s) => s.settings.contactEmail);
  const storePhone = useStore((s) => s.settings.contactPhone);
  const setContactInfo = useStore((s) => s.setContactInfo);
  const [hydrated, setHydrated] = useState(false);
  const prices = useCryptoPrices();
  const allReviews = useStore((s) => s.reviews);
  const published = allReviews.filter((r) => r.published);
  const reviews = [...published].sort((a, b) => (b.createdAt > a.createdAt ? 1 : -1)).slice(0, 6);
  const cryptos = [
    { key: "bitcoin", label: "Bitcoin" },
    { key: "ethereum", label: "Ethereum" },
    { key: "binancecoin", label: "BNB" },
    { key: "solana", label: "Solana" },
  ];
  const rootRef = useReveal();
  useEffect(() => {
    setHydrated(true);
    getContactInfo({})
      .then((cfg) => {
        if (cfg && (cfg.email || cfg.phone)) {
          setContactInfo({ email: cfg.email ?? "", phone: cfg.phone ?? "" });
        }
      })
      .catch(() => {});
  }, [setContactInfo]);
  const footerEmail = (hydrated ? storeEmail?.trim() : "") || "support@vietai.dev";
  const footerPhone = hydrated ? storePhone?.trim() || "" : "";
  const wrap = "mx-auto max-w-7xl px-4 md:px-8";

  return (
    <div ref={rootRef} className="home-page min-h-screen overflow-x-clip">
      <nav className="sticky top-0 z-40 border-b border-border/40 bg-background/70 backdrop-blur-xl">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <Logo />
          <div className="hidden items-center gap-7 text-sm font-medium text-muted-foreground md:flex">
            <a href="#markets" className="transition hover:text-foreground">Markets</a>
            <a href="#features" className="transition hover:text-foreground">Features</a>
            <a href="#mining" className="transition hover:text-foreground">Mining</a>
            <a href="#plans" className="transition hover:text-foreground">Plans</a>
            <Link to="/reviews" className="transition hover:text-foreground">Reviews</Link>
            <Link to="/about" className="transition hover:text-foreground">About</Link>
          </div>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <MobileNav />
            {hydrated && user ? (
              <Button asChild className="btn-shine gradient-primary text-primary-foreground hidden md:inline-flex"><Link to="/dashboard">Dashboard</Link></Button>
            ) : (
              <>
                <Button asChild variant="ghost" className="hidden md:inline-flex"><Link to="/auth">Sign in</Link></Button>
                <Button asChild className="btn-shine gradient-primary text-primary-foreground hidden md:inline-flex"><Link to="/auth" search={{ mode: "register" }}>Get Started</Link></Button>
              </>
            )}
          </div>
        </div>
      </nav>

      <section className="relative isolate overflow-hidden">
        <div className="absolute inset-0 -z-10 overflow-hidden">
          <img src={nycImg} alt="New York financial district skyline at dusk" width={1920} height={1088} className="kenburns h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-r from-background via-background/85 to-background/40" />
          <div className="absolute inset-0 bg-gradient-to-t from-background via-transparent to-background/30" />
        </div>
        <div className={`${wrap} grid items-center gap-12 py-20 md:py-28 lg:grid-cols-[1.15fr_1fr]`}>
          <div>
            <div className="rise mb-6 inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              <Globe className="h-3.5 w-3.5" /> Global equities · Market research · Portfolio insights
            </div>
            <h1 className="h-display text-4xl font-extrabold leading-[1.05] md:text-6xl xl:text-7xl">
              <span className="rise block" style={{ animationDelay: "100ms" }}>Invest in Global Markets.</span>
              <span className="rise block gradient-text" style={{ animationDelay: "250ms" }}>Build Your Financial Future.</span>
            </h1>
            <p className="rise mt-7 max-w-xl text-base leading-relaxed text-muted-foreground md:text-lg" style={{ animationDelay: "400ms" }}>
              Explore a world of financial opportunities with VietAi. Discover global stock markets, access intelligent market analysis, explore investment strategies, and manage your financial journey through a modern platform that brings together investment technology, market insights, and digital financial services.
            </p>
            <p className="rise mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground/90" style={{ animationDelay: "520ms" }}>
              From global equities and financial market research to AI-powered trading technology and portfolio insights, VietAi provides a modern environment for exploring today's financial markets.
            </p>
            <div className="rise mt-8 flex flex-wrap gap-3" style={{ animationDelay: "650ms" }}>
              <Button asChild size="lg" className="btn-shine gradient-primary min-h-10 w-full px-5 text-primary-foreground sm:h-11 sm:w-auto sm:px-6">
                <Link to="/auth" search={{ mode: "register" }}>Start Trading <ArrowRight className="ml-2 h-4 w-4" /></Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="min-h-10 w-full border-border/70 bg-background/40 px-5 backdrop-blur transition hover:-translate-y-0.5 sm:h-11 sm:w-auto sm:px-6"><Link to="/auth">Sign in</Link></Button>
            </div>
          </div>
          <div className="rise" style={{ animationDelay: "500ms" }}><DemoDashboard /></div>
        </div>
        <div className="border-y border-border/40 bg-background/60 backdrop-blur">
          <TradingViewTicker />
        </div>
      </section>

      <section id="features" className={`${wrap} py-24`}>
        <SectionHead center label="Why VietAi" title="Modern Investment Technology for Global Markets"
          desc="VietAi brings research, market data and portfolio tools together in one environment, so you can study opportunities across asset classes before deciding how to participate." />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: LineChart, title: "Research & Charting", desc: "Interactive charts, technical indicators and market overviews help you evaluate price trends, volatility and momentum in context." },
            { icon: Globe, title: "Multi-Asset Access", desc: "Follow US and international equities, indices, forex, metals and digital assets from a single, consistent interface." },
            { icon: Zap, title: "Web & Mobile Platform", desc: "A responsive platform that works across desktop, tablet and phone, keeping your accounts and activity within reach." },
            { icon: PieChart, title: "Diversification Tools", desc: "Review how your holdings are spread across products and strategies to support a balanced, long-term allocation." },
          ].map((f, i) => (
            <Card key={f.title} className="reveal lift glass-card p-7" style={{ transitionDelay: `${i * 80}ms` }}>
              <div className="mb-5 inline-flex h-12 w-12 items-center justify-center rounded-xl gradient-primary shadow-lg">
                <f.icon className="h-6 w-6 text-primary-foreground" />
              </div>
              <div className="h-display text-lg font-semibold">{f.title}</div>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{f.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      <section id="markets" className="border-y border-border/40 bg-card/20 py-24">
        <div className={wrap}>
          <div className="grid items-end gap-10 lg:grid-cols-2">
            <SectionHead label="Live Markets" title="Stay Connected to Global Financial Markets"
              desc="Monitor stock indices, currencies, commodities and digital assets with live pricing. Following broad indices alongside individual instruments helps you understand how sentiment shifts across regions and sectors." />
            <div className="reveal group relative mb-12 hidden overflow-hidden rounded-2xl border border-border/60 lg:block">
              <img src={marketsImg} alt="Trading desk with screens displaying stock market charts" width={1280} height={896} loading="lazy" className="zoom-img h-64 w-full object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-background/80 to-transparent" />
            </div>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              { label: "Stocks", icon: BarChart3, desc: "US and international equities" },
              { label: "Indices", icon: TrendingUp, desc: "S&P 500, NASDAQ, Dow Jones and more" },
              { label: "Forex", icon: Globe, desc: "Major and minor currency pairs" },
              { label: "Metals", icon: Award, desc: "Gold, silver and precious metals" },
            ].map((p, i) => (
              <Card key={p.label} className="reveal lift glass-card flex items-center gap-4 p-5" style={{ transitionDelay: `${i * 60}ms` }}>
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-primary/30 bg-primary/10"><p.icon className="h-5 w-5 text-primary" /></div>
                <div className="min-w-0"><div className="h-display font-semibold">{p.label}</div><div className="text-xs text-muted-foreground">{p.desc}</div></div>
              </Card>
            ))}
          </div>
          <Card className="reveal glass-card mt-6 overflow-hidden p-0">
            <div className="flex items-center justify-between border-b border-border/50 px-5 py-4">
              <div>
                <div className="h-display font-semibold">Digital assets</div>
                <div className="text-xs text-muted-foreground">Live prices · Source: CoinGecko</div>
              </div>
              <Button asChild variant="outline" size="sm"><Link to="/live-markets">View all</Link></Button>
            </div>
            <div className="hidden grid-cols-[1.2fr_1fr_1fr_1.4fr] gap-4 border-b border-border/40 px-5 py-2.5 text-[11px] font-medium uppercase tracking-wider text-muted-foreground md:grid">
              <span>Instrument</span><span className="text-right">Price</span><span className="text-right">24h change</span><span className="text-right">Trend</span>
            </div>
            {cryptos.map((c, i) => {
              const p = prices[c.key];
              const up = p.change24h >= 0;
              return (
                <div key={c.key} className="grid grid-cols-3 items-center gap-4 border-b border-border/30 px-5 py-4 transition last:border-0 hover:bg-primary/5 md:grid-cols-[1.2fr_1fr_1fr_1.4fr]">
                  <div className="min-w-0"><div className="truncate font-semibold">{c.label}</div><div className="h-mono text-xs text-muted-foreground">{p.symbol}/USDT</div></div>
                  <div className="h-mono text-right font-semibold">{fmtUsd(p.price, p.price > 100 ? 0 : 2)}</div>
                  <div className={`h-mono text-right text-sm ${up ? "text-success" : "text-destructive"}`}>{up ? "+" : ""}{p.change24h.toFixed(2)}%</div>
                  <div className="hidden md:block"><Sparkline trend={up ? "up" : "down"} height={36} seed={i} /></div>
                </div>
              );
            })}
          </Card>
          <Card className="reveal glass-card mt-6 p-4">
            <div className="mb-3 flex items-center justify-between">
              <div className="h-display text-sm font-semibold">BTC / USDT</div>
              <div className="h-mono text-sm">{fmtUsd(prices.bitcoin.price, 0)} <span className={prices.bitcoin.change24h >= 0 ? "text-success" : "text-destructive"}>{prices.bitcoin.change24h >= 0 ? "+" : ""}{prices.bitcoin.change24h.toFixed(2)}%</span></div>
            </div>
            <TradingViewMini symbol="BINANCE:BTCUSDT" />
          </Card>
        </div>
      </section>

      <section className={`${wrap} py-24`}>
        <div className="grid gap-8 lg:grid-cols-2">
          {[
            { img: aiImg, alt: "Financial analytics data visualization", icon: Bot, label: "AI Trading Bots", title: "Intelligent Trading Technology",
              desc: "Automated strategies apply predefined rules to market data — trend, momentum and volatility — and execute consistently without emotional bias. Each bot lists its approach and risk level so you can choose one that aligns with your objectives.",
              points: ["Rule-based strategies with clear risk labels", "Configurable investment amounts and durations", "Activity tracked in your dashboard"], to: "/ai-bots", cta: "Explore Bots" },
            { img: analystsImg, alt: "Analysts reviewing financial charts", icon: Copy, label: "Copy Trading", title: "Explore Professional Trading Strategies",
              desc: "Copy trading lets you follow the strategies of experienced traders. Review each trader's profile, approach and historical activity, then decide how much capital to allocate and whether their style fits your plan.",
              points: ["Trader profiles and strategy notes", "Choose your own allocation", "Positions mirrored to your account"], to: "/copy-trading", cta: "Browse Experts" },
          ].map((b, i) => (
            <Card key={b.label} className="reveal lift group glass-card overflow-hidden p-0" style={{ transitionDelay: `${i * 100}ms` }}>
              <div className="relative h-56 overflow-hidden">
                <img src={b.img} alt={b.alt} width={1280} height={896} loading="lazy" className="zoom-img h-full w-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
                <div className="absolute bottom-4 left-6 inline-flex items-center gap-2 rounded-full border border-border/60 bg-background/70 px-3 py-1 text-xs font-medium backdrop-blur"><b.icon className="h-3.5 w-3.5 text-primary" />{b.label}</div>
              </div>
              <div className="p-8">
                <h3 className="h-display text-2xl font-bold md:text-3xl">{b.title}</h3>
                <p className="mt-4 leading-relaxed text-muted-foreground">{b.desc}</p>
                <ul className="mt-6 space-y-2.5 text-sm">
                  {b.points.map((x) => <li key={x} className="flex items-start gap-2.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{x}</li>)}
                </ul>
                <Button asChild className="btn-shine mt-8 gradient-primary text-primary-foreground"><Link to={b.to}>{b.cta} <ArrowRight className="ml-2 h-4 w-4" /></Link></Button>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <section id="mining" className={`${wrap} py-12`}>
        <Card className="reveal group glass-card grid overflow-hidden p-0 lg:grid-cols-2">
          <div className="relative min-h-[320px] overflow-hidden">
            <img src={dataCenterImg} alt="Modern data center infrastructure" width={1280} height={896} loading="lazy" className="zoom-img absolute inset-0 h-full w-full object-cover" />
            <img src={miningImg} alt="Mining hardware" width={1200} height={900} loading="lazy" className="absolute bottom-5 right-5 hidden h-28 w-40 rounded-xl border border-border/60 object-cover shadow-xl md:block" />
          </div>
          <div className="p-8 md:p-12">
            <div className="mb-4 inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-primary"><span className="h-px w-8 bg-primary/60" />Cloud Mining & Gold</div>
            <h2 className="h-display text-3xl font-bold leading-tight md:text-4xl">Explore Alternative Investment Technologies</h2>
            <p className="mt-5 leading-relaxed text-muted-foreground">Alternative assets can complement a traditional portfolio. Cloud mining contracts provide access to computing capacity in professional data centres without owning hardware, while gold mining products offer exposure linked to a long-established store of value. Output varies with network conditions and commodity prices.</p>
            <div className="mt-6 grid gap-3 sm:grid-cols-2">
              {[{ i: Server, t: "Hosted infrastructure", d: "No equipment to buy or maintain" }, { i: Award, t: "Gold exposure", d: "A separate gold mining option" }, { i: Activity, t: "Live output stats", d: "Track contracts in your dashboard" }, { i: Layers, t: "Flexible contracts", d: "Choose the size that suits you" }].map((x) => (
                <div key={x.t} className="flex gap-3 rounded-xl border border-border/50 bg-background/40 p-3">
                  <x.i className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div><div className="text-sm font-semibold">{x.t}</div><div className="text-xs text-muted-foreground">{x.d}</div></div>
                </div>
              ))}
            </div>
            <Button asChild className="btn-shine mt-8 gradient-primary text-primary-foreground"><Link to="/mining"><Cpu className="mr-2 h-4 w-4" />Start Mining</Link></Button>
          </div>
        </Card>
      </section>

      <section className={`${wrap} py-24`}>
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <SectionHead label="Premium Signals" title="Advanced Market Insights & Trading Signals"
              desc="Signal plans deliver structured trade ideas — momentum, breakout and swing setups — each with a suggested entry, target and stop level. Signals are research inputs, not instructions: they work best alongside your own analysis and position sizing." />
            <div className="reveal -mt-4 grid grid-cols-3 gap-3">
              {[["Entry", "Defined level"], ["Target", "Profit objective"], ["Stop", "Risk limit"]].map(([a, b]) => (
                <div key={a} className="rounded-xl border border-border/50 bg-card/40 p-4 text-center"><div className="h-display font-semibold">{a}</div><div className="text-xs text-muted-foreground">{b}</div></div>
              ))}
            </div>
            <Button asChild className="btn-shine mt-8 gradient-primary text-primary-foreground"><Link to="/signals">View Signal Plans</Link></Button>
          </div>
          <div className="reveal group relative overflow-hidden rounded-2xl border border-border/60">
            <img src={signalsImg} alt="Market signal alerts on a mobile device" width={1200} height={900} loading="lazy" className="zoom-img h-80 w-full object-cover md:h-[420px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/70 to-transparent" />
          </div>
        </div>
      </section>

      <section id="plans" className="border-y border-border/40 bg-card/20 py-24">
        <div className={wrap}>
          <SectionHead center label="Investment Opportunities" title="Investment Solutions for Different Financial Goals"
            desc="Plans are organised by capital range and the tools they include. Consider your time horizon and risk tolerance. Returns are never guaranteed, and the value of investments can fall as well as rise." />
          <div className="grid gap-6 md:grid-cols-3">
            {[
              { name: "Starter", range: "$100 – $999", perks: ["Basic AI bots", "Community signals", "24/7 support"], icon: GraduationCap, note: "For building familiarity with markets and tools." },
              { name: "Pro", range: "$1K – $10K", perks: ["Premium AI bots", "Copy trading access", "Priority support"], featured: true, icon: Building2, note: "For investors expanding across multiple strategies." },
              { name: "Elite", range: "$10K+", perks: ["All bots and signals", "Personal manager", "VIP webinars"], icon: Award, note: "For experienced investors wanting full access." },
            ].map((p, i) => (
              <Card key={p.name} className={`reveal lift glass-card relative flex flex-col p-8 ${p.featured ? "border-primary/60 shadow-[var(--shadow-glow)]" : ""}`} style={{ transitionDelay: `${i * 80}ms` }}>
                {p.featured && <Badge className="absolute -top-3 left-8 gradient-primary text-primary-foreground">Most Popular</Badge>}
                <p.icon className="h-8 w-8 text-primary" />
                <div className="h-display mt-5 text-2xl font-bold">{p.name}</div>
                <p className="mt-2 text-sm text-muted-foreground">{p.note}</p>
                <div className="mt-6 border-y border-border/50 py-4">
                  <div className="text-xs uppercase tracking-widest text-muted-foreground">Investment range</div>
                  <div className="h-mono mt-1 text-xl font-semibold">{p.range}</div>
                </div>
                <ul className="mt-6 flex-1 space-y-3 text-sm">
                  {p.perks.map((x) => <li key={x} className="flex items-center gap-2.5"><Check className="h-4 w-4 text-primary" />{x}</li>)}
                </ul>
                <Button asChild className={`mt-8 w-full ${p.featured ? "btn-shine gradient-primary text-primary-foreground" : ""}`} variant={p.featured ? "default" : "outline"}><Link to="/auth" search={{ mode: "register" }}>Get Started</Link></Button>
              </Card>
            ))}
          </div>
        </div>
      </section>

      <section id="about" className={`${wrap} py-24`}>
        <div className="grid items-center gap-12 lg:grid-cols-[1fr_1.2fr]">
          <div className="reveal group relative overflow-hidden rounded-2xl border border-border/60">
            <img src={securityImg} alt="Account protection concept" width={1200} height={900} loading="lazy" className="zoom-img h-80 w-full object-cover md:h-[440px]" />
            <div className="absolute inset-0 bg-gradient-to-t from-background/70 to-transparent" />
          </div>
          <div>
            <SectionHead label="Security" title="Technology, Transparency & Account Protection"
              desc="Account safety depends on clear processes. These are the protections currently in place on VietAi accounts." />
            <div className="grid gap-4 sm:grid-cols-2">
              {[
                { i: Mail, t: "Account communication", d: "Stay informed with account updates and support replies." },
                { i: FileCheck2, t: "Withdrawal tracking", d: "Follow withdrawal status and transaction details from your account." },
                { i: Lock, t: "Session protection", d: "Encrypted connections and sign-out when the browser closes." },
              ].map((x, i) => (
                <div key={x.t} className="reveal lift flex gap-4 rounded-xl border border-border/50 bg-card/40 p-5" style={{ transitionDelay: `${i * 70}ms` }}>
                  <x.i className="h-6 w-6 shrink-0 text-primary" />
                  <div><div className="font-semibold">{x.t}</div><p className="mt-1 text-sm leading-relaxed text-muted-foreground">{x.d}</p></div>
                </div>
              ))}
            </div>
            <Button asChild variant="outline" className="mt-8"><Link to="/about">How we secure funds</Link></Button>
          </div>
        </div>
      </section>

      {reviews.length > 0 && (
        <section className="border-y border-border/40 bg-card/20 py-24">
          <div className={wrap}>
            <SectionHead center label="Client Reviews" title="What Our Members Say"
              desc="Feedback shared by members of the VietAi community about their experience with the platform." />
            <div className="reveal -mt-6 mb-10 flex justify-center">
              <div className="flex items-center gap-2 rounded-full border border-border/60 bg-card/40 px-4 py-2">
                <div className="flex text-warning">{[1, 2, 3, 4, 5].map((i) => <Star key={i} className="h-4 w-4 fill-current" />)}</div>
                <span className="h-mono text-sm font-semibold">{(published.reduce((s, r) => s + r.rating, 0) / Math.max(1, published.length)).toFixed(1)} / 5.0</span>
                <span className="text-xs text-muted-foreground">· {published.length} reviews</span>
              </div>
            </div>
            <Carousel opts={{ align: "start", loop: true }} className="reveal mx-auto max-w-5xl">
              <CarouselContent>
                {reviews.map((t) => (
                  <CarouselItem key={t.id} className="md:basis-1/2 lg:basis-1/3">
                    <Card className="glass-card flex min-h-[220px] flex-col p-7">
                      <div className="flex text-warning">{[1, 2, 3, 4, 5].map((s) => <Star key={s} className={`h-4 w-4 ${s <= t.rating ? "fill-current" : "opacity-25"}`} />)}</div>
                      {t.title && <div className="h-display mt-4 font-semibold">{t.title}</div>}
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted-foreground">{t.body}</p>
                    </Card>
                    <div className="mt-3 flex items-center gap-3 px-2">
                      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full gradient-primary text-sm font-semibold text-primary-foreground">{t.name.charAt(0).toUpperCase()}</div>
                      <div className="min-w-0"><div className="truncate text-sm font-medium">{t.name}</div><div className="text-xs text-muted-foreground">{new Date(t.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", timeZone: "UTC" })}</div></div>
                    </div>
                  </CarouselItem>
                ))}
              </CarouselContent>
              <CarouselPrevious className="hidden md:flex" />
              <CarouselNext className="hidden md:flex" />
            </Carousel>
            <div className="mt-10 text-center">
              <Button asChild variant="outline"><Link to="/reviews">Read all reviews & leave yours</Link></Button>
            </div>
          </div>
        </section>
      )}

      <section className={`${wrap} border-b border-border/40 py-20`}>
        <SectionHead label="Informed decisions" title="Build knowledge before committing capital" desc="Understand the products you use, the costs you pay and the risks you accept. A clear plan matters more than a short-term result." />
        <div className="grid gap-8 md:grid-cols-3">
          {[{ icon: GraduationCap, title: "Start with the fundamentals", text: "Learn how digital assets, volatility, custody and market orders work. Our learning centre explains the concepts behind trading and investing in practical language.", to: "/learn", link: "Visit the learning centre" }, { icon: PieChart, title: "Review your exposure", text: "Consider your time horizon, liquidity needs and how much capital you can afford to put at risk. Diversification can reduce concentration, but does not protect against every loss.", to: "/faq", link: "Explore common questions" }, { icon: FileCheck2, title: "Know the terms and costs", text: "Review product terms, payment methods, fees and withdrawal conditions before making a commitment. Contact support whenever a transaction or account restriction needs clarification.", to: "/help", link: "Visit the help centre" }].map(item => <div key={item.title} className="space-y-4"><item.icon className="h-7 w-7 text-primary" /><h3 className="text-lg font-semibold">{item.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{item.text}</p><Button asChild variant="link" className="h-auto px-0"><Link to={item.to}>{item.link}<ArrowRight className="ml-2 h-4 w-4" /></Link></Button></div>)}
        </div>
        <p className="mt-8 text-xs leading-relaxed text-muted-foreground">Trading and digital-asset investments can result in loss of capital. Historical results, illustrations and member reviews are not guarantees of future performance.</p>
      </section>
      <section className={`${wrap} py-16 md:py-24`}>
        <div className="reveal relative isolate overflow-hidden rounded-3xl border border-border/60 p-6 text-center sm:p-10 md:p-16">
          <img src={nycImg} alt="" width={1920} height={1088} loading="lazy" className="absolute inset-0 -z-10 h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-br from-background/95 via-background/80 to-primary/30" />
          <h2 className="h-display text-3xl font-bold md:text-5xl">Explore Global Markets With <span className="gradient-text">VietAi</span></h2>
          <p className="mx-auto mt-5 max-w-2xl leading-relaxed text-muted-foreground md:text-lg">Discover modern investment technology, financial market information, and intelligent tools designed to support a more informed approach to financial markets.</p>
          <Button asChild size="lg" className="btn-shine mt-8 min-h-10 w-full gradient-primary px-6 text-primary-foreground sm:h-11 sm:w-auto">
            <Link to="/auth" search={{ mode: "register" }}>Create Free Account <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>

      <footer className="border-t border-border/40 bg-card/30">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-16 sm:grid-cols-2 md:px-8 lg:grid-cols-[1.4fr_1fr_1fr_1.2fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-muted-foreground">Investment technology, market research and digital financial services for global markets.</p>
            <div className="mt-4 space-y-1.5 text-xs text-muted-foreground">
              <a href={`mailto:${footerEmail}`} className="flex items-center gap-2 transition hover:text-foreground">
                <Mail className="h-3.5 w-3.5 text-primary" />
                <span>{footerEmail}</span>
              </a>
              {footerPhone && (
                <a href={`tel:${footerPhone.replace(/\s+/g, "")}`} className="flex items-center gap-2 transition hover:text-foreground">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  <span>{footerPhone}</span>
                </a>
              )}
            </div>
          </div>
          <div>
            <div className="h-display mb-4 text-xs font-semibold uppercase tracking-[0.18em]">Platform</div>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/platform/$slug" params={{ slug: "live-markets" }} className="transition hover:text-foreground">Live Markets</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "ai-bots" }} className="transition hover:text-foreground">AI Bots</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "mining" }} className="transition hover:text-foreground">Mining</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "gold-mining" }} className="transition hover:text-foreground">Gold Mining</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "copy-trading" }} className="transition hover:text-foreground">Copy Trading</Link></li>
              <li><Link to="/platform/$slug" params={{ slug: "premium-signals" }} className="transition hover:text-foreground">Premium Signals</Link></li>
            </ul>
          </div>
          <div>
            <Link to="/company" className="h-display mb-4 block text-xs font-semibold uppercase tracking-[0.18em] hover:text-primary">Company</Link>
            <ul className="space-y-2.5 text-sm text-muted-foreground">
              <li><Link to="/about" className="transition hover:text-foreground">About</Link></li>
              <li><Link to="/careers" className="transition hover:text-foreground">Careers</Link></li>
              <li><Link to="/blog" className="transition hover:text-foreground">Blog</Link></li>
              <li><Link to="/learn" className="transition hover:text-foreground">Learning Center</Link></li>
              <li><Link to="/faq" className="transition hover:text-foreground">FAQ</Link></li>
              <li><Link to="/reviews" className="transition hover:text-foreground">Reviews</Link></li>
              <li><Link to="/help" className="transition hover:text-foreground">Support</Link></li>
            </ul>
          </div>
          <div>
            <div className="h-display mb-4 text-xs font-semibold uppercase tracking-[0.18em]">Markets covered</div>
            <div className="flex flex-wrap gap-2">
              {["Stocks", "Indices", "Forex", "Metals", "BTC", "ETH", "USDT", "SOL"].map((s) => (
                <span key={s} className="rounded-full border border-border/60 bg-background/40 px-3 py-1 text-xs">{s}</span>
              ))}
            </div>
          </div>
        </div>
        <div className="border-t border-border/40 px-4 py-6 md:px-8">
          <div className="mx-auto flex max-w-7xl flex-col gap-2 text-xs text-muted-foreground md:flex-row md:justify-between">
            <span>© 2026 VietAi. All rights reserved.</span>
            <span className="max-w-2xl md:text-right">Investing involves risk, including possible loss of capital. Past performance does not guarantee future results.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
