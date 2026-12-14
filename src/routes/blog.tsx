import { useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { LongForm } from "@/components/long-form";
import longMd from "@/content/pages/blog.md?raw";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "VietAi Blog — VietAi" },
      {
        name: "description",
        content:
          "Market notes, trading education, security tips and platform updates from VietAi, plus links to in-depth guides.",
      },
      { property: "og:title", content: "VietAi Blog — VietAi" },
      {
        property: "og:description",
        content:
          "Market notes, trading education, security tips and platform updates from VietAi, plus links to in-depth guides.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://www.vietai.dev/blog" }],
  }),
  component: BlogPage,
});

const posts = [
  {
    tag: "Markets",
    title: "How live crypto dashboards improve trade timing",
    text: "A clear market view helps traders compare BTC, ETH, BNB and SOL momentum before placing orders.",
    body: "Tracking spot momentum, 24-hour percentage shifts, and multi-timeframe candle structure inside a unified market view reduces impulsive entries. Always confirm volatility and position size before opening leveraged exposure.",
    guideSlug: "what-is-forex-trading",
    guideLabel: "Read Market Basics Guide",
  },
  {
    tag: "Automation",
    title: "What to review before activating an AI bot",
    text: "Risk level, minimum investment, expected duration and simulated ROI all matter before deploying funds.",
    body: "Before activating any automated trading bot, check its stated risk band, minimum allocation, lock duration, and strategy focus. Diversification across multiple low-to-medium risk strategies helps limit drawdown during sharp market swings.",
    guideSlug: "what-is-ai-trading",
    guideLabel: "Read AI Trading Guide",
  },
  {
    tag: "Copy Trading",
    title: "Reading ROI and win-rate like a professional",
    text: "Copy trading works best when performance, months active and strategy style are evaluated together.",
    body: "High headline ROI over a short window can mask elevated leverage. Evaluating months active, win consistency, and asset specialization alongside your capital limit ensures cleaner alignment with your risk tolerance.",
    guideSlug: "what-is-copy-trading",
    guideLabel: "Read Copy Trading Guide",
  },
] as const;

function BlogPage() {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const activePost = selectedIdx !== null ? posts[selectedIdx] : null;

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
          <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">
            VietAi Blog — Financial Technology News, Guides and Insights
          </h1>
          <p className="mt-5 max-w-3xl text-lg text-muted-foreground">
            Platform updates, trading education and practical notes for using AI bots, live markets, copy trading and premium signals.
          </p>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {posts.map((post, idx) => (
              <Card key={post.title} className="glass-card flex flex-col p-6">
                <Badge variant="outline" className="w-fit border-primary/40 text-primary">
                  {post.tag}
                </Badge>
                <h2 className="mt-4 text-xl font-semibold">{post.title}</h2>
                <p className="mt-3 flex-1 text-sm text-muted-foreground">{post.text}</p>
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setSelectedIdx(idx)}
                  className="mt-4 justify-start px-0 text-primary"
                >
                  Read note <ArrowRight className="ml-1 h-4 w-4" />
                </Button>
              </Card>
            ))}
          </div>
        </section>
        <LongForm md={longMd} />
      </main>
      <PublicFooter />

      <Dialog open={selectedIdx !== null} onOpenChange={(open) => !open && setSelectedIdx(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{activePost?.title}</DialogTitle>
            <DialogDescription>{activePost?.tag} Note</DialogDescription>
          </DialogHeader>
          <p className="text-sm leading-relaxed text-muted-foreground">{activePost?.body}</p>
          {activePost && (
            <Button asChild className="w-full gradient-primary text-primary-foreground">
              <Link to="/learn/$slug" params={{ slug: activePost.guideSlug }}>
                {activePost.guideLabel} <ArrowRight className="ml-1.5 h-4 w-4" />
              </Link>
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}