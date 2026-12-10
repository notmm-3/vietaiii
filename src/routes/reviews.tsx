import { createFileRoute, Link } from "@tanstack/react-router";
import { LongForm } from "@/components/long-form";
import longMd from "@/content/pages/reviews.md?raw";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Logo } from "@/components/logo";
import { ThemeToggle } from "@/components/theme-toggle";
import { loadCloudReviews } from "@/lib/reviews-cloud";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
import { Star, Quote } from "lucide-react";

export const Route = createFileRoute("/reviews")({
  head: () => ({ meta: [
    { title: "VietAi Reviews — Member Experiences" },
    { name: "description", content: "Read VietAi member reviews, understand how ratings and moderation work, and share your own experience." },
    { property: "og:title", content: "VietAi Reviews — Member Experiences" },
    { property: "og:description", content: "Read VietAi member reviews, understand how ratings and moderation work, and share your own experience." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary_large_image" },
  ], links: [{ rel: "canonical", href: "https://www.vietai.dev/reviews" }] }),
  component: ReviewsPage,
});

function Stars({ n, size = "h-4 w-4" }: { n: number; size?: string }) {
  return <div className="flex text-warning">{[1,2,3,4,5].map((i) => <Star key={i} className={`${size} ${i <= n ? "fill-current" : "opacity-25"}`} />)}</div>;
}

function ReviewsPage() {
  useEffect(() => { void loadCloudReviews(); }, []);
  const allReviews = useStore((s) => s.reviews);
  const addReview = useStore((s) => s.addReview);
  const user = useStore((s) => s.currentUser());
  const [name, setName] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [rating, setRating] = useState(5);
  const [filter, setFilter] = useState<"all" | "positive" | "negative">("all");

  const published = allReviews.filter((r) => r.published);
  const list = published.filter((r) => filter === "all" || r.sentiment === filter);
  const avg = published.length ? published.reduce((s, r) => s + r.rating, 0) / published.length : 0;

  const submit = () => {
    const res = addReview({ name: name || user?.fullName || "", rating, title, body });
    if (!res.ok) { toast.error(res.error!); return; }
    toast.success("Thanks! Your review is live.");
    setName(""); setTitle(""); setBody(""); setRating(5);
  };

  return (
    <main className="min-h-screen bg-background">
      <header className="border-b border-border/40 bg-background/70 px-4 py-4 backdrop-blur md:px-8">
        <div className="mx-auto flex max-w-7xl items-center justify-between">
          <Logo />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild className="gradient-primary text-primary-foreground"><Link to="/auth">Sign in</Link></Button>
          </div>
        </div>
      </header>

      <section className="mx-auto max-w-7xl px-4 py-14 md:px-8">
        <h1 className="font-[Space_Grotesk] text-4xl font-bold md:text-5xl">VietAi Reviews — User Experiences and Platform Feedback</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">What traders say about VIET AI bots, copy trading, premium signals and cloud mining.</p>
        <div className="mt-6 flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-card/40 px-5 py-3">
            <div className="font-[Space_Grotesk] text-3xl font-bold gradient-text">{avg.toFixed(1)}</div>
            <div><Stars n={Math.round(avg)} /><div className="text-xs text-muted-foreground">{published.length} reviews</div></div>
          </div>
          <div className="flex gap-2">
            {(["all","positive","negative"] as const).map((f) => (
              <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} className={filter === f ? "gradient-primary text-primary-foreground capitalize" : "capitalize"} onClick={() => setFilter(f)}>{f}</Button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3">
          <Card className="glass-card h-fit p-6 lg:sticky lg:top-6">
            <div className="font-semibold">Leave a review</div>
            <p className="mt-1 text-xs text-muted-foreground">Your feedback helps other traders.</p>
            <div className="mt-4 space-y-3">
              <div><Label>Your name</Label><Input maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={user?.fullName ?? "Jane D."} /></div>
              <div>
                <Label>Rating</Label>
                <div className="mt-1 flex gap-1">
                  {[1,2,3,4,5].map((i) => (
                    <button key={i} type="button" aria-label={`${i} star`} onClick={() => setRating(i)}>
                      <Star className={`h-6 w-6 text-warning ${i <= rating ? "fill-current" : "opacity-30"}`} />
                    </button>
                  ))}
                </div>
              </div>
              <div><Label>Title</Label><Input maxLength={80} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Short summary" /></div>
              <div><Label>Review</Label><Textarea rows={5} maxLength={600} value={body} onChange={(e) => setBody(e.target.value)} placeholder="Tell us about your experience" /></div>
              <Button className="w-full gradient-primary text-primary-foreground" onClick={submit}>Publish Review</Button>
            </div>
          </Card>

          <div className="grid gap-4 sm:grid-cols-2 lg:col-span-2">
            {list.length === 0 && <Card className="glass-card p-8 text-center text-sm text-muted-foreground sm:col-span-2">No reviews yet.</Card>}
            {list.map((r) => (
              <Card key={r.id} className="glass-card p-5">
                <div className="flex items-start justify-between gap-3">
                  <Stars n={r.rating} />
                  <Badge variant="outline" className={r.sentiment === "positive" ? "text-success" : "text-destructive"}>{r.sentiment}</Badge>
                </div>
                {r.title && <div className="mt-3 font-semibold">{r.title}</div>}
                <p className="mt-2 flex gap-2 text-sm text-muted-foreground"><Quote className="h-4 w-4 shrink-0 text-primary" />{r.body}</p>
                <div className="mt-4 text-sm font-medium">{r.name} <span className="font-normal text-muted-foreground">· {new Date(r.createdAt).toLocaleDateString()}</span></div>
              </Card>
            ))}
          </div>
        </div>
      </section>
      <LongForm md={longMd} />
    </main>
  );
}