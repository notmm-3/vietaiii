import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import aboutMd from "@/content/about.md?raw";

const TITLE = "About VietAi – AI Trading Platform for Crypto, Forex & Digital Investments";
const DESCRIPTION =
  "Learn about VietAi: an AI-powered platform for crypto and forex trading, trading bots, copy trading, cloud mining, gold products and premium signals.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "keywords", content: "AI trading platform, crypto trading, automated trading, investment platform" },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://www.vietai.dev/about" }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: "VietAi",
          url: "https://www.vietai.dev",
          description: DESCRIPTION,
          sameAs: ["https://www.vietai.dev"],
        }),
      },
    ],
  }),
  component: AboutPage,
});


type Block = { kind: "h1" | "h2" | "h3" | "p"; text: string; id?: string };
const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const BLOCKS: Block[] = aboutMd.split(/\n\s*\n/).map((raw) => raw.trim()).filter(Boolean).map((b) => {
  const m = b.match(/^(#{1,3})\s+(.*)$/);
  if (!m) return { kind: "p", text: b.replace(/\n/g, " ") };
  const kind = (["h1", "h2", "h3"] as const)[m[1].length - 1];
  return { kind, text: m[2], id: slug(m[2]) };
});
const TOC = BLOCKS.filter((b) => b.kind === "h2");

function AboutPage() {
  const [h1, ...rest] = BLOCKS;
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-16 md:px-8 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block">
          <nav className="sticky top-6 rounded-xl border border-border bg-card p-4 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
            <ul className="space-y-2">
              {TOC.map((t) => (
                <li key={t.id}><a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">{t.text}</a></li>
              ))}
            </ul>
          </nav>
        </aside>
        <article className="min-w-0">
          <h1 className="font-[Space_Grotesk] text-4xl font-bold md:text-5xl">{h1.text}</h1>
          {rest.map((b, i) => {
            if (b.kind === "h2") return <h2 key={i} id={b.id} className="mt-14 scroll-mt-6 border-t border-border pt-10 font-[Space_Grotesk] text-2xl font-bold md:text-3xl">{b.text}</h2>;
            if (b.kind === "h3") return <h3 key={i} id={b.id} className="mt-8 text-xl font-semibold text-primary">{b.text}</h3>;
            return <p key={i} className="mt-4 leading-relaxed text-muted-foreground">{b.text}</p>;
          })}
          <Card className="glass-card mt-14 gradient-primary p-8 text-center text-primary-foreground">
            <h2 className="font-[Space_Grotesk] text-2xl font-bold">Start trading with VietAi</h2>
            <p className="mx-auto mt-2 max-w-xl opacity-90">Create a free account and explore AI bots, copy trading, mining and premium signals.</p>
            <Button asChild size="lg" className="mt-6 bg-background text-foreground hover:bg-background/90">
              <Link to="/auth" search={{ mode: "register" }}>Create Free Account</Link>
            </Button>
          </Card>
        </article>
      </div>
    </main>
  );
}

function Header() {
  return (
    <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between">
        <Logo />
        <Button asChild className="gradient-primary text-primary-foreground"><Link to="/auth">Open Dashboard</Link></Button>
      </div>
    </header>
  );
}
