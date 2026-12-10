import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Logo } from "@/components/logo";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { LongForm } from "@/components/long-form";

const LONG = import.meta.glob("../content/pages/*.md", { query: "?raw", import: "default", eager: true }) as Record<string, string>;
const longFor = (slug: string) => LONG[`../content/pages/${slug}.md`];
const HEADINGS: Record<string, { h1: string; desc: string }> = {
  "live-markets": { h1: "Live Financial Markets — Explore Global Market Information With VietAi", desc: "Learn how crypto, forex, indices and gold markets work, how to read live prices and charts, and how to use VietAi Live Markets safely." },
  "ai-bots": { h1: "AI Trading Bots — Explore Automated Trading Technology With VietAi", desc: "How AI trading bots work, strategy types, risk levels, performance metrics and a step-by-step guide to VietAi trading bots." },
  mining: { h1: "Cloud Mining — Understanding Digital Mining Technology", desc: "Learn how crypto mining, hash rate and difficulty work, what cloud mining is, and how VietAi mining packages operate and their risks." },
  "gold-mining": { h1: "Gold Mining and Gold-Related Investment Technology", desc: "How gold mining and gold prices work, digital gold products, VietAi gold products, calculations and the risks to consider." },
  "copy-trading": { h1: "Copy Trading — Explore Trading Strategies and Market Participation", desc: "How copy trading works, how to evaluate trader ROI, win rate and drawdown, and how to use VietAi copy trading responsibly." },
  "premium-signals": { h1: "Premium Trading Signals — Market Analysis and Trading Insights", desc: "Understand trading signals, entries, stop-loss, take-profit and risk-to-reward, and how VietAi premium signal packages work." },
};
import heroTrading from "@/assets/hero-trading.jpg";
import aiBots from "@/assets/ai-bots.jpg";
import miningFarm from "@/assets/mining-farm.jpg";
import goldMining from "@/assets/gold-mining.jpg";
import copyTraders from "@/assets/copy-traders.jpg";
import signalsApp from "@/assets/signals-app.jpg";

type Feature = { title: string; summary: string; detail: string; stats: string[] };
type Product = {
  slug: string;
  name: string;
  tagline: string;
  intro: string;
  image: string;
  features: Feature[];
};

const PRODUCTS: Product[] = [
  {
    slug: "live-markets",
    name: "Live Markets",
    tagline: "Real-time charts, order flow and instant execution.",
    intro:
      "Track hundreds of crypto pairs with professional charting, then place a trade in a single click without ever leaving the chart.",
    image: heroTrading,
    features: [
      { title: "Professional charting", summary: "Full TradingView charts with indicators and drawing tools.", detail: "Every pair opens in an embedded TradingView chart with over 100 indicators, multi-timeframe analysis, drawing tools and saved layouts. The trade ticket follows the symbol you select on the chart, so what you analyse is what you trade.", stats: ["100+ indicators", "1s – 1M timeframes"] },
      { title: "One-click execution", summary: "Buy or sell directly beneath the chart.", detail: "Place long or short positions with your chosen stake, leverage and expiry directly under the chart. Running trades appear in a live panel with real-time P&L so you always know your exposure.", stats: ["Instant fills", "Live P&L"] },
      { title: "Deep market data", summary: "Live prices refreshed continuously.", detail: "Prices stream from live market feeds and update continuously, with 24h change, volume and sparkline history for every listed asset.", stats: ["Live feeds", "24h stats"] },
    ],
  },
  {
    slug: "ai-bots",
    name: "AI Trading Bots",
    tagline: "Automated strategies that trade while you sleep.",
    intro:
      "Activate a bot in seconds and let algorithmic strategies manage entries, exits and risk around the clock across the assets you choose.",
    image: aiBots,
    features: [
      { title: "Strategy library", summary: "Conservative to aggressive bots for every risk profile.", detail: "Each bot publishes its target ROI, run duration, risk band and minimum investment. Pick the profile that matches your goals and activate it instantly from your dashboard.", stats: ["Risk-rated", "Transparent ROI"] },
      { title: "Hands-free automation", summary: "Bots run 24/7 without manual input.", detail: "Once activated, a bot trades continuously and compounds earnings into your portfolio. You can review accrued earnings at any time from the Earnings page.", stats: ["24/7 execution", "Daily accruals"] },
      { title: "Full transparency", summary: "See earnings per bot, day by day.", detail: "Every activation records the amount invested, current earnings and status, so performance is always auditable.", stats: ["Per-bot history", "Live earnings"] },
    ],
  },
  {
    slug: "mining",
    name: "Cloud Mining",
    tagline: "Hashrate contracts without the hardware.",
    intro:
      "Rent hashrate from managed data centres and receive daily rewards — no rigs, no electricity bills, no maintenance.",
    image: miningFarm,
    features: [
      { title: "Managed hashrate", summary: "Industrial facilities handle the hardware.", detail: "Contracts are backed by rigs housed in cooled, monitored facilities with redundant power. You buy the hashrate; the operations team keeps it online.", stats: ["Enterprise rigs", "Managed uptime"] },
      { title: "Daily rewards", summary: "Rewards credited to your balance every day.", detail: "Each plan lists its hashrate, daily reward and duration up front. Rewards accrue daily for the length of the contract and appear in your earnings history.", stats: ["Daily payouts", "Fixed terms"] },
      { title: "Flexible plans", summary: "Entry-level to institutional sizes.", detail: "Plans scale from small starter contracts to large allocations, so you can add capacity as your portfolio grows.", stats: ["Scalable", "No hardware"] },
    ],
  },
  {
    slug: "gold-mining",
    name: "Gold Mining",
    tagline: "Commodity-backed machines with fixed daily earnings.",
    intro:
      "Own a share of gold-extraction machines and collect a fixed daily payout — a slower, steadier counterweight to crypto volatility.",
    image: goldMining,
    features: [
      { title: "Machine ownership", summary: "Buy a machine, collect its output.", detail: "Each machine lists its price and daily earnings in USD. Once purchased, it starts producing immediately and pays every day it stays active.", stats: ["Fixed daily USD", "Immediate start"] },
      { title: "Lower volatility", summary: "Earnings are not tied to crypto swings.", detail: "Gold-backed earnings are quoted in USD and do not fluctuate with crypto markets, making them useful for balancing a portfolio.", stats: ["USD-denominated", "Stable output"] },
      { title: "Stackable", summary: "Run several machines at once.", detail: "There is no limit on machines per account — combine units to raise your daily output.", stats: ["Unlimited units", "Combined payouts"] },
    ],
  },
  {
    slug: "copy-trading",
    name: "Copy Trading",
    tagline: "Mirror proven traders automatically.",
    intro:
      "Follow verified traders and have their positions replicated in your account, proportional to the amount you allocate.",
    image: copyTraders,
    features: [
      { title: "Verified leaderboards", summary: "ROI, win rate and P&L for every trader.", detail: "Each trader profile shows strategy, months active, followers, win rate and realised ROI so you can judge consistency before allocating funds.", stats: ["Verified stats", "Win-rate ranked"] },
      { title: "Automatic mirroring", summary: "Positions copy in real time.", detail: "When a trader you follow opens or closes a position, the same action is mirrored in your account scaled to your allocation.", stats: ["Real-time copy", "Proportional sizing"] },
      { title: "Full control", summary: "Stop copying at any moment.", detail: "You keep custody of your funds and can pause or stop copying instantly; your current value and P&L are always visible.", stats: ["Instant stop", "Live P&L"] },
    ],
  },
  {
    slug: "premium-signals",
    name: "Premium Signals",
    tagline: "Analyst-grade trade ideas delivered as they happen.",
    intro:
      "Subscribe to signal packages with entries, targets and stop levels prepared by professional analysts and delivered in real time.",
    image: signalsApp,
    features: [
      { title: "Actionable setups", summary: "Entry, target and stop on every call.", detail: "Signals arrive with a defined entry zone, take-profit levels and an invalidation stop, plus the reasoning behind the setup.", stats: ["Defined risk", "Clear targets"] },
      { title: "Tracked success rate", summary: "Each package publishes its hit rate.", detail: "Packages display their historical success rate and monthly price so you can compare before subscribing.", stats: ["Published hit rate", "Monthly billing"] },
      { title: "Instant delivery", summary: "Alerts the moment a setup triggers.", detail: "Subscriptions activate immediately and signals surface in your dashboard as soon as they are published.", stats: ["Real-time alerts", "Instant activation"] },
    ],
  },
];

export const Route = createFileRoute("/platform/$slug")({
  head: ({ params }) => {
    const p = PRODUCTS.find((x) => x.slug === params.slug);
    const hd = HEADINGS[params.slug];
    const title = hd ? `${hd.h1.split(" — ")[0]} — VietAi` : `${p?.name ?? "Platform"} — VietAi`;
    const description = hd?.desc ?? p?.tagline ?? "Explore the VietAi trading and investment platform.";
    return {
      meta: [
        { title },
        { name: "description", content: description },
        { property: "og:title", content: title },
        { property: "og:description", content: description },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: `https://www.vietai.dev/platform/${params.slug}` }],
    };
  },
  component: Page,
});

function Page() {
  const { slug } = Route.useParams();
  const product = PRODUCTS.find((p) => p.slug === slug);
  const [openIdx, setOpenIdx] = useState<number | null>(null);

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-24 text-center">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold">Page not found</h1>
        <p className="mt-2 text-muted-foreground">We couldn&apos;t find that platform product.</p>
        <Button asChild className="mt-6"><Link to="/">Back to home</Link></Button>
      </div>
    );
  }

  const active = openIdx !== null ? product.features[openIdx] : undefined;

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 md:px-8">
          <Logo />
          <div className="flex items-center gap-2">
            <Button asChild variant="ghost" size="sm"><Link to="/">Home</Link></Button>
            <Button asChild size="sm" className="gradient-primary text-primary-foreground">
              <Link to="/auth" search={{ mode: "register" }}>Get Started</Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden border-b border-border/40">
        <img src={product.image} alt={`${product.name} on VIET AI`} className="absolute inset-0 h-full w-full object-cover opacity-20" loading="lazy" />
        <div className="relative mx-auto max-w-7xl px-4 py-16 md:px-8 md:py-24">
          <Badge className="bg-primary/15 text-primary">Platform</Badge>
          <h1 className="mt-4 max-w-4xl font-[Space_Grotesk] text-3xl font-bold md:text-5xl">{HEADINGS[slug]?.h1 ?? product.name}</h1>
          <p className="mt-3 max-w-2xl text-lg text-muted-foreground">{product.tagline}</p>
          <p className="mt-3 max-w-2xl text-sm text-muted-foreground">{product.intro}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button asChild size="lg" className="gradient-primary text-primary-foreground">
              <Link to="/auth" search={{ mode: "register" }}>Start now <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
            <Button asChild size="lg" variant="outline"><Link to="/auth" search={{ mode: "login" }}>Sign in</Link></Button>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 md:px-8">
        <h2 className="font-[Space_Grotesk] text-2xl font-bold">How it works</h2>
        <p className="mt-1 text-sm text-muted-foreground">Select a card to read the full details.</p>
        <div className="mt-6 grid gap-4 md:grid-cols-3">
          {product.features.map((f, i) => (
            <Card
              key={f.title}
              role="button"
              tabIndex={0}
              onClick={() => setOpenIdx(i)}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setOpenIdx(i); } }}
              className="glass-card cursor-pointer p-5 transition-colors hover:border-primary/50"
            >
              <div className="font-semibold">{f.title}</div>
              <p className="mt-2 text-sm text-muted-foreground">{f.summary}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {f.stats.map((s) => <Badge key={s} variant="outline" className="text-xs">{s}</Badge>)}
              </div>
              <div className="mt-4 text-sm font-medium text-primary">Learn more →</div>
            </Card>
          ))}
        </div>
      </section>

      {longFor(slug) && <LongForm md={longFor(slug)} />}

      <section className="mx-auto max-w-7xl px-4 pb-16 md:px-8">
        <Card className="glass-card gradient-primary p-8 text-center text-primary-foreground">
          <h2 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Ready to use {product.name}?</h2>
          <p className="mx-auto mt-2 max-w-xl opacity-90">Create a free VIET AI account and activate it in minutes.</p>
          <Button asChild size="lg" className="mt-6 bg-background text-foreground hover:bg-background/90">
            <Link to="/auth" search={{ mode: "register" }}>Create Free Account</Link>
          </Button>
        </Card>
      </section>

      <Dialog open={openIdx !== null} onOpenChange={(v) => !v && setOpenIdx(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{active?.title}</DialogTitle>
            <DialogDescription>{active?.summary}</DialogDescription>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{active?.detail}</p>
          <ul className="space-y-2 text-sm">
            {(active?.stats ?? []).map((s) => (
              <li key={s} className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-success" />{s}</li>
            ))}
          </ul>
          <Button asChild className="w-full gradient-primary text-primary-foreground">
            <Link to="/auth" search={{ mode: "register" }}>Get started</Link>
          </Button>
        </DialogContent>
      </Dialog>
    </div>
  );
}
