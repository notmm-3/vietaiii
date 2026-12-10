import { createFileRoute, Link } from "@tanstack/react-router";
import { LongForm } from "@/components/long-form";
import longMd from "@/content/pages/careers.md?raw";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";
import { BriefcaseBusiness, Code2, Headphones, Shield } from "lucide-react";

export const Route = createFileRoute("/careers")({
  head: () => ({ meta: [
    { title: "Careers at VietAi — VietAi" },
    { name: "description", content: "Career areas, work environment, application process and FAQs for working at VietAi in financial technology." },
    { property: "og:title", content: "Careers at VietAi — VietAi" },
    { property: "og:description", content: "Career areas, work environment, application process and FAQs for working at VietAi in financial technology." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://www.vietai.dev/careers" }] }),
  component: CareersPage,
});

function CareersPage() {
  return (
    <main className="min-h-screen bg-background">
      <Header />
      <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">Careers at VietAi — Explore Opportunities in Financial Technology</h1>
        <p className="mt-5 max-w-3xl text-lg text-muted-foreground">We are building a trading platform for automation-first investors, with roles across product, engineering, market operations and customer success.</p>
        <div className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Code2, title: "Frontend Engineering", text: "Build dashboards, trading workflows and responsive app experiences." },
            { icon: Shield, title: "Risk & Compliance", text: "Design safer account controls, verification and transaction processes." },
            { icon: BriefcaseBusiness, title: "Trading Operations", text: "Manage products, signal plans, bot catalogs and trader programs." },
            { icon: Headphones, title: "Client Support", text: "Help users navigate deposits, withdrawals, accounts and platform tools." },
          ].map((role) => (
            <Card key={role.title} className="glass-card p-6">
              <role.icon className="h-6 w-6 text-primary" />
              <h2 className="mt-4 text-lg font-semibold">{role.title}</h2>
              <p className="mt-2 text-sm text-muted-foreground">{role.text}</p>
            </Card>
          ))}
        </div>
      </section>
      <LongForm md={longMd} />
    </main>
  );
}

function Header() {
  return <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8"><div className="mx-auto flex max-w-7xl items-center justify-between"><Logo /><Button asChild className="gradient-primary text-primary-foreground"><Link to="/help">Contact Support</Link></Button></div></header>;
}