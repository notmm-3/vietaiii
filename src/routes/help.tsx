import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { LongForm } from "@/components/long-form";
import longMd from "@/content/pages/help.md?raw";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { useStore } from "@/lib/store";
import { getContactInfo } from "@/lib/admin-control.functions";
import { notifyAdminServer } from "@/lib/notify.functions";
import { LifeBuoy, Mail, MessageSquare, Phone, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/help")({
  head: () => ({ meta: [
    { title: "VietAi Help Center — VietAi" },
    { name: "description", content: "Step-by-step help for VietAi accounts, verification, deposits, withdrawals, Crypto Vault, products, security and troubleshooting." },
    { property: "og:title", content: "VietAi Help Center — VietAi" },
    { property: "og:description", content: "Step-by-step help for VietAi accounts, verification, deposits, withdrawals, Crypto Vault, products, security and troubleshooting." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://www.vietai.dev/help" }] }),
  component: HelpPage,
});

function HelpPage() {
  const [mounted, setMounted] = useState(false);
  const storeEmail = useStore((s) => s.settings.contactEmail);
  const storePhone = useStore((s) => s.settings.contactPhone);
  const setContactInfo = useStore((s) => s.setContactInfo);
  const sendSupportMessage = useStore((s) => s.sendSupportMessage);
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    setMounted(true);
    getContactInfo({})
      .then((cfg) => {
        if (cfg && (cfg.email || cfg.phone)) {
          setContactInfo({ email: cfg.email ?? "", phone: cfg.phone ?? "" });
        }
      })
      .catch(() => {});
  }, [setContactInfo]);

  const displayEmail = (mounted ? storeEmail?.trim() : "") || "support@vietai.dev";
  const displayPhone = mounted ? storePhone?.trim() || "" : "";

  const handleSubmit = () => {
    const r = sendSupportMessage({
      subject: "Help Center Request",
      body: message,
      email,
      channel: "ticket",
    });
    if (!r.ok) {
      toast.error(r.error ?? "Unable to send request");
      return;
    }
    void notifyAdminServer({
      data: {
        category: "support",
        title: "Help Center Support Request",
        summary: `${email.trim()} submitted a Help Center inquiry.`,
        details: [
          { label: "Email", value: email.trim() },
          { label: "Message", value: message.trim().slice(0, 600) },
        ],
      },
    }).catch(() => undefined);
    toast.success("Support request sent — our team will reply soon.");
    setMessage("");
  };

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-7xl px-4 py-16 md:px-8">
          <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">VietAi Help Center — Support, Guides and Frequently Asked Questions</h1>
          <p className="mt-5 max-w-3xl text-lg text-muted-foreground">Get help with sign in, dashboards, deposits, withdrawals, AI bots, copy trading and premium signals.</p>
          <div className="mt-6 flex flex-wrap items-center gap-3 text-sm">
            <a href={`mailto:${displayEmail}`} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-3.5 py-2 text-muted-foreground transition hover:border-primary/40 hover:text-foreground">
              <Mail className="h-4 w-4 text-primary" />
              <span>{displayEmail}</span>
            </a>
            {displayPhone && (
              <a href={`tel:${displayPhone.replace(/\s+/g, "")}`} className="inline-flex items-center gap-2 rounded-lg border border-border/60 bg-card/50 px-3.5 py-2 text-muted-foreground transition hover:border-primary/40 hover:text-foreground">
                <Phone className="h-4 w-4 text-primary" />
                <span>{displayPhone}</span>
              </a>
            )}
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {[
              { icon: LifeBuoy, title: "Dashboard access", text: "Sign in with your registered email and password to reach your dashboard. Contact support if you cannot access your account." },
              { icon: ShieldCheck, title: "Account security", text: "Support covers verification, password guidance and account status checks." },
              { icon: Mail, title: "Trading help", text: "Ask about live markets, bot activations, signal plans, copy trading or wallet requests." },
            ].map((item) => (
              <Card key={item.title} className="glass-card p-6">
                <item.icon className="h-6 w-6 text-primary" />
                <h2 className="mt-4 text-lg font-semibold">{item.title}</h2>
                <p className="mt-2 text-sm text-muted-foreground">{item.text}</p>
              </Card>
            ))}
          </div>
          <Card className="glass-card mt-8 max-w-2xl p-6">
            <div className="mb-4 flex items-center gap-2 font-semibold"><MessageSquare className="h-5 w-5 text-primary" /> Send a support request</div>
            <div className="space-y-3">
              <div><Label>Email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div>
              <div><Label>Message</Label><Textarea rows={5} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Tell us what you need help with" /></div>
              <Button className="gradient-primary text-primary-foreground whitespace-nowrap shrink-0" onClick={handleSubmit}>Submit Request</Button>
            </div>
          </Card>
        </section>
        <LongForm md={longMd} />
      </main>
      <PublicFooter />
    </div>
  );
}