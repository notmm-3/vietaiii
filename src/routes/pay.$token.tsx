import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getPublicPaymentPage, submitPublicPaymentReference } from "@/lib/payment-pages.functions";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";
import { fmtUsd } from "@/lib/prices";
import { Copy, FileText } from "lucide-react";

export const Route = createFileRoute("/pay/$token")({
  head: () => ({ meta: [{ title: "Secure payment page — VietAi" }, { name: "description", content: "View payment details, supporting documents and submit your payment reference." }, { property: "og:title", content: "Payment page — VietAi" }, { property: "og:description", content: "Review the amount, payment method and supporting documents." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }),
  loader: ({ params }) => getPublicPaymentPage({ data: { token: params.token } }),
  component: PaymentPage,
});
function PaymentPage() {
  const page = Route.useLoaderData();
  const { token } = Route.useParams();
  const submit = useServerFn(submitPublicPaymentReference);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [receiptKey, setReceiptKey] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  return <main className="mx-auto min-h-screen w-full max-w-3xl space-y-6 px-5 py-10"><Logo />{!page ? <><h1 className="text-2xl font-semibold">Payment page unavailable</h1><Button asChild variant="outline"><Link to="/support">Contact support</Link></Button></> : <><header className="space-y-2 border-b border-border pb-6"><h1 className="break-words text-2xl font-semibold">{page.title}</h1><p className="whitespace-pre-wrap text-muted-foreground">{page.description}</p><div className="text-3xl font-semibold">{fmtUsd(page.amount)}</div></header><section className="space-y-4"><h2 className="font-semibold">Payment method</h2>{page.address ? <><p>{page.method} · {page.coin} / {page.network}</p><div className="grid gap-5 sm:grid-cols-[180px_1fr]"><div className="rounded-lg border border-border bg-card p-3"><QRCodeSVG value={page.address} size={150} className="mx-auto" /></div><div className="space-y-3"><Label>Destination address</Label><div className="break-all rounded-lg border border-border p-3 font-mono text-sm">{page.address}</div><Button variant="outline" onClick={async () => { await navigator.clipboard.writeText(page.address); setCopied(true); }}><Copy className="mr-2 h-4 w-4" />{copied ? "Copied" : "Copy address"}</Button><p className="text-sm text-muted-foreground">Send only {page.coin} on {page.network}. The amount is quoted in USD; review the conversion in your sending wallet.</p></div></div></> : <p role="status" className="text-warning">This payment method is currently unavailable. Contact support before sending funds.</p>}</section>{page.documents.length > 0 && <section className="space-y-3 border-t border-border pt-5"><h2 className="font-semibold">Supporting documents</h2>{page.documents.map((d, i) => d.url ? <a key={i} href={d.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 break-all text-sm text-primary"><FileText className="h-4 w-4 shrink-0" />{d.name}</a> : <p key={i}>{d.name} · Unavailable</p>)}</section>}<section className="border-t border-border pt-6"><h2 className="mb-4 font-semibold">Payment reference</h2>{done ? <p role="status">Your payment reference has been submitted for confirmation. Submission does not confirm receipt of funds.</p> : <form className="space-y-4" onSubmit={async e => { e.preventDefault(); if (busy) return; setBusy(true); setError(""); const key = receiptKey ?? crypto.randomUUID(); setReceiptKey(key); try { await submit({ data: { token, receiptKey: key, name, email, reference } }); setDone(true); } catch (e) { setError(e instanceof Error ? e.message : "Could not submit payment reference"); } finally { setBusy(false); } }}><div className="grid gap-4 sm:grid-cols-2"><div><Label htmlFor="payer-name">Name</Label><Input id="payer-name" required minLength={2} value={name} onChange={e => setName(e.target.value)} /></div><div><Label htmlFor="payer-email">Email</Label><Input id="payer-email" required type="email" value={email} onChange={e => setEmail(e.target.value)} /></div></div><div><Label htmlFor="payment-reference">Transaction hash or payment reference</Label><Input id="payment-reference" required minLength={5} value={reference} onChange={e => setReference(e.target.value)} /></div>{error && <p role="alert" className="text-destructive">{error}</p>}<Button loading={busy} disabled={!page.address} type="submit">Submit payment reference</Button></form>}</section></>}</main>;
}