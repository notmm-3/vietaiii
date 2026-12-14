import { createFileRoute, Link } from "@tanstack/react-router";
import aboutMd from "@/content/about.md?raw";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { Button } from "@/components/ui/button";

const TITLE = "About VIET AI — Global Trading & AI Investment Platform";
const DESCRIPTION =
  "Learn about VIET AI: our trading workspace, AI trading bots, verified copy trading, crypto vaults, cloud & gold mining, and market research.";

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { name: "keywords", content: "crypto trading platform, AI trading bots, copy trading, crypto vault, VIET AI" },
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
          name: "VIET AI",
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
const BLOCKS: Block[] = aboutMd
  .split(/\n\s*\n/)
  .map((raw) => raw.trim())
  .filter(Boolean)
  .map((b) => {
    const m = b.match(/^(#{1,3})\s+(.*)$/);
    if (!m) return { kind: "p", text: b.replace(/\n/g, " ") };
    const kind = (["h1", "h2", "h3"] as const)[m[1].length - 1];
    return { kind, text: m[2], id: slug(m[2]) };
  });
const TOC = BLOCKS.filter((b) => b.kind === "h2");

function AboutPage() {
  const [h1, ...rest] = BLOCKS;
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto grid w-full max-w-7xl flex-1 gap-10 px-4 py-12 sm:px-6 md:grid-cols-[240px_1fr] lg:px-8">
        <aside className="hidden md:block">
          <nav className="sticky top-24 rounded-xl border border-border/60 bg-card/50 p-4 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Contents
            </p>
            <ul className="space-y-2 text-xs">
              {TOC.map((t) => (
                <li key={t.id}>
                  <a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">
                    {t.text}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <article className="min-w-0 space-y-6">
          <div className="rounded-xl border border-border/60 bg-card/40 p-6 sm:p-10">
            <h1 className="font-[Space_Grotesk] text-3xl font-bold sm:text-4xl">
              {h1?.text || "About VIET AI"}
            </h1>
            {rest.map((b, i) => {
              if (b.kind === "h2")
                return (
                  <h2
                    key={i}
                    id={b.id}
                    className="mt-8 scroll-mt-24 border-t border-border/50 pt-6 font-[Space_Grotesk] text-2xl font-bold"
                  >
                    {b.text}
                  </h2>
                );
              if (b.kind === "h3")
                return (
                  <h3 key={i} id={b.id} className="mt-5 text-lg font-semibold text-primary">
                    {b.text}
                  </h3>
                );
              return (
                <p key={i} className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
                  {b.text}
                </p>
              );
            })}

            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-primary/30 bg-primary/10 p-6">
              <div>
                <h2 className="font-[Space_Grotesk] text-xl font-bold">
                  Explore VIET AI Platform
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Open an account to access trading tools, AI bots, copy trading, and market analytics.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild className="gradient-primary text-primary-foreground whitespace-nowrap">
                  <Link to="/auth" search={{ mode: "register" }}>Create Account</Link>
                </Button>
                <Button asChild variant="outline" className="whitespace-nowrap">
                  <Link to="/learn">Learning Center</Link>
                </Button>
              </div>
            </div>
          </div>
        </article>
      </main>
      <PublicFooter />
    </div>
  );
}
