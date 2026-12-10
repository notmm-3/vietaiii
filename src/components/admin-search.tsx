import { useMemo, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Search, User, LayoutGrid, FileText, Bot, Copy, PieChart, Zap, Cpu } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useStore } from "@/lib/store";
import { groups } from "@/components/app-sidebar";
import { toast } from "sonner";

type Hit = { key: string; label: string; sub: string; kind: string; icon: typeof Search; run: () => void };

/** Admin-wide search with live suggestions: admin sections, site pages, users and products. */
export function AdminSearch({ sections, onSection }: { sections: { id: string; label: string }[]; onSection: (id: string) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const [hi, setHi] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const users = useStore((s) => s.users);
  const bots = useStore((s) => s.bots);
  const traders = useStore((s) => s.traders);
  const plans = useStore((s) => s.investmentPlans);
  const signals = useStore((s) => s.signals);
  const mining = useStore((s) => s.miningPlans);

  const all = useMemo<Hit[]>(() => {
    const sec = (id: string) => () => onSection(id);
    const out: Hit[] = [];
    sections.forEach((s) => out.push({ key: `sec-${s.id}`, label: s.label, sub: "Admin section", kind: "Admin", icon: LayoutGrid, run: sec(s.id) }));
    const seen = new Set<string>();
    groups.forEach((g) => g.items.forEach((i) => {
      if (seen.has(i.title)) return; seen.add(i.title);
      out.push({ key: `page-${i.title}`, label: i.title, sub: `Website page · ${g.label}`, kind: "Page", icon: FileText, run: () => navigate({ to: i.url } as never) });
    }));
    users.forEach((u) => out.push({ key: `u-${u.id}`, label: u.fullName || u.email, sub: `${u.email}${u.role === "admin" ? " · admin" : ""}`, kind: "User", icon: User, run: () => { onSection("users"); toast.message(`${u.fullName || u.email}`, { description: u.email }); } }));
    bots.forEach((b) => out.push({ key: `b-${b.id}`, label: b.name, sub: "AI bot", kind: "Product", icon: Bot, run: sec("bots") }));
    traders.forEach((t) => out.push({ key: `t-${t.id}`, label: t.name, sub: "Copy trader", kind: "Product", icon: Copy, run: sec("traders") }));
    plans.forEach((p) => out.push({ key: `p-${p.id}`, label: p.name, sub: "Investment plan", kind: "Product", icon: PieChart, run: sec("plans") }));
    signals.forEach((s) => out.push({ key: `s-${s.id}`, label: s.name, sub: "Premium signal", kind: "Product", icon: Zap, run: sec("signals") }));
    mining.forEach((m) => out.push({ key: `m-${m.id}`, label: m.name, sub: m.kind === "gold" ? "Gold miner" : "Mining rig", kind: "Product", icon: Cpu, run: sec("mining") }));
    return out;
  }, [sections, onSection, navigate, users, bots, traders, plans, signals, mining]);

  const term = q.trim().toLowerCase();
  const hits = term
    ? all
        .filter((h) => `${h.label} ${h.sub}`.toLowerCase().includes(term))
        .sort((a, b) => Number(!a.label.toLowerCase().startsWith(term)) - Number(!b.label.toLowerCase().startsWith(term)))
        .slice(0, 10)
    : [];

  const pick = (h: Hit) => { h.run(); setQ(""); setOpen(false); inputRef.current?.blur(); };

  return (
    <div className="relative w-full">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={inputRef}
        value={q}
        placeholder="Search users, pages, bots, plans, settings…"
        className="h-11 pl-9"
        onChange={(e) => { setQ(e.target.value); setOpen(true); setHi(0); }}
        onFocus={() => setOpen(true)}
        onBlur={() => setTimeout(() => setOpen(false), 150)}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") { e.preventDefault(); setHi((i) => Math.min(i + 1, hits.length - 1)); }
          else if (e.key === "ArrowUp") { e.preventDefault(); setHi((i) => Math.max(i - 1, 0)); }
          else if (e.key === "Enter" && hits[hi]) pick(hits[hi]);
          else if (e.key === "Escape") setOpen(false);
        }}
      />
      {open && term && (
        <div className="absolute left-0 right-0 top-full z-40 mt-1 max-h-96 overflow-y-auto rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg">
          {hits.length === 0 && <div className="px-3 py-4 text-center text-sm text-muted-foreground">No matches</div>}
          {hits.map((h, i) => (
            <button
              key={h.key}
              type="button"
              onMouseDown={(e) => { e.preventDefault(); pick(h); }}
              onMouseEnter={() => setHi(i)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm ${i === hi ? "bg-muted" : ""}`}
            >
              <h.icon className="h-4 w-4 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{h.label}</div>
                <div className="truncate text-xs text-muted-foreground">{h.sub}</div>
              </div>
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{h.kind}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
