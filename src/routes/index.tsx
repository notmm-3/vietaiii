import { createFileRoute } from "@tanstack/react-router";
import { HomeLanding } from "@/components/home-landing";

export const Route = createFileRoute("/")({
  head: () => {
    const url = "https://vietai.dev";
    return {
      meta: [
        { title: "VIET AI — Professional Crypto Trading Platform" },
        { name: "description", content: "Trade global markets with confidence. AI bots, copy trading, crypto vaults, cloud & gold mining, and premium signals on VIET AI." },
        { name: "keywords", content: "crypto trading, AI trading bots, copy trading, premium signals, crypto mining, gold mining, bitcoin, ethereum, VIET AI" },
        { name: "author", content: "VIET AI" },
        { name: "robots", content: "index, follow" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "VIET AI — Professional Crypto Trading Platform" },
        { name: "twitter:description", content: "Trade global markets with confidence. AI bots, copy trading, and premium signals." },
        { property: "og:title", content: "VIET AI — Professional Crypto Trading Platform" },
        { property: "og:description", content: "Trade global markets with confidence. AI bots, copy trading, and premium signals." },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { property: "og:site_name", content: "VIET AI" },
      ],
      links: [
        { rel: "canonical", href: url },
        { rel: "preconnect", href: "https://fonts.googleapis.com" },
        { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
        { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Manrope:wght@500;600;700;800&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@400;500;600&display=swap" },
      ],
      scripts: [
        {
          type: "application/ld+json",
          innerHTML: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "VIET AI",
            url,
            description: "Modern crypto trading and investment platform with AI bots, copy trading, and premium signals.",
            sameAs: ["https://twitter.com/vietai"],
          }),
        },
      ],
    };
  },
  component: HomeLanding,
});


