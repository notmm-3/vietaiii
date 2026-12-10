import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

const TITLE = "Privacy Policy — VietAi";
const DESCRIPTION =
  "How VietAi collects, uses, stores and protects your personal data, including verification documents, wallet activity and support conversations.";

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
  { h: "1. Information we collect", p: ["Account data (name, email, phone), verification documents and selfies, transaction and wallet activity, device and usage data, and the content of support tickets or live-chat conversations."] },
  { h: "2. How we use your data", p: ["To operate your account, process deposits and withdrawals, verify identity, prevent fraud, provide customer support, improve the platform, and meet legal or regulatory obligations."] },
  { h: "3. Legal bases", p: ["We process data to perform our contract with you, to comply with legal obligations such as anti-money-laundering rules, and for our legitimate interest in keeping the platform secure."] },
  { h: "4. Sharing", p: ["We share data only with service providers who help us run the platform (hosting, payment processing, identity verification, analytics) and with authorities where legally required. We never sell personal data."] },
  { h: "5. Security", p: ["Data is protected with encryption in transit and at rest, cold-storage protection for digital assets, access controls and multi-layer authentication. No system is completely risk-free, so keep your credentials private."] },
  { h: "6. Retention", p: ["Account and transaction records are retained for as long as your account is active and for the period required by financial regulations afterwards. Verification documents are deleted once retention obligations end."] },
  { h: "7. Your rights", p: ["Depending on your jurisdiction you may request access, correction, deletion, portability or restriction of your data, and may object to certain processing. Contact support@vietai.dev to exercise these rights."] },
  { h: "8. Cookies", p: ["We use essential cookies and local storage to keep you signed in and remember preferences such as theme. Analytics cookies help us understand feature usage."] },
  { h: "9. Changes", p: ["We may update this policy; material changes will be announced in-app or by email."] },
  { h: "10. Contact", p: ["Privacy questions can be sent to support@vietai.dev."] },
];

function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Logo />
          <Button asChild variant="outline"><Link to="/terms">Terms &amp; Conditions</Link></Button>
        </div>
      </header>
      <article className="mx-auto w-full max-w-7xl px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-4xl font-bold">Privacy Policy</h1>
        <p className="mt-3 text-sm text-muted-foreground">Last updated {new Date().getFullYear()}</p>
        {SECTIONS.map((s) => (
          <section key={s.h} className="mt-8">
            <h2 className="text-xl font-semibold">{s.h}</h2>
            {s.p.map((t) => <p key={t} className="mt-2 text-sm leading-6 text-muted-foreground">{t}</p>)}
          </section>
        ))}
      </article>
    </main>
  );
}
