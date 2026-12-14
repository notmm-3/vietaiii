import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

const TITLE = "Privacy Policy — VIET AI";
const DESCRIPTION =
  "How VIET AI collects, uses, stores and protects your personal data, verification documents, and wallet activity.";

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
  { h: "1. Information we collect", p: ["Account registration details (name, email, phone), identity verification documents and selfies, deposit, withdrawal, and wallet activity, device and session logs, and support correspondence."] },
  { h: "2. How we use your data", p: ["To operate your VIET AI account, execute trades and service activations, process deposits and withdrawals, verify identity, prevent fraud, send important account alerts and market briefings, and provide customer support."] },
  { h: "3. Email notices & preferences", p: ["Transactional notifications keep you informed of account activity, verification, and security events. Informational market emails include one-click opt-out controls."] },
  { h: "4. Legal bases", p: ["We process personal information to perform our platform agreement with you, satisfy anti-money-laundering and KYC obligations, and maintain platform security."] },
  { h: "5. Sharing", p: ["We share data only with essential infrastructure, email delivery, payment processing, and identity verification providers, or authorities when legally required. We never sell personal data."] },
  { h: "6. Security", p: ["Information is protected with encryption in transit and at rest, role-restricted administrative controls, digital asset custody safeguards, and account authentication checks."] },
  { h: "7. Retention", p: ["Account and transaction records are retained while your account remains active and as required to comply with financial and regulatory record-keeping duties."] },
  { h: "8. Your rights", p: ["You may request access, correction, export, deletion, or restriction of your personal data at any time by contacting support@vietai.dev."] },
  { h: "9. Cookies & local storage", p: ["We use essential browser storage and cookies to preserve sign-in sessions, display currency preferences, and light/dark theme settings."] },
  { h: "10. Contact", p: ["Questions regarding this Privacy Policy may be sent to support@vietai.dev."] },
];

function PrivacyPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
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
      </main>
      <PublicFooter />
    </div>
  );
}
