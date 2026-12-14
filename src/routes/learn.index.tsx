import { createFileRoute, Link } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { ARTICLES, RISK_NOTE, SITE } from "@/content/learn";

const TITLE = "VietAi Learning Center — AI Trading, Crypto, Mining & Gold Guides";
const DESC = "Free guides on AI trading, algorithmic trading, copy trading, forex, crypto wallets, receiving USDT, cloud mining and gold investment from VietAi.";

export const Route = createFileRoute("/learn/")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/learn` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE}/learn` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "CollectionPage", name: TITLE, url: `${SITE}/learn`,
      hasPart: ARTICLES.map((a) => ({ "@type": "Article", headline: a.title, url: `${SITE}/learn/${a.slug}` })),
    }) }],
  }),
  component: LearnIndex,
});

function LearnIndex() {
  const cats = [...new Set(ARTICLES.map((a) => a.category))];
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-4xl font-bold md:text-5xl">VietAi Learning Center</h1>
        <p className="mt-4 max-w-3xl text-lg text-muted-foreground">Plain-language guides to AI trading, cryptocurrency, wallets, mining and gold — with direct answers, examples and honest risk notes.</p>
        {cats.map((c) => (
          <div key={c} className="mt-12">
            <h2 className="font-[Space_Grotesk] text-2xl font-bold">{c}</h2>
            <div className="mt-4 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {ARTICLES.filter((a) => a.category === c).map((a) => (
                <Link key={a.slug} to="/learn/$slug" params={{ slug: a.slug }}>
                  <Card className="glass-card h-full p-6 transition hover:border-primary/60">
                    <Badge variant="outline" className="border-primary/40 text-primary">{a.category}</Badge>
                    <h3 className="mt-3 text-lg font-semibold">{a.title}</h3>
                    <p className="mt-2 text-sm text-muted-foreground">{a.description}</p>
                  </Card>
                </Link>
              ))}
            </div>
          </div>
        ))}
        <p className="mt-14 text-xs text-muted-foreground">{RISK_NOTE}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
