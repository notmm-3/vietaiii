import { createFileRoute } from "@tanstack/react-router";
import { PublicHeader } from "@/components/public-header";
import { PublicFooter } from "@/components/public-footer";

const TITLE = "Terms & Conditions — VIET AI";
const DESCRIPTION =
  "Read the VIET AI terms and conditions covering account eligibility, trading risk, deposits, withdrawals, service terms, and acceptable use.";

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
  { h: "1. Acceptance of terms", p: ["By accessing the VIET AI website, creating an account, or using any trading, AI bot, copy trading, mining, or wallet service you agree to these Terms & Conditions."] },
  { h: "2. Informational disclaimer", p: ["Market analytics, trading signals, performance displays, and educational guides provided by VIET AI are informational only and do not constitute personalized financial, investment, tax, or legal advice."] },
  { h: "3. Eligibility", p: ["You must be at least 18 years old and legally permitted to use digital asset and trading platforms in your jurisdiction."] },
  { h: "4. Accounts and verification", p: ["Accounts are personal and non-transferable. Identity verification (KYC) may be required prior to withdrawals, higher account limits, or certain platform services."] },
  { h: "5. Trading and investment risk", p: ["Trading cryptocurrencies, equities, forex, indices, and commodities involves substantial risk of loss. Historical returns and displayed estimates never guarantee future performance."] },
  { h: "6. Deposits, withdrawals and fees", p: ["Deposits must originate from wallets or accounts you control. Applicable processing fees, network charges, and minimum active lock periods are displayed prior to confirmation."] },
  { h: "7. Acceptable use", p: ["You may not use VIET AI for money laundering, market manipulation, unauthorized automation, fraud, or unlawful activity."] },
  { h: "8. Service availability & liability", p: ["To the maximum extent permitted by law, VIET AI is not liable for indirect, incidental, or consequential market losses arising from price volatility or external network disruptions."] },
  { h: "9. Changes & contact", p: ["We may update these terms as platform services evolve. Questions regarding these terms can be sent to support@vietai.dev."] },
];

function TermsPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <PublicHeader />
      <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-14 sm:px-6 lg:px-8">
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
      </main>
      <PublicFooter />
    </div>
  );
}
