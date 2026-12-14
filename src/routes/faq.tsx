import { createFileRoute, Link } from "@tanstack/react-router";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { RISK_NOTE, SITE, SITE_FAQS } from "@/content/learn";

const TITLE = "VietAi FAQ — Answers About AI Trading, Wallets, Mining & Gold";
const DESC = "Direct answers about what VietAi is, how it works, AI trading bots, crypto wallets, gold mining products, verification and risks.";

export const Route = createFileRoute("/faq")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESC },
      { property: "og:type", content: "website" },
      { property: "og:url", content: `${SITE}/faq` },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: `${SITE}/faq` }],
    scripts: [{ type: "application/ld+json", children: JSON.stringify({
      "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: SITE_FAQS.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    }) }],
  }),
  component: FaqPage,
});

function FaqPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-4xl font-bold md:text-5xl">Frequently Asked Questions</h1>
        <p className="mt-4 text-lg text-muted-foreground">Clear answers about VietAi. For in-depth guides visit the <Link to="/learn" className="text-primary underline">Learning Center</Link>.</p>
        {SITE_FAQS.map((f) => (
          <div key={f.q} className="mt-8 border-t border-border pt-6">
            <h2 className="text-xl font-semibold">{f.q}</h2>
            <p className="mt-2 leading-relaxed text-muted-foreground">{f.a}</p>
          </div>
        ))}
        <p className="mt-12 text-xs text-muted-foreground">{RISK_NOTE}</p>
      </main>
      <PublicFooter />
    </div>
  );
}
