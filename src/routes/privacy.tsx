import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/public-header";

const TITLE = "Privacy Policy — VIET AI";
const DESCRIPTION =
  "How VIET AI collects, uses, stores and protects your personal data, newsletter preferences, verification documents, and wallet activity.";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://www.vietai.dev/privacy" }],
  }),
  component: PrivacyPage,
});

const SECTIONS: { h: string; p: string[] }[] = [
  { h: "1. Information we collect", p: ["Account data (name, email, phone), newsletter subscription preferences, verification documents and selfies, transaction and wallet activity, device and usage data, and support correspondence."] },
  { h: "2. How we use your data", p: ["To deliver requested financial newsletters, operate your platform account, process deposits and withdrawals, verify identity, prevent fraud, provide customer support, and satisfy legal obligations."] },
  { h: "3. Email subscriptions & consent", p: ["Newsletter subscriptions require explicit email consent. Every edition includes a working one-click unsubscribe link and topic preference controls."] },
  { h: "4. Legal bases", p: ["We process data to perform our contract with you, comply with anti-money-laundering obligations, and pursue our legitimate interest in platform and reader security."] },
  { h: "5. Sharing", p: ["We share data only with essential service providers (hosting, email delivery, payment processing, verification, analytics) and authorities when legally required. We never sell personal data."] },
  { h: "6. Security", p: ["Data is protected with encryption in transit and at rest, cold-storage protection for digital assets, access controls, and multi-layer authentication."] },
  { h: "7. Retention", p: ["Account and transaction records are retained as long as your account is active and as required by applicable regulations."] },
  { h: "8. Your rights", p: ["You may request access, correction, deletion, portability, or restriction of your data at any time by contacting support@vietai.dev."] },
  { h: "9. Cookies", p: ["We use essential storage and cookies to preserve sign-in sessions and reader preferences."] },
  { h: "10. Contact", p: ["Privacy questions can be sent to support@vietai.dev."] },
];

function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <section className="mx-auto w-full max-w-4xl px-4 py-14 md:px-8">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">Privacy Policy</h1>
        <p className="mt-2 text-xs text-muted-foreground">Last updated {new Date().getFullYear()}</p>
        <div className="mt-8 space-y-6 border-t border-border/50 pt-8">
          {SECTIONS.map((s) => (
            <section key={s.h}>
              <h2 className="text-lg font-semibold">{s.h}</h2>
              {s.p.map((t) => (
                <p key={t} className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                  {t}
                </p>
              ))}
            </section>
          ))}
        </div>
      </section>
    </main>
  );
}
