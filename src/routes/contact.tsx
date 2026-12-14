import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, Clock, LifeBuoy, Mail, Phone, Send } from "lucide-react";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { getContactInfo } from "@/lib/admin-control.functions";
import { notifyAdminServer } from "@/lib/notify.functions";
import { useStore } from "@/lib/store";
import { toast } from "sonner";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact Support — VIET AI" },
      {
        name: "description",
        content:
          "Contact the VIET AI support desk for account assistance, verification questions, deposits, withdrawals, or technical inquiries.",
      },
      { property: "og:title", content: "Contact Support — VIET AI" },
      {
        property: "og:description",
        content:
          "Reach VIET AI member operations and technical support directly.",
      },
      { property: "og:type", content: "website" },
    ],
    links: [{ rel: "canonical", href: "https://www.vietai.dev/contact" }],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [mounted, setMounted] = useState(false);
  const storeEmail = useStore((s) => s.settings.contactEmail);
  const storePhone = useStore((s) => s.settings.contactPhone);
  const setContactInfo = useStore((s) => s.setContactInfo);
  const sendSupportMessage = useStore((s) => s.sendSupportMessage);
  const user = useStore((s) => s.currentUser());

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Platform Account Support");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    setMounted(true);
    if (user) {
      setName((prev) => prev || user.fullName);
      setEmail((prev) => prev || user.email);
    }
    getContactInfo({})
      .then((cfg) => {
        if (cfg && (cfg.email || cfg.phone)) {
          setContactInfo({ email: cfg.email ?? "", phone: cfg.phone ?? "" });
        }
      })
      .catch(() => undefined);
  }, [setContactInfo, user]);

  const displayEmail = (mounted ? storeEmail?.trim() : "") || "support@vietai.dev";
  const displayPhone = mounted ? storePhone?.trim() || "" : "";

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMsg = message.trim();
    if (!cleanName || !cleanEmail || !cleanMsg) {
      toast.error("Please fill in your name, email address, and message.");
      return;
    }

    setSending(true);
    try {
      const localRes = sendSupportMessage({
        name: cleanName,
        email: cleanEmail,
        subject,
        body: cleanMsg,
        channel: "ticket",
      });
      await notifyAdminServer({
        data: {
          category: "support",
          title: `Contact Desk Inquiry: ${subject}`,
          summary: `${cleanName} (${cleanEmail}) sent a message via the Contact page.`,
          details: [
            { label: "Name", value: cleanName },
            { label: "Email", value: cleanEmail },
            { label: "Topic", value: subject },
            { label: "Message", value: cleanMsg.slice(0, 600) },
          ],
        },
      }).catch(() => undefined);

      if (!localRes.ok) {
        toast.error(localRes.error ?? "Please double-check your details.");
        return;
      }

      setSent(true);
      setMessage("");
      toast.success("Message sent — our support team will reply soon.");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />

      <main className="mx-auto w-full max-w-6xl flex-1 space-y-8 px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <section className="max-w-3xl space-y-3">
          <p className="text-xs font-semibold tracking-wider text-primary">
            Support &amp; Member Desk
          </p>
          <h1 className="font-[Space_Grotesk] text-3xl font-bold tracking-tight sm:text-5xl">
            Contact VIET AI
          </h1>
          <p className="text-base text-muted-foreground sm:text-lg">
            Have questions about your trading account, identity verification, deposits, withdrawals, AI bots, or vaults? Send our team a message directly.
          </p>
        </section>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-5">
            <Card className="glass-card p-5">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Direct Support Email</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Account support, compliance, and security desk:{" "}
                    <a
                      href={`mailto:${displayEmail}`}
                      className="font-semibold text-primary hover:underline"
                    >
                      {displayEmail}
                    </a>
                  </p>
                </div>
              </div>
            </Card>

            {displayPhone && (
              <Card className="glass-card p-5">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                  <div>
                    <h2 className="text-sm font-semibold text-foreground">Support Phone</h2>
                    <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                      <a
                        href={`tel:${displayPhone.replace(/\s+/g, "")}`}
                        className="font-semibold text-primary hover:underline"
                      >
                        {displayPhone}
                      </a>
                    </p>
                  </div>
                </div>
              </Card>
            )}

            <Card className="glass-card p-5">
              <div className="flex items-start gap-3">
                <Clock className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                <div>
                  <h2 className="text-sm font-semibold text-foreground">24/7 Operations Coverage</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Live support agents monitor member requests across US, European, and Asia-Pacific market sessions every day.
                  </p>
                </div>
              </div>
            </Card>

            <Card className="glass-card p-5">
              <div className="flex items-start gap-3">
                <LifeBuoy className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Quick Self-Service</h2>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Browse step-by-step guides in the{" "}
                    <Link to="/help" className="text-primary hover:underline">
                      Help Center
                    </Link>{" "}
                    or read answers in the{" "}
                    <Link to="/faq" className="text-primary hover:underline">
                      FAQ
                    </Link>
                    .
                  </p>
                </div>
              </div>
            </Card>
          </div>

          <Card className="glass-card p-6 sm:p-8 lg:col-span-7">
            <h2 className="font-[Space_Grotesk] text-xl font-bold">Send a Support Message</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Replies are delivered in your dashboard Support Center and sent to your email.
            </p>

            {sent ? (
              <div className="mt-6 space-y-4 rounded-xl border border-success/40 bg-success/10 p-5">
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-success" />
                  <div>
                    <p className="font-semibold text-foreground">Support ticket received</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      Our support specialists have received your message and will reply to {email}.
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSent(false)}
                >
                  Send Another Inquiry
                </Button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-5 space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-name">Full Name</Label>
                    <Input
                      id="contact-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Taylor"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="contact-email">Email Address</Label>
                    <Input
                      id="contact-email"
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-topic">Topic</Label>
                  <select
                    id="contact-topic"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="flex h-9 w-full rounded-md border border-input bg-background px-3 py-1 text-sm text-foreground shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  >
                    <option value="Platform Account Support">Platform Account Support</option>
                    <option value="Deposits & Withdrawals">Deposits &amp; Withdrawals</option>
                    <option value="KYC & Identity Verification">KYC &amp; Identity Verification</option>
                    <option value="AI Bots, Copy Trading & Mining">AI Bots, Copy Trading &amp; Mining</option>
                    <option value="Partnerships & Institutional Inquiries">Partnerships &amp; Institutional Inquiries</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="contact-message">Message</Label>
                  <Textarea
                    id="contact-message"
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Describe how our team can help you..."
                  />
                </div>

                <Button
                  type="submit"
                  loading={sending}
                  className="gradient-primary text-primary-foreground whitespace-nowrap"
                >
                  <Send className="mr-1.5 h-4 w-4" />
                  {sending ? "Sending..." : "Send Message"}
                </Button>
              </form>
            )}
          </Card>
        </div>
      </main>

      <PublicFooter />
    </div>
  );
}
