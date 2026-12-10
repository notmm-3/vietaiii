import { createFileRoute } from "@tanstack/react-router";
import { HomeLanding } from "@/components/home-landing";

export const Route = createFileRoute("/")({
  head: () => {
    const url = "https://vietai.dev";
    return {
      meta: [
        { title: "VietAi — Global Stock Market Investment & Market Intelligence" },
        { name: "description", content: "Explore global stock markets, US and international equities, AI-powered market analysis, portfolio insights and digital financial services on VietAi." },
        { name: "keywords", content: "crypto trading, AI trading bots, copy trading, premium signals, crypto mining, bitcoin, ethereum, VIET AI" },
        { name: "author", content: "VIET AI" },
        { name: "robots", content: "index, follow" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: "VietAi — Global Stock Market Investment & Market Intelligence" },
        { name: "twitter:description", content: "Invest in global markets with market research, portfolio insights and modern investment technology." },
        { property: "og:title", content: "VietAi — Global Stock Market Investment & Market Intelligence" },
        { property: "og:description", content: "Invest in global markets with market research, portfolio insights and modern investment technology." },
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


