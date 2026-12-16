import { useNavigate } from "@tanstack/react-router";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { SERVICE_BLOCKED_MESSAGE, useStore } from "@/lib/store";
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Fingerprint,
  LifeBuoy,
  Lock,
  Mail,
  Phone,
  ShieldAlert,
  Wallet,
} from "lucide-react";

type ServiceAccessDialogProps = {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  serviceLabel: string;
  reason?: string;
};

export function ServiceAccessDialog({
  open,
  onOpenChange,
  serviceLabel,
  reason,
}: ServiceAccessDialogProps) {
  const navigate = useNavigate();
  const contactEmail = useStore((s) => s.settings.contactEmail)?.trim() || "support@vietai.dev";
  const contactPhone = useStore((s) => s.settings.contactPhone)?.trim() || "";

  const customReason = reason?.trim() || "";
  const hasDistinctCustom =
    Boolean(customReason) && customReason !== SERVICE_BLOCKED_MESSAGE;

  const go = (to: "/support" | "/kyc" | "/dashboard") => {
    onOpenChange(false);
    void navigate({ to });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] max-w-lg gap-0 overflow-y-auto border-warning/35 bg-card p-0 shadow-2xl">
        <div className="relative overflow-hidden border-b border-border/60 bg-gradient-to-br from-warning/15 via-destructive/10 to-background px-6 pb-5 pt-7">
          <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-warning via-destructive to-primary" />
          <div className="flex flex-col items-center text-center">
            <div className="relative mb-4 flex h-16 w-16 items-center justify-center rounded-2xl border border-warning/40 bg-warning/15 shadow-lg shadow-warning/15">
              <div className="absolute -inset-2 rounded-3xl border border-warning/20 animate-pulse" />
              <ShieldAlert className="h-8 w-8 text-warning" />
            </div>
            <Badge variant="outline" className="mb-2 border-warning/40 bg-warning/10 text-warning">
              <Lock className="mr-1.5 h-3 w-3" /> Service Access Blocked
            </Badge>
            <DialogHeader className="space-y-1.5 text-center sm:text-center">
              <DialogTitle className="font-[Space_Grotesk] text-xl font-bold tracking-tight md:text-2xl">
                {serviceLabel} Blocked
              </DialogTitle>
              <DialogDescription className="mx-auto max-w-md text-sm font-medium leading-relaxed text-foreground">
                {SERVICE_BLOCKED_MESSAGE}
              </DialogDescription>
            </DialogHeader>
          </div>
        </div>

        <div className="space-y-4 p-6">
          <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-4">
            <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">
              Administrator Notice
            </div>
            <p className="text-sm font-medium leading-relaxed text-foreground">
              {SERVICE_BLOCKED_MESSAGE}
            </p>
            {hasDistinctCustom && (
              <p className="mt-2 border-t border-destructive/20 pt-2 text-xs leading-relaxed text-muted-foreground">
                Note: {customReason}
              </p>
            )}
          </div>

          <div className="rounded-xl border border-border/60 bg-muted/25 p-4">
            <div className="mb-3 flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary">
              <CheckCircle2 className="h-3.5 w-3.5" /> What to do next
            </div>
            <div className="space-y-3 text-xs">
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
                  1
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Compass className="h-3.5 w-3.5 text-primary" /> Explore Other Active Services
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Return to your dashboard to continue using any other active VIET AI services on your account.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
                  2
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <Wallet className="h-3.5 w-3.5 text-primary" /> Review Your Existing Balance
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Your wallet funds and previously settled earnings remain recorded on your account dashboard.
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary/15 font-bold text-primary">
                  3
                </span>
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-foreground">
                    <LifeBuoy className="h-3.5 w-3.5 text-primary" /> Contact Support for Activation
                  </div>
                  <p className="mt-0.5 text-muted-foreground">
                    Reach out to our team via Support Center or Live Chat to review and restore access.
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-3 text-[11px] text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Mail className="h-3 w-3 text-primary" /> {contactEmail}
                    </span>
                    {contactPhone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-3 w-3 text-primary" /> {contactPhone}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Button
              className="gradient-primary h-10 whitespace-nowrap font-semibold text-primary-foreground"
              onClick={() => go("/dashboard")}
            >
              <Compass className="mr-1.5 h-4 w-4" /> Find Another Service <ArrowRight className="ml-1.5 h-4 w-4" />
            </Button>
            <Button variant="outline" className="h-10 whitespace-nowrap" onClick={() => go("/support")}>
              <LifeBuoy className="mr-1.5 h-4 w-4" /> Contact Support
            </Button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <Button variant="ghost" size="sm" className="text-xs text-muted-foreground" onClick={() => go("/kyc")}>
              <Fingerprint className="mr-1 h-3.5 w-3.5" /> Check KYC Status
            </Button>
            <Button variant="ghost" size="sm" className="text-xs" onClick={() => onOpenChange(false)}>
              Dismiss
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function ServiceRestrictedBanner({
  serviceLabel,
  reason,
  onOpenPopup,
}: {
  serviceLabel: string;
  reason?: string;
  onOpenPopup: () => void;
}) {
  const customReason = reason?.trim() || "";
  const hasDistinctCustom =
    Boolean(customReason) && customReason !== SERVICE_BLOCKED_MESSAGE;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-gradient-to-r from-warning/15 via-destructive/10 to-card px-4 py-3 text-sm">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-warning/20 text-warning">
          <Lock className="h-4 w-4" />
        </div>
        <div>
          <div className="font-semibold text-foreground">{serviceLabel} Blocked</div>
          <div className="text-xs font-medium text-foreground/90">
            {SERVICE_BLOCKED_MESSAGE}
          </div>
          {hasDistinctCustom && (
            <div className="mt-0.5 text-xs text-muted-foreground">{customReason}</div>
          )}
        </div>
      </div>
      <Button size="sm" variant="outline" className="shrink-0 whitespace-nowrap border-warning/40 text-warning hover:bg-warning/10" onClick={onOpenPopup}>
        View Details &amp; Next Steps
      </Button>
    </div>
  );
}
