import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { getSignupInvitation } from "@/lib/signup-links.functions";
import { cloudSignUp } from "@/lib/cloud";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Logo } from "@/components/logo";

export const Route = createFileRoute("/join/$token")({
  head: () => ({ meta: [{ title: "Invited account setup — VietAi" }, { name: "description", content: "Set up your invited VietAi member account with your own password." }, { property: "og:title", content: "Invited account setup — VietAi" }, { property: "og:description", content: "Create your member account and confirm your email securely." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }, { name: "robots", content: "noindex,nofollow" }] }),
  loader: ({ params }) => getSignupInvitation({ data: { token: params.token } }),
  component: Join,
});
function Join() {
  const invitation = Route.useLoaderData();
  const { token } = Route.useParams();
  const [email, setEmail] = useState(invitation?.email ?? "");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);
  return <main className="mx-auto min-h-screen w-full max-w-lg space-y-6 px-5 py-12"><Logo /><h1 className="text-2xl font-semibold">Set up your account</h1>{!invitation ? <><p>This invitation is unavailable or has expired.</p><Button asChild variant="outline"><Link to="/auth">Sign in</Link></Button></> : done ? <><p role="status">Check your email to confirm your account, then sign in with the password you chose.</p><Button asChild><Link to="/auth">Sign in</Link></Button></> : <form className="space-y-4" onSubmit={async e => { e.preventDefault(); setBusy(true); try { const result = await cloudSignUp({ fullName: name, email, phone, password, signupToken: token }); if (!result.ok) setMessage(result.error ?? "Could not create account"); else setDone(true); } catch { setMessage("Could not create account. Please try again."); } finally { setBusy(false); } }}><div><Label htmlFor="join-email">Email</Label><Input id="join-email" type="email" required readOnly={!!invitation.email} value={email} onChange={e => setEmail(e.target.value)} autoComplete="email" /></div><div><Label htmlFor="join-name">Full name</Label><Input id="join-name" required minLength={2} value={name} onChange={e => setName(e.target.value)} autoComplete="name" /></div><div><Label htmlFor="join-phone">Phone</Label><Input id="join-phone" type="tel" required value={phone} onChange={e => setPhone(e.target.value)} autoComplete="tel" /></div><div><Label htmlFor="join-password">Choose a password</Label><Input id="join-password" type="password" required minLength={8} value={password} onChange={e => setPassword(e.target.value)} autoComplete="new-password" /></div>{message && <p role="alert" className="text-destructive">{message}</p>}<Button loading={busy} type="submit" className="w-full">Create member account</Button><p className="text-sm text-muted-foreground">By creating an account you accept the <Link to="/terms" className="text-primary">Terms</Link> and <Link to="/privacy" className="text-primary">Privacy Policy</Link>.</p></form>}</main>;
}