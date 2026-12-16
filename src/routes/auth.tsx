import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { z } from "zod";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Logo } from "@/components/logo";
import { useStore } from "@/lib/store";
import { cloudRequestPasswordReset, cloudSignIn, cloudSignUp } from "@/lib/cloud";
import { toast } from "sonner";
import { authenticatedIdentity, matchesSession } from "@/lib/auth-session";
import { Mail, Lock, Eye, EyeOff, User, Phone, ShieldCheck, Zap, Radio, ArrowRight } from "lucide-react";

type Search = { mode?: "login" | "register"; blocked?: string };

export const Route = createFileRoute("/auth")({
  head: () => ({ meta: [
    { title: "Sign in — VIET AI" },
    { name: "description", content: "Access your VIET AI trading dashboard." },
    { property: "og:title", content: "Sign in — VIET AI" },
    { property: "og:description", content: "Access your VIET AI trading dashboard." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ]}),
  validateSearch: (s: Record<string, unknown>): Search => ({
    mode: s.mode === "register" ? "register" : "login",
    blocked: s.blocked === "1" ? "1" : undefined,
  }),
  component: Auth,
});

const BLOCKED_TEXT = "This account has been blocked by an administrator. Please contact support.";

function Auth() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const user = useStore((s) => s.currentUser());
  useEffect(() => {
    if (search.blocked === "1") {
      toast.error(BLOCKED_TEXT, { id: "account-blocked" });
    }
  }, [search.blocked]);
  useEffect(() => {
    let cancelled = false;
    void authenticatedIdentity().then(identity => {
      if (!cancelled && user && !user.suspended && matchesSession(user.id, identity?.id)) {
        void navigate({ to: user.role === "admin" ? "/admin" : "/dashboard" });
      }
    });
    return () => { cancelled = true; };
  }, [user, navigate]);

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 gradient-primary opacity-30" />
        <div className="relative flex h-full flex-col justify-between p-12">
          <Logo />
          <div>
            <h2 className="font-[Space_Grotesk] text-4xl font-bold leading-tight">
              Trade smarter,<br />grow faster with <span className="gradient-text">VIET AI</span>.
            </h2>
            <p className="mt-4 max-w-md text-muted-foreground">All-in-one platform for AI-powered trading, copy strategies, and premium signals.</p>
            <div className="mt-8 grid grid-cols-3 gap-4 text-center text-xs">
              <div className="rounded-xl border border-border/60 bg-card/40 p-4 backdrop-blur"><Radio className="mx-auto mb-1 h-5 w-5 text-success" /><div>Live 24/7 Markets</div></div>
              <div className="rounded-xl border border-border/60 bg-card/40 p-4 backdrop-blur"><Zap className="mx-auto mb-1 h-5 w-5 text-primary" /><div>Fast Execution</div></div>
              <div className="rounded-xl border border-border/60 bg-card/40 p-4 backdrop-blur"><ShieldCheck className="mx-auto mb-1 h-5 w-5 text-accent" /><div>Secure Platform</div></div>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">© 2026 VIET AI</div>
        </div>
      </div>
      <div className="flex items-center justify-center p-4 md:p-8">
        <Card className="glass-card w-full max-w-md p-6 md:p-8">
          <div className="mb-6 flex items-center justify-between lg:hidden"><Logo /><Link to="/" className="text-sm text-muted-foreground">Home</Link></div>
          {search.blocked === "1" && (
            <div className="mb-5 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
              {BLOCKED_TEXT}
            </div>
          )}
          <Tabs defaultValue={search.mode ?? "login"}>
            <TabsList className="grid w-full grid-cols-2"><TabsTrigger value="login">Sign In</TabsTrigger><TabsTrigger value="register">Register</TabsTrigger></TabsList>
            <TabsContent value="login" className="mt-6"><LoginForm /></TabsContent>
            <TabsContent value="register" className="mt-6"><RegisterForm /></TabsContent>
          </Tabs>
          <div className="mt-6 flex items-center justify-center gap-4 border-t border-border/40 pt-4 text-xs text-muted-foreground">
            <span>🔒 SSL Secured</span><span>🛡 256-bit</span><span>✓ Regulated</span>
          </div>
        </Card>
      </div>
    </div>
  );
}

function LoginForm() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.object({ email: z.string().email(), password: z.string().min(6) }).safeParse({ email, password });
    if (!parsed.success) { toast.error("Enter a valid email and 6+ character password"); return; }
    setBusy(true);
    const res = await cloudSignIn(email, password);
    setBusy(false);
    if (!res.ok) { toast.error(res.error ?? "Could not sign in"); return; }
    toast.success("Welcome back!");
    const u = useStore.getState().currentUser();
    if (u && u.role !== "admin") {
      import("@/lib/notify").then(({ notifyAdmin }) => {
        notifyAdmin({
          event: "auth",
          title: `Member signed in — ${u.fullName}`,
          message: `${u.fullName} (${u.email}) signed into their account.`,
          rows: [{ label: "Email", value: u.email }],
          path: "/admin",
        });
      }).catch(() => undefined);
    }
    navigate({ to: u?.role === "admin" ? "/admin" : "/dashboard" });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="text-center">
        <h1 className="font-[Space_Grotesk] text-2xl font-bold">Welcome Back</h1>
        <p className="mt-1 text-sm text-muted-foreground">Access your trading dashboard</p>
      </div>
      <div className="space-y-2"><Label>Email</Label>
        <div className="relative"><Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="pl-9" required />
        </div>
      </div>
      <div className="space-y-2"><Label>Password</Label>
        <div className="relative"><Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input type={show ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} className="pl-9 pr-9" required />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-3 text-muted-foreground">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
        </div>
      </div>
      <div className="flex items-center justify-between text-sm">
        <label className="flex items-center gap-2"><Checkbox checked={remember} onCheckedChange={(v) => setRemember(!!v)} />Remember me</label>
        <button type="button" onClick={async () => {
          if (!email) { toast.error("Enter your email first"); return; }
          const r = await cloudRequestPasswordReset(email);
          if (r.ok) {
            import("@/lib/notify").then(({ notifyAdmin }) => {
              notifyAdmin({
                event: "auth",
                title: `Password reset requested — ${email}`,
                message: `User ${email} requested a password reset link.`,
                rows: [{ label: "Email", value: email }],
                path: "/admin",
              });
            }).catch(() => undefined);
          }
          toast[r.ok ? "success" : "error"](r.ok ? "Password reset link sent — check your inbox" : r.error!);
        }} className="text-primary hover:underline">Forgot password?</button>
      </div>
      <Button type="submit" loading={busy} className="w-full gradient-primary text-primary-foreground">{busy ? "Signing in…" : "Access Dashboard"} <ArrowRight className="ml-2 h-4 w-4" /></Button>
    </form>
  );
}

function RegisterForm() {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ fullName: "", email: "", phone: "", password: "", twoFA: false, agree: false });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = z.object({ fullName: z.string().min(2), email: z.string().email(), password: z.string().min(6) }).safeParse(form);
    if (!parsed.success) { toast.error("Please fill all fields correctly (password 6+ chars)"); return; }
    if (!form.agree) { toast.error("You must accept the terms"); return; }
    setBusy(true);
    const res = await cloudSignUp({ fullName: form.fullName, email: form.email, phone: form.phone, password: form.password });
    setBusy(false);
    if (!res.ok) { toast.error(res.error ?? "Could not create account"); return; }
    import("@/lib/notify").then(({ notifyAdmin }) => {
      notifyAdmin({
        event: "auth",
        title: `New member signed up — ${form.fullName}`,
        message: `${form.fullName} (${form.email}) created an account.`,
        rows: [{ label: "Name", value: form.fullName }, { label: "Email", value: form.email }, ...(form.phone ? [{ label: "Phone", value: form.phone }] : [])],
        path: "/admin",
      });
    }).catch(() => undefined);
    if (res.needsEmailConfirm) { toast.success("Account created — confirm your email to sign in"); return; }
    toast.success("Account created — welcome!");
    navigate({ to: "/dashboard" });
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div className="text-center">
        <h1 className="font-[Space_Grotesk] text-2xl font-bold">Create Account</h1>
        <p className="mt-1 text-sm text-muted-foreground">Join VietAi in less than a minute</p>
      </div>
      <div className="space-y-2"><Label>Full name</Label>
        <div className="relative"><User className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="pl-9" required />
        </div>
      </div>
      <div className="space-y-2"><Label>Email</Label>
        <div className="relative"><Mail className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="pl-9" required />
        </div>
      </div>
      <div className="space-y-2"><Label>Phone</Label>
        <div className="relative"><Phone className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input type="tel" required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 000 1234" className="pl-9" />
        </div>
      </div>
      <div className="space-y-2"><Label>Password</Label>
        <div className="relative"><Lock className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
          <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="pl-9" required />
        </div>
      </div>
      <label className="flex items-center justify-between rounded-lg border border-border/60 p-3 text-sm">
        <div><div className="font-medium">Enable 2FA</div><div className="text-xs text-muted-foreground">Extra layer of account security</div></div>
        <Switch checked={form.twoFA} onCheckedChange={(v) => setForm({ ...form, twoFA: v })} />
      </label>
      <label className="flex items-start gap-2 text-xs text-muted-foreground">
        <Checkbox checked={form.agree} onCheckedChange={(v) => setForm({ ...form, agree: !!v })} className="mt-0.5" />
        <span>I agree to the Terms of Service and Privacy Policy</span>
      </label>
      <Button type="submit" loading={busy} className="w-full gradient-primary text-primary-foreground">{busy ? "Creating account…" : "Create Account"}</Button>
    </form>
  );
}