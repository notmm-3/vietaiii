import { createFileRoute } from "@tanstack/react-router";
import { Card } from "@/components/ui/card";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { Building2, Globe2, ShieldCheck, TrendingUp } from "lucide-react";

export const Route = createFileRoute("/company")({
  head: () => ({ meta: [
    { title: "Company — VIET AI" },
    { name: "description", content: "Learn about VIET AI, the crypto trading platform combining automation, market intelligence and investor support." },
    { property: "og:title", content: "Company — VIET AI" },
    { property: "og:description", content: "Meet the company behind VIET AI's trading platform." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: CompanyPage,
});

function CompanyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-16 md:px-8">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs text-primary">COMPANY</div>
          <h1 className="mt-4 font-[Space_Grotesk] text-4xl font-bold md:text-6xl">Building a smarter trading network.</h1>
          <p className="mt-5 text-lg text-muted-foreground">VIET AI combines live market data, automated trading tools, expert copy trading and premium signal intelligence in one secure fintech workspace.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Globe2, label: "Global reach", text: "Markets, assets and traders across crypto, forex and indices." },
            { icon: ShieldCheck, label: "Security first", text: "Account controls, verification flows and protected trading access." },
            { icon: TrendingUp, label: "Performance tools", text: "Dashboards, charts and portfolio tracking for active investors." },
            { icon: Building2, label: "Operator control", text: "Admin tools for users, wallets, bots, signals and notifications." },
          ].map((item) => (
            <Card key={item.label} className="glass-card p-6">
              <item.icon className="h-6 w-6 text-primary" />
              <h2 className="mt-4 text-lg font-semibold">{item.label}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
            </Card>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}