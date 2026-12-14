import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { ARTICLES, RISK_NOTE, SITE } from "@/content/learn";

export const Route = createFileRoute("/learn/$slug")({
  loader: ({ params }) => {
    const article = ARTICLES.find((a) => a.slug === params.slug);
    if (!article) throw notFound();
    return article;
  },
  head: ({ loaderData: a, params }) => {
    if (!a) return { meta: [{ title: "Article not found — VietAi" }, { name: "robots", content: "noindex" }] };
    const url = `${SITE}/learn/${params.slug}`;
    return {
      meta: [
        { title: `${a.title} | VietAi` },
        { name: "description", content: a.description },
        { property: "og:title", content: a.title },
        { property: "og:description", content: a.description },
        { property: "og:type", content: "article" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "Article", headline: a.title, description: a.description,
          datePublished: a.published, dateModified: a.published, url,
          author: { "@type": "Organization", name: "VietAi" }, publisher: { "@type": "Organization", name: "VietAi", url: SITE },
        }) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "FAQPage",
          mainEntity: a.faqs.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
        }) },
        { type: "application/ld+json", children: JSON.stringify({
          "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
            { "@type": "ListItem", position: 1, name: "Home", item: SITE },
            { "@type": "ListItem", position: 2, name: "Learning Center", item: `${SITE}/learn` },
            { "@type": "ListItem", position: 3, name: a.title, item: url },
          ],
        }) },
      ],
    };
  },
  component: ArticlePage,
});

function ArticlePage() {
  const a = Route.useLoaderData();
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <article className="mx-auto w-full max-w-4xl px-4 py-16 md:px-8">
          <nav className="text-sm text-muted-foreground"><Link to="/learn" className="hover:text-primary">Learning Center</Link> / {a.category}</nav>
          <h1 className="mt-4 font-[Space_Grotesk] text-3xl font-bold md:text-5xl">{a.title}</h1>
          <p className="mt-2 text-xs text-muted-foreground">Published {a.published} · VietAi Editorial Team</p>
          <Card className="glass-card mt-8 border-primary/40 p-6">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">Short answer</p>
            <p className="mt-2 text-lg">{a.answer}</p>
          </Card>
          {a.sections.map((s) => (
            <section key={s.h}>
              <h2 className="mt-12 font-[Space_Grotesk] text-2xl font-bold">{s.h}</h2>
              {s.p.map((p) => <p key={p} className="mt-4 leading-relaxed text-muted-foreground">{p}</p>)}
            </section>
          ))}
          <h2 className="mt-12 font-[Space_Grotesk] text-2xl font-bold">Frequently asked questions</h2>
          {a.faqs.map((f) => (
            <div key={f.q} className="mt-5">
              <h3 className="font-semibold">{f.q}</h3>
              <p className="mt-1 text-muted-foreground">{f.a}</p>
            </div>
          ))}
          <h2 className="mt-12 font-[Space_Grotesk] text-xl font-bold">Related</h2>
          <ul className="mt-3 flex flex-wrap gap-3">
            {a.related.map((r) => (
              <li key={r.to}><a href={r.to} className="inline-block rounded-md border border-border px-3 py-1.5 text-sm hover:border-primary hover:text-primary">{r.label}</a></li>
            ))}
          </ul>
          <p className="mt-12 rounded-md border border-border bg-card p-4 text-xs text-muted-foreground"><strong>Risk disclosure:</strong> {RISK_NOTE}</p>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
