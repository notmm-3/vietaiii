import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ActivityFeed } from "@/components/activity-feed";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/_authenticated/activity")({
  head: () => ({ meta: [
    { title: "Account Activity — VIET AI" },
    { name: "description", content: "Administrative log of VIET AI sign-ins and account activity across devices." },
    { property: "og:title", content: "Account Activity — VIET AI" },
    { property: "og:description", content: "Review account activity across devices." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ActivityPage,
});

function ActivityPage() {
  const user = useStore((s) => s.currentUser());
  const navigate = useNavigate();
  useEffect(() => {
    if (user && user.role !== "admin") void navigate({ to: "/dashboard", replace: true });
  }, [user, navigate]);
  if (!user || user.role !== "admin") return null;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="font-[Space_Grotesk] text-2xl font-bold md:text-3xl">Account Activity</h1>
        <p className="mt-1 text-sm text-muted-foreground">Cloud-saved sign-ins and transactions across member devices.</p>
      </div>
      <ActivityFeed all />
    </div>
  );
}

