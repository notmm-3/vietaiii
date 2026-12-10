import { useEffect, useMemo, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Newspaper, RefreshCw, ExternalLink } from "lucide-react";
import { getTopStories, type Story } from "@/lib/news.functions";

function ago(iso: string) {
  const m = Math.floor((Date.now() - +new Date(iso)) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
  const d = Math.floor(h / 24);
  if (d === 1) return "Yesterday";
  return d < 7 ? `${d} days ago` : new Date(iso).toLocaleDateString();
}

export function TopStories() {
  const load = useServerFn(getTopStories);
  const [data, setData] = useState<{ enabled: boolean; stories: Story[]; fetchedAt: string | null; error: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [tag, setTag] = useState("ALL");
  const [all, setAll] = useState(false);

  const run = () => { setBusy(true); load().then(setData).catch(() => setData((d) => d ?? { enabled: true, stories: [], fetchedAt: null, error: "Live feed temporarily unavailable" })).finally(() => setBusy(false)); };
  useEffect(() => { run(); const t = setInterval(run, 5 * 60_000); return () => clearInterval(t); }, []);

  const tags = useMemo(() => ["ALL", ...Array.from(new Set((data?.stories ?? []).map((s) => s.tag)))], [data]);
  if (data && !data.enabled) return null;
  const list = (data?.stories ?? []).filter((s) => tag === "ALL" || s.tag === tag);
  const shown = all ? list : list.slice(0, 5);

  return (
    <Card className="glass-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2"><Newspaper className="h-4 w-4 text-primary" /><div className="font-semibold">Top Stories</div></div>
        <div className="flex items-center gap-2 text-[10px] text-muted-foreground">
          {data?.fetchedAt && <span>Updated {ago(data.fetchedAt)}</span>}
          <Button size="sm" variant="ghost" className="h-7 px-2" onClick={run} disabled={busy}><RefreshCw className={`h-3.5 w-3.5 ${busy ? "animate-spin" : ""}`} /></Button>
        </div>
      </div>
      {tags.length > 2 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {tags.map((t) => <button key={t} onClick={() => setTag(t)} className={`rounded-full border px-2 py-0.5 text-[10px] ${tag === t ? "border-primary bg-primary/15 text-primary" : "border-border/60 text-muted-foreground"}`}>{t}</button>)}
        </div>
      )}
      {data?.error && <div className="mb-2 text-[11px] text-warning">{data.error}{data.stories.length ? " — showing last saved stories." : "."}</div>}
      <div className="space-y-3 text-sm">
        {!data && [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-10" />)}
        {data && shown.length === 0 && <div className="py-4 text-center text-xs text-muted-foreground">No stories available right now.</div>}
        {shown.map((n) => (
          <a key={n.id} href={n.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-3 border-b border-border/40 pb-3 last:border-0">
            <Badge variant="outline" className="mt-0.5 shrink-0 text-xs">{n.tag}</Badge>
            <div className="min-w-0">
              <div className="text-[10px] text-muted-foreground">{ago(n.publishedAt)} · {n.source}</div>
              <div className="group-hover:text-primary">{n.title} <ExternalLink className="inline h-3 w-3 opacity-50" /></div>
            </div>
          </a>
        ))}
      </div>
      {list.length > 5 && <Button variant="outline" size="sm" className="mt-3 w-full" onClick={() => setAll((v) => !v)}>{all ? "Show less" : "View all news"}</Button>}
    </Card>
  );
}
