import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, Mail, MapPin, Send } from "lucide-react";
import { getLiveFinancialFeed } from "@/lib/financial-feed.functions";
import type { MarketFeedSnapshot } from "@/lib/financial-feed.types";
import { notifyAdminServer } from "@/lib/notify.functions";
import {
  NewsletterSignupCard,
  PublicationFooter,
  PublicationHeader,
} from "@/components/publication-chrome";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact & Press — VIET AI Financial Media" },
      {
        name: "description",
        content:
          "Contact the VIET AI editorial desk, advertising partnerships, subscriber support, or platform operations team.",
      },
    ],
  }),
  component: ContactPage,
});

function ContactPage() {
  const [feed, setFeed] = useState<MarketFeedSnapshot | null>(null);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [subject, setSubject] = useState("Editorial & Subscriber Inquiry");
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    void getLiveFinancialFeed({})
      .then(setFeed)
      .catch(() => undefined);
  }, []);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    if (!name.trim() || !email.trim() || !message.trim()) {
      setErrorMsg("Please complete your name, email address, and message.");
      return;
    }
    setSending(true);
    try {
      await notifyAdminServer({
        data: {
          category: "support",
          title: `Contact Desk Inquiry: ${subject}`,
          summary: `${name.trim()} (${email.trim()}) submitted a website contact inquiry.`,
          details: [
            { label: "Name", value: name.trim() },
            { label: "Email", value: email.trim() },
            { label: "Topic", value: subject },
            { label: "Message", value: message.trim().slice(0, 600) },
          ],
        },
      });
      setSent(true);
      setMessage("");
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Could not send message right now.",
      );
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="editorial-pub min-h-screen flex flex-col">
      <PublicationHeader
        quotes={feed?.quotes ?? []}
        cryptoGlobal={feed?.cryptoGlobal ?? null}
      />

      <main className="mx-auto w-full max-w-5xl flex-1 space-y-8 px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
        <section className="border-b border-slate-300 pb-5">
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#047857]">
            Editorial, Support &amp; Press Desk
          </p>
          <h1 className="font-editorial mt-1.5 text-3xl font-bold text-[#0f172a] sm:text-4xl">
            Contact VIET AI
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600 sm:text-base">
            Reach our newsroom, newsletter partnerships team, or member operations specialists directly.
          </p>
        </section>

        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-5">
            <div className="rounded-md border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-5 w-5 text-[#1d4ed8]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Direct Email Desks
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Subscriber support, corrections, and account compliance:{" "}
                    <a
                      href="mailto:support@vietai.dev"
                      className="font-semibold text-[#1d4ed8] underline"
                    >
                      support@vietai.dev
                    </a>
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-md border border-slate-200 bg-white p-5">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-5 w-5 text-[#047857]" />
                <div>
                  <h2 className="text-sm font-bold text-[#0f172a]">
                    Coverage Hours
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Global financial news monitoring across US, European, and Asia-Pacific trading sessions, Monday through Sunday.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <section className="rounded-md border border-slate-200 bg-white p-6 lg:col-span-7">
            <h2 className="font-editorial text-xl font-bold text-[#0f172a]">
              Send a Direct Inquiry
            </h2>
            {sent ? (
              <div className="mt-4 flex items-start gap-3 rounded border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-950">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#047857]" />
                <div>
                  <p className="font-semibold">Inquiry received by our team</p>
                  <p className="mt-1 text-xs text-emerald-800">
                    Our editorial and support staff have been alerted and will respond to {email}.
                  </p>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Taylor"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="jordan@company.com"
                      className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Department / Topic
                  </label>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full rounded border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
                  >
                    <option value="Editorial & Subscriber Inquiry">
                      Editorial &amp; Subscriber Inquiry
                    </option>
                    <option value="Press & Partnerships">
                      Press &amp; Partnerships
                    </option>
                    <option value="Platform Account Support">
                      Platform Account Support
                    </option>
                    <option value="Data Correction Request">
                      Data Correction Request
                    </option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">
                    Message *
                  </label>
                  <textarea
                    rows={5}
                    required
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Share your question or feedback..."
                    className="w-full rounded border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1d4ed8] focus:outline-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs font-medium text-[#b91c1c]">{errorMsg}</p>
                )}

                <button
                  type="submit"
                  disabled={sending}
                  className="inline-flex items-center gap-2 rounded bg-[#0f172a] px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  <Send className="h-4 w-4" />
                  {sending ? "Sending..." : "Send Message"}
                </button>
              </form>
            )}
          </section>
        </div>

        <NewsletterSignupCard compact />
      </main>

      <PublicationFooter />
    </div>
  );
}
