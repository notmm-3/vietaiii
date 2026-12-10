import { createFileRoute, Link } from "@tanstack/react-router";
import { LongForm } from "@/components/long-form";
import longMd from "@/content/pages/blog.md?raw";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/blog")({
  head: () => ({ meta: [
    { title: "VietAi Blog — VietAi" },
    { name: "description", content: "Market notes, trading education, security tips and platform updates from VietAi, plus links to in-depth guides." },
    { property: "og:title", content: "VietAi Blog — VietAi" },
    { property: "og:description", content: "Market notes, trading education, security tips and platform updates from VietAi, plus links to in-depth guides." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://www.vietai.dev/blog" }] }),
  component: BlogPage,
});

const posts = [
  { tag: "Markets", title: "How live crypto dashboards improve trade timing", text: "A clear market view helps traders compare BTC, ETH, BNB and SOL momentum before placing orders." },
  { tag: "Automation", title: "What to review before activating an AI bot", text: "Risk level, minimum investment, expected duration and simulated ROI all matter before deploying funds." },
  { tag: "Copy Trading", title: "Reading ROI and win-rate like a professional", text: "Copy trading works best when performance, months active and strategy style are evaluated together." },
];

function BlogPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">VietAi Blog — Financial Technology News, Guides and Insights</h1>
        <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Platform updates, trading education and practical notes for using AI bots, live markets, copy trading and premium signals.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {posts.map((post) => (
            <Card key={post.title} className="glass-card flex flex-col p-6">
              <Badge variant="outline" className="w-fit border-primary/40 text-primary">{post.tag}</Badge>
              <h2 className="mt-4 text-xl font-semibold">{post.title}</h2>
              <p className="mt-3 flex-1 text-sm text-muted-foreground">{post.text}</p>
              <Button variant="ghost" className="mt-4 justify-start px-0 text-primary">Read note <ArrowRight className="h-4 w-4" /></Button>
            </Card>
          ))}
        </div>
      </section>
      <LongForm md={longMd} />
    </main>
  );
}

function Header() {
  return <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between"><Logo /><Button asChild className="gradient-primary text-primary-foreground"><Link to="/auth">Start Trading</Link></Button></div></header>;
}