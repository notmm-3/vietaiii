import { createFileRoute, Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/logo";

const TITLE = "Terms & Conditions — VietAi";
const DESCRIPTION =
  "Read the VietAi terms and conditions covering account eligibility, trading risk, deposits, withdrawals, fees and acceptable use of the platform.";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://www.vietai.dev/terms" }],
  }),
  component: TermsPage,
});

const SECTIONS: { h: string; p: string[] }[] = [
  { h: "1. Acceptance of terms", p: ["By creating an account or using VietAi you agree to these Terms & Conditions. If you do not agree, do not use the platform."] },
  { h: "2. Eligibility", p: ["You must be at least 18 years old and legally able to enter contracts in your jurisdiction. You are responsible for confirming that trading and digital-asset investing are permitted where you live."] },
  { h: "3. Accounts and verification", p: ["Accounts are personal and non-transferable. You must provide accurate registration details and keep credentials confidential.", "We may request identity verification (KYC) documents before enabling withdrawals or higher limits, and may suspend accounts with incomplete, inconsistent or fraudulent information."] },
  { h: "4. Trading and investment risk", p: ["Trading crypto, forex, indices, metals and stocks carries substantial risk of loss. Automated bots, copy trading, mining contracts and signals do not guarantee profit.", "Past performance and displayed projections are not a promise of future results. Never invest funds you cannot afford to lose."] },
  { h: "5. Deposits, withdrawals and fees", p: ["Deposits must originate from an account or wallet you control. Withdrawals are reviewed before payout and may require verification.", "Applicable transfer, processing and network fees are displayed before you confirm a transaction."] },
  { h: "6. Acceptable use", p: ["You may not use VietAi for money laundering, market manipulation, fraud, unauthorised automation, scraping, or any unlawful activity. We may restrict or close accounts that breach these rules."] },
  { h: "7. Service availability", p: ["We aim for continuous uptime but may suspend services for maintenance, security incidents, or events outside our control. Features and products may change over time."] },
  { h: "8. Limitation of liability", p: ["To the maximum extent permitted by law, VietAi is not liable for indirect, incidental or consequential losses, including lost profits arising from market movements, third-party outages or user error."] },
  { h: "9. Changes to these terms", p: ["We may update these terms. Continued use of the platform after an update constitutes acceptance of the revised terms."] },
  { h: "10. Contact", p: ["Questions about these terms can be sent to support@vietai.dev."] },
];

function TermsPage() {
  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Logo />
          <Button asChild variant="outline"><Link to="/privacy">Privacy Policy</Link></Button>
        </div>
      </header>
      <article className="mx-auto w-full max-w-7xl px-4 py-16 md:px-8">
        <h1 className="font-[Space_Grotesk] text-4xl font-bold">Terms &amp; Conditions</h1>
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
