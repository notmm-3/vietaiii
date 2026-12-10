import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { useStore } from "@/lib/store";
import { getContactInfo } from "@/lib/admin-control.functions";
import { toast } from "sonner";
import { LifeBuoy, Mail, MessageSquare, Phone } from "lucide-react";

export const Route = createFileRoute("/_authenticated/support")({
  head: () => ({ meta: [
    { title: "Support Center — VIET AI" },
    { name: "description", content: "Email the VIET AI support team and track replies to your tickets." },
    { property: "og:title", content: "Support — VIET AI" },
    { property: "og:description", content: "Contact VIET AI support and get answers fast." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

function Page() {
  const user = useStore((s) => s.currentUser());
  const send = useStore((s) => s.sendSupportMessage);
  const messages = useStore((s) => s.supportMessages);
  const contactEmail = useStore((s) => s.settings.contactEmail);
  const contactPhone = useStore((s) => s.settings.contactPhone);
  const setContactInfo = useStore((s) => s.setContactInfo);
  const [name, setName] = useState(user?.fullName ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [subject, setSubject] = useState("");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    getContactInfo({})
      .then((cfg) => {
        if (cfg && (cfg.email || cfg.phone)) {
          setContactInfo({ email: cfg.email ?? "", phone: cfg.phone ?? "" });
        }
      })
      .catch(() => {});
  }, [setContactInfo]);

  const displayEmail = contactEmail?.trim() || "support@vietai.dev";
  const displayPhone = contactPhone?.trim() || "";
  const mine = messages.filter((m) => m.userId === user?.id || m.email === email);

  return (
    <div className="space-y-6 max-w-3xl">
      <div><h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Support Center</h1><p className="text-sm text-muted-foreground">We're here 24/7 to help.</p></div>
      <div className={`grid gap-4 sm:grid-cols-2 ${displayPhone ? "lg:grid-cols-4" : "md:grid-cols-3"}`}>
        <Card className="glass-card p-5"><LifeBuoy className="h-5 w-5 text-primary" /><div className="mt-2 font-semibold">Live Chat</div><div className="text-xs text-muted-foreground">Use the chat bubble, bottom-right</div></Card>
        <Card className="glass-card p-5">
          <Mail className="h-5 w-5 text-primary" />
          <div className="mt-2 font-semibold">Email</div>
          <a href={`mailto:${displayEmail}`} className="mt-0.5 block break-all text-xs text-muted-foreground hover:text-primary">{displayEmail}</a>
        </Card>
        {displayPhone && (
          <Card className="glass-card p-5">
            <Phone className="h-5 w-5 text-primary" />
            <div className="mt-2 font-semibold">Phone</div>
            <a href={`tel:${displayPhone.replace(/\s+/g, "")}`} className="mt-0.5 block text-xs text-muted-foreground hover:text-primary">{displayPhone}</a>
          </Card>
        )}
        <Card className="glass-card p-5"><MessageSquare className="h-5 w-5 text-primary" /><div className="mt-2 font-semibold">Ticket</div><div className="text-xs text-muted-foreground">Replies arrive in your notifications</div></Card>
      </div>

      <Card className="glass-card p-6 space-y-3">
        <div className="font-semibold">Email the support team</div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div><Label>Your name</Label><Input value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><Label>Your email</Label><Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></div>
        </div>
        <div><Label>Subject</Label><Input value={subject} onChange={(e) => setSubject(e.target.value)} /></div>
        <div><Label>Message</Label><Textarea rows={5} value={msg} onChange={(e) => setMsg(e.target.value)} /></div>
        <Button
          className="gradient-primary text-primary-foreground"
          onClick={() => {
            const r = send({ subject, body: msg, name, email, channel: "ticket" });
            if (!r.ok) { toast.error(r.error!); return; }
            toast.success("Message sent to our support team");
            setSubject(""); setMsg("");
          }}
        >
          Send message
        </Button>
      </Card>

      {mine.length > 0 && (
        <Card className="glass-card p-6">
          <div className="mb-3 font-semibold">Your messages</div>
          <div className="space-y-3">
            {mine.map((m) => (
              <div key={m.id} className="rounded-lg border border-border/50 p-3 text-sm">
                <div className="flex items-center justify-between gap-2">
                  <div className="font-medium">{m.subject}</div>
                  <Badge variant="outline" className={m.status === "answered" ? "text-success" : "text-warning"}>{m.status}</Badge>
                </div>
                <div className="mt-1 text-muted-foreground">{m.body}</div>
                {m.reply && <div className="mt-2 rounded-md bg-muted/50 p-2"><span className="font-medium">Support:</span> {m.reply}</div>}
                <div className="mt-1 text-[11px] text-muted-foreground">{new Date(m.createdAt).toLocaleString()} · {m.channel}</div>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
