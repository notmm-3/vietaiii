import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { removeKycFiles, submitKycVerification, uploadKycFile } from "@/lib/kyc.functions";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { refreshCloud } from "@/lib/cloud";
import { toast } from "sonner";
import {
  Upload, Fingerprint, CheckCircle2, AlertCircle, Camera, IdCard, ShieldCheck,
  MapPin, Loader2, RefreshCw, ArrowLeft, ArrowRight, Lock, UserRound, FileCheck2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

export const Route = createFileRoute("/_authenticated/kyc")({
  head: () => ({ meta: [
    { title: "Identity Verification — VIET AI" },
    { name: "description", content: "Complete secure identity verification with document capture and a live selfie check to unlock withdrawals on VIET AI." },
    { property: "og:title", content: "Identity Verification — VIET AI" },
    { property: "og:description", content: "Bank-grade KYC verification: document upload, live selfie capture and global address lookup." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ]}),
  component: Page,
});

const DOC_TYPES = [
  { value: "passport", label: "International Passport", hint: "Photo page, all four corners visible" },
  { value: "national_id", label: "National ID Card", hint: "Front and back required" },
  { value: "drivers_license", label: "Driver's License", hint: "Front and back required" },
  { value: "residence_permit", label: "Residence Permit", hint: "Front and back required" },
];

type Suggestion = { label: string; id: string };

function AddressAutocomplete({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [items, setItems] = useState<Suggestion[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const skip = useRef(false);

  useEffect(() => {
    if (skip.current) { skip.current = false; return; }
    const q = value.trim();
    if (q.length < 3) { setItems([]); return; }
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      try {
        setLoading(true);
        const res = await fetch(`https://photon.komoot.io/api/?limit=6&q=${encodeURIComponent(q)}`, { signal: ctrl.signal });
        const json: any = await res.json();
        const list: Suggestion[] = (json?.features ?? []).map((f: any, i: number) => {
          const p = f.properties ?? {};
          const label = [
            [p.housenumber, p.street ?? p.name].filter(Boolean).join(" "),
            p.district, p.city ?? p.town ?? p.village, p.state, p.postcode, p.country,
          ].filter(Boolean).join(", ");
          return { label, id: `${p.osm_id ?? i}-${i}` };
        }).filter((s: Suggestion) => s.label.length > 3);
        setItems(list);
        setOpen(list.length > 0);
      } catch {
        /* suggestions are best-effort */
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [value]);

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          className="pl-9"
          value={value}
          autoComplete="off"
          placeholder="Start typing your street, city or country…"
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => items.length && setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 150)}
        />
        {loading && <Loader2 className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
      </div>
      {open && (
        <div className="absolute z-50 mt-1 w-full overflow-hidden rounded-lg border border-border bg-popover shadow-lg">
          {items.map((s) => (
            <button
              key={s.id}
              type="button"
              className="block w-full px-3 py-2 text-left text-sm hover:bg-muted"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => { skip.current = true; onChange(s.label); setOpen(false); }}
            >
              <MapPin className="mr-2 inline h-3.5 w-3.5 text-primary" />
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SelfieCapture({ value, onCapture }: { value: string; onCapture: (dataUrl: string) => void }) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [live, setLive] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stop = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setLive(false);
  }, []);

  useEffect(() => stop, [stop]);

  const start = async () => {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
      streamRef.current = stream;
      setLive(true);
      requestAnimationFrame(() => {
        if (videoRef.current) { videoRef.current.srcObject = stream; void videoRef.current.play(); }
      });
    } catch {
      setError("Camera access was blocked. Allow camera permission in your browser and try again.");
    }
  };

  const shoot = () => {
    const v = videoRef.current;
    if (!v) return;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth || 640;
    canvas.height = v.videoHeight || 480;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(v, 0, 0, canvas.width, canvas.height);
    onCapture(canvas.toDataURL("image/jpeg", 0.85));
    stop();
  };

  return (
    <div className="space-y-3">
      <div className="relative mx-auto aspect-square w-full max-w-xs overflow-hidden rounded-2xl border border-border bg-muted/40">
        {value && !live && <img src={value} alt="Captured selfie for identity verification" className="h-full w-full object-cover" />}
        <video ref={videoRef} playsInline muted className={`h-full w-full object-cover ${live ? "" : "hidden"}`} />
        {!value && !live && (
          <div className="flex h-full flex-col items-center justify-center gap-2 text-muted-foreground">
            <UserRound className="h-10 w-10" />
            <span className="text-xs">Position your face inside the frame</span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-6 rounded-full border-2 border-dashed border-primary/50" />
      </div>
      {error && <p className="text-center text-xs text-destructive">{error}</p>}
      <div className="flex justify-center gap-2">
        {!live && (
          <Button type="button" variant={value ? "outline" : "default"} className={value ? "" : "gradient-primary text-primary-foreground"} onClick={start}>
            {value ? <><RefreshCw className="mr-1.5 h-4 w-4" /> Retake selfie</> : <><Camera className="mr-1.5 h-4 w-4" /> Open camera</>}
          </Button>
        )}
        {live && (
          <>
            <Button type="button" className="gradient-primary text-primary-foreground" onClick={shoot}><Camera className="mr-1.5 h-4 w-4" /> Capture</Button>
            <Button type="button" variant="outline" onClick={stop}>Cancel</Button>
          </>
        )}
      </div>
    </div>
  );
}

function FileTile({ label, hint, value, onChange }: { label: string; hint: string; value: string; onChange: (file: File) => void }) {
  const id = `file-${label.replace(/\s+/g, "-").toLowerCase()}`;
  return (
    <label htmlFor={id} className={`flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition ${value ? "border-success/60 bg-success/5" : "border-border hover:border-primary/60 hover:bg-muted/40"}`}>
      {value ? <FileCheck2 className="h-7 w-7 text-success" /> : <IdCard className="h-7 w-7 text-muted-foreground" />}
      <span className="text-sm font-medium">{label}</span>
      <span className="text-xs text-muted-foreground">{value ? "Uploaded" : hint}</span>
      <input
        id={id}
        type="file"
        accept="image/*,application/pdf"
        className="sr-only"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) onChange(f); }}
      />
    </label>
  );
}

function Page() {
  const user = useStore((s) => s.currentUser())!;
  const kyc = useStore((s) => s.kyc[user.id]);
  const submitVerification = useServerFn(submitKycVerification);
  const uploadFile = useServerFn(uploadKycFile);
  const removeFiles = useServerFn(removeKycFiles);
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(0);
  const [form, setForm] = useState({
    firstName: user.fullName.split(" ")[0] ?? "",
    lastName: user.fullName.split(" ").slice(1).join(" ") ?? "",
    phone: user.phone ?? "",
    address: "",
    docType: "passport",
    idFront: null as File | null,
    idBack: null as File | null,
    selfie: "",
  });

  const status = kyc?.status ?? "none";
  const statusMeta: Record<string, { label: string; color: string; icon: any }> = {
    none: { label: "Not started", color: "bg-muted text-muted-foreground", icon: Fingerprint },
    pending: { label: "Pending review", color: "bg-warning/20 text-warning", icon: AlertCircle },
    verified: { label: "Verified", color: "bg-success/20 text-success", icon: CheckCircle2 },
    declined: { label: "Declined — resubmit", color: "bg-destructive/20 text-destructive", icon: AlertCircle },
  };
  const meta = statusMeta[status]!;
  const Icon = meta.icon;

  const doc = DOC_TYPES.find((d) => d.value === form.docType)!;
  const needsBack = form.docType !== "passport";
  const steps = ["Personal details", "Document", "Liveness selfie", "Review"];

  const canContinue =
    step === 0 ? !!(form.firstName.trim() && form.lastName.trim() && form.phone.trim() && form.address.trim())
    : step === 1 ? !!(form.idFront && (!needsBack || form.idBack))
    : step === 2 ? !!form.selfie
    : true;

  const handleSubmit = async () => {
    if (!form.idFront || (needsBack && !form.idBack) || !form.selfie) return;
    setSubmitting(true);
    const uploaded: string[] = [];
    let submitted = false;
    try {
      const upload = async (file: File) => {
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result));
          reader.onerror = () => reject(new Error(`Could not read ${file.name}`));
          reader.readAsDataURL(file);
        });
        const content = dataUrl.slice(dataUrl.indexOf(",") + 1);
        return (await uploadFile({ data: { type: file.type, size: file.size, content } })).path;
      };
      const idImage = await upload(form.idFront);
      uploaded.push(idImage);
      const idBack = form.idBack ? await upload(form.idBack) : undefined;
      if (idBack) uploaded.push(idBack);
      const selfieBlob = await (await fetch(form.selfie)).blob();
      const selfieFile = new File([selfieBlob], "selfie.jpg", { type: "image/jpeg" });
      const selfie = await upload(selfieFile);
      uploaded.push(selfie);

      await submitVerification({ data: {
        firstName: form.firstName,
        lastName: form.lastName,
        email: user.email,
        phone: form.phone,
        address: form.address,
        idImage,
        idBack,
        docType: doc.label,
        selfie,
      } });
      submitted = true;
      await refreshCloud();
      toast.success("Identity submitted — your details and documents are ready for admin review.");
    } catch (error) {
      if (!submitted && uploaded.length) await removeFiles({ data: { paths: uploaded } }).catch(() => undefined);
      toast.error(error instanceof Error ? error.message : "Could not submit verification. Please try again.");
    } finally { setSubmitting(false); }
  };

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Identity Verification</h1>
          <p className="text-sm text-muted-foreground">A one-time secure check that unlocks withdrawals, higher limits and premium products.</p>
        </div>
        <Badge variant="outline" className="gap-1.5 border-primary/40 text-primary"><Lock className="h-3.5 w-3.5" /> Bank-grade encryption</Badge>
      </div>

      <Card className="glass-card flex items-center justify-between p-5">
        <div className="flex items-center gap-3">
          <div className={`flex h-12 w-12 items-center justify-center rounded-xl ${meta.color}`}><Icon className="h-6 w-6" /></div>
          <div>
            <div className="text-xs uppercase tracking-widest text-muted-foreground">Current status</div>
            <div className="font-semibold">{meta.label}</div>
          </div>
        </div>
        <Badge className={meta.color}>{status.toUpperCase()}</Badge>
      </Card>

      {status === "verified" ? (
        <Card className="glass-card p-10 text-center">
          <ShieldCheck className="mx-auto h-14 w-14 text-success" />
          <div className="mt-4 font-[Space_Grotesk] text-xl font-bold">You are fully verified</div>
          <p className="mt-1 text-sm text-muted-foreground">All withdrawal and trading limits are unlocked on your account.</p>
        </Card>
      ) : status === "pending" ? (
        <Card className="glass-card p-10 text-center">
          <Loader2 className="mx-auto h-12 w-12 animate-spin text-warning" />
          <div className="mt-4 font-[Space_Grotesk] text-xl font-bold">Verification in progress</div>
          <p className="mt-1 text-sm text-muted-foreground">Our compliance team is reviewing your submission. You'll be notified as soon as it's decided.</p>
        </Card>
      ) : (
        <Card className="glass-card overflow-hidden">
          <div className="border-b border-border/60 p-5">
            <div className="mb-3 flex items-center justify-between text-sm">
              <span className="font-semibold">Step {step + 1} of {steps.length} · {steps[step]}</span>
              <span className="text-muted-foreground">{Math.round(((step + 1) / steps.length) * 100)}%</span>
            </div>
            <Progress value={((step + 1) / steps.length) * 100} className="h-1.5" />
            <div className="mt-3 hidden gap-2 sm:flex">
              {steps.map((s, i) => (
                <div key={s} className={`flex-1 rounded-md px-2 py-1 text-center text-[11px] ${i <= step ? "bg-primary/10 text-primary" : "bg-muted/50 text-muted-foreground"}`}>{s}</div>
              ))}
            </div>
          </div>

          <div className="space-y-5 p-6">
            {status === "declined" && kyc?.autoNote && (
              <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
                <strong>Previous attempt declined:</strong> {kyc.autoNote}
              </div>
            )}

            {step === 0 && (
              <div className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-1.5"><Label>Legal first name</Label><Input value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
                  <div className="space-y-1.5"><Label>Legal last name</Label><Input value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
                </div>
                <div className="space-y-1.5"><Label>Phone number</Label><Input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+1 555 000 0000" /></div>
                <div className="space-y-1.5">
                  <Label>Residential address</Label>
                  <AddressAutocomplete value={form.address} onChange={(v) => setForm({ ...form, address: v })} />
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <Label>Document type</Label>
                  <Select value={form.docType} onValueChange={(v) => setForm({ ...form, docType: v, idBack: null })}>
                    <SelectTrigger><SelectValue placeholder="Select a document" /></SelectTrigger>
                    <SelectContent>
                      {DOC_TYPES.map((d) => <SelectItem key={d.value} value={d.value}>{d.label}</SelectItem>)}
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">{doc.hint}</p>
                </div>
                <div className={`grid gap-4 ${needsBack ? "md:grid-cols-2" : ""}`}>
                  <FileTile label={needsBack ? "Front side" : "Photo page"} hint="JPG, PNG, WebP or PDF · max 10 MB" value={form.idFront?.name ?? ""} onChange={(file) => setForm({ ...form, idFront: file })} />
                  {needsBack && <FileTile label="Back side" hint="JPG, PNG, WebP or PDF · max 10 MB" value={form.idBack?.name ?? ""} onChange={(file) => setForm({ ...form, idBack: file })} />}
                </div>
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <div className="text-center">
                  <div className="font-semibold">Live selfie check</div>
                  <p className="text-sm text-muted-foreground">Use your camera in good lighting. Remove hats, glasses and face coverings.</p>
                </div>
                <SelfieCapture value={form.selfie} onCapture={(v) => setForm({ ...form, selfie: v })} />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-3 text-sm">
                {[
                  ["Full name", `${form.firstName} ${form.lastName}`],
                  ["Email", user.email],
                  ["Phone", form.phone],
                  ["Address", form.address],
                  ["Document", doc.label],
                  ["Document files", [form.idFront && "Front", form.idBack && "Back"].filter(Boolean).join(" · ") || "—"],
                  ["Liveness selfie", form.selfie ? "Captured" : "Missing"],
                ].map(([k, v]) => (
                  <div key={k as string} className="flex justify-between gap-4 border-b border-border/50 pb-2">
                    <span className="text-muted-foreground">{k}</span>
                    <span className="text-right font-medium">{v as string}</span>
                  </div>
                ))}
                <div className="flex items-start gap-2 rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                  Your data is encrypted in transit and used solely for regulatory identity verification.
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-border/60 p-5">
            <Button variant="outline" disabled={step === 0} onClick={() => setStep((s) => Math.max(0, s - 1))}>
              <ArrowLeft className="mr-1.5 h-4 w-4" /> Back
            </Button>
            {step < steps.length - 1 ? (
              <Button className="gradient-primary text-primary-foreground" disabled={!canContinue} onClick={() => setStep((s) => s + 1)}>
                Continue <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
            ) : (
              <Button className="gradient-primary text-primary-foreground" loading={submitting} disabled={submitting} onClick={() => void handleSubmit()}>
                <Upload className="mr-1.5 h-4 w-4" /> {submitting ? "Uploading securely…" : "Submit verification"}
              </Button>
            )}
          </div>
        </Card>
      )}
    </div>
  );
}
