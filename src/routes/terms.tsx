import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/public-header";

const TITLE = "Terms & Conditions — VIET AI";
const DESCRIPTION =
  "Read the VIET AI terms and conditions covering financial media disclaimers, account eligibility, trading risk, deposits, withdrawals, fees and acceptable use.";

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
  { h: "1. Acceptance of terms", p: ["By accessing VIET AI financial media, subscribing to our newsletters, or operating a trading account you agree to these Terms & Conditions."] },
  { h: "2. Informational & editorial disclaimer", p: ["Newsletters, market summaries, stock coverage, and crypto commentary published by VIET AI are strictly informational and educational. Nothing published constitutes financial, investment, tax, or legal advice."] },
  { h: "3. Eligibility", p: ["You must be at least 18 years old and legally able to enter contracts in your jurisdiction."] },
  { h: "4. Accounts and verification", p: ["Accounts are personal and non-transferable. Identity verification (KYC) may be required prior to withdrawals or higher limits."] },
  { h: "5. Trading and investment risk", p: ["Trading crypto, equities, forex, indices, and commodities involves substantial risk of loss. Past performance never guarantees future outcomes."] },
  { h: "6. Deposits, withdrawals and fees", p: ["Deposits must originate from accounts or wallets you control. Applicable processing and network fees are displayed prior to confirmation."] },
  { h: "7. Acceptable use", p: ["You may not use VIET AI for money laundering, market manipulation, fraud, unauthorized scraping, or unlawful conduct."] },
  { h: "8. Service availability & liability", p: ["To the maximum extent permitted by law, VIET AI is not liable for indirect, incidental, or consequential market losses."] },
  { h: "9. Changes & contact", p: ["Questions about these terms can be sent to support@vietai.dev."] },
];

function TermsPage() {
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PublicHeader />
      <section className="mx-auto w-full max-w-4xl px-4 py-14 md:px-8">
        <h1 className="font-[Space_Grotesk] text-3xl font-bold md:text-5xl">Terms &amp; Conditions</h1>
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
