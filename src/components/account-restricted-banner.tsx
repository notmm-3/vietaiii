import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { ShieldAlert, LifeBuoy, ArrowRight } from "lucide-react";
import { ACCOUNT_RESTRICTED_MESSAGE, useStore } from "@/lib/store";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export function AccountRestrictedNotice() {
  const user = useStore((s) => s.currentUser());
  const impersonatorId = useStore((s) => s.impersonatorId);
  const contactEmail = useStore((s) => s.settings.contactEmail)?.trim() || "support@vietai.dev";
  const navigate = useNavigate();
  const isRestricted = Boolean(user?.restricted && !impersonatorId);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (isRestricted) setOpen(true);
    else setOpen(false);
  }, [isRestricted, user?.id]);

  if (!isRestricted || !user) return null;

  const customReason = user.restrictedReason?.trim();

  return (
    <>
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 border-b border-destructive/40 bg-gradient-to-r from-destructive/20 via-warning/15 to-background px-4 py-2.5 text-xs md:px-6"
      >
        <div className="flex items-center gap-2.5">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-destructive/20 text-destructive">
            <ShieldAlert className="h-4 w-4" />
          </span>
          <div>
            <span className="font-semibold text-foreground">{ACCOUNT_RESTRICTED_MESSAGE}</span>
            {customReason && customReason !== ACCOUNT_RESTRICTED_MESSAGE && (
              <span className="ml-2 text-muted-foreground">({customReason})</span>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            className="h-7 whitespace-nowrap border-destructive/40 text-xs text-destructive hover:bg-destructive/10"
            onClick={() => setOpen(true)}
          >
            View Notice
          </Button>
          <Button
            size="sm"
            className="h-7 whitespace-nowrap bg-destructive text-xs text-destructive-foreground hover:bg-destructive/90"
            onClick={() => void navigate({ to: "/support" })}
          >
            <LifeBuoy className="mr-1 h-3.5 w-3.5" />
            Contact Support
          </Button>
        </div>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md border-destructive/40 bg-card p-0 shadow-2xl overflow-hidden">
          <div className="relative border-b border-border/60 bg-gradient-to-br from-destructive/20 via-warning/10 to-background px-6 pb-5 pt-7 text-center">
            <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-destructive via-warning to-destructive" />
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-destructive/40 bg-destructive/15 text-destructive">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <DialogHeader className="space-y-1.5 text-center sm:text-center">
              <DialogTitle className="font-[Space_Grotesk] text-xl font-bold">
                Account Restricted
              </DialogTitle>
              <DialogDescription className="text-sm font-medium text-foreground">
                {ACCOUNT_RESTRICTED_MESSAGE}
              </DialogDescription>
            </DialogHeader>
          </div>
          <div className="space-y-4 p-6 text-sm">
            {customReason && customReason !== ACCOUNT_RESTRICTED_MESSAGE && (
              <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-xs text-foreground">
                <div className="mb-1 text-[11px] font-semibold uppercase tracking-wider text-destructive">
                  Details
                </div>
                {customReason}
              </div>
            )}
            <p className="text-xs leading-relaxed text-muted-foreground">
              You remain signed in to review your account balances and records, while new trades, service activations, and withdrawals are temporarily paused. Reach out to {contactEmail} or open Support Center to appeal or resolve this restriction.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                className="flex-1 whitespace-nowrap gradient-primary text-primary-foreground"
                onClick={() => {
                  setOpen(false);
                  void navigate({ to: "/support" });
                }}
              >
                <LifeBuoy className="mr-1.5 h-4 w-4" />
                Contact Support
                <ArrowRight className="ml-1.5 h-4 w-4" />
              </Button>
              <Button
                variant="outline"
                className="whitespace-nowrap"
                onClick={() => setOpen(false)}
              >
                Dismiss
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
