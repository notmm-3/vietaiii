import { Link } from "@tanstack/react-router";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card } from "@/components/ui/card";

type Block =
  | { kind: "h2" | "h3" | "p" | "note"; text: string; id?: string }
  | { kind: "ul" | "ol"; items: string[] }
  | { kind: "faq"; items: { q: string; a: string }[] };

const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export function parseLongForm(md: string): Block[] {
  const out: Block[] = [];
  for (const raw of md.split(/\n\s*\n/).map((s) => s.trim()).filter(Boolean)) {
    const h = raw.match(/^(#{2,3})\s+(.*)$/);
    if (h) { out.push({ kind: h[1].length === 2 ? "h2" : "h3", text: h[2], id: slug(h[2]) }); continue; }
    if (raw.startsWith("> ")) { out.push({ kind: "note", text: raw.replace(/^>\s?/gm, " ").trim() }); continue; }
    if (raw.startsWith("Q: ")) {
      const items = raw.split(/\n(?=Q: )/).map((qa) => {
        const [q, ...a] = qa.replace(/^Q:\s*/, "").split(/\nA:\s*/);
        return { q: q.trim(), a: a.join(" ").trim() };
      });
      const prev = out[out.length - 1];
      if (prev?.kind === "faq") prev.items.push(...items); else out.push({ kind: "faq", items });
      continue;
    }
    const lines = raw.split("\n");
    if (lines.every((l) => /^- /.test(l))) { out.push({ kind: "ul", items: lines.map((l) => l.slice(2)) }); continue; }
    if (lines.every((l) => /^\d+\. /.test(l))) { out.push({ kind: "ol", items: lines.map((l) => l.replace(/^\d+\.\s/, "")) }); continue; }
    out.push({ kind: "p", text: raw.replace(/\n/g, " ") });
  }
  return out;
}

const LINKS: { to: string; label: string }[] = [
  { to: "/learn", label: "Learning Center" },
  { to: "/faq", label: "FAQ" },
  { to: "/help", label: "Support Center" },
  { to: "/about", label: "About VietAi" },
  { to: "/reviews", label: "Reviews" },
];

export function LongForm({ md, showToc = true }: { md: string; showToc?: boolean }) {
  const blocks = parseLongForm(md);
  const toc = blocks.filter((b) => b.kind === "h2") as { kind: "h2"; text: string; id?: string }[];
  return (
    <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-14 md:px-8 lg:grid-cols-[240px_1fr]">
      <aside className="hidden lg:block">
        {showToc && toc.length > 0 && (
          <nav className="sticky top-20 rounded-xl border border-border bg-card p-4 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">On this page</p>
            <ul className="space-y-2">
              {toc.map((t) => <li key={t.id}><a href={`#${t.id}`} className="text-muted-foreground hover:text-primary">{t.text}</a></li>)}
            </ul>
            <p className="mb-2 mt-5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Helpful links</p>
            <ul className="space-y-2">
              {LINKS.map((l) => <li key={l.to}><Link to={l.to as "/learn"} className="text-muted-foreground hover:text-primary">{l.label}</Link></li>)}
            </ul>
          </nav>
        )}
      </aside>
      <article className="min-w-0 max-w-3xl">
        {blocks.map((b, i) => {
          switch (b.kind) {
            case "h2": return <h2 key={i} id={b.id} className="mt-12 scroll-mt-20 border-t border-border pt-8 font-[Space_Grotesk] text-2xl font-bold first:mt-0 first:border-0 first:pt-0 md:text-3xl">{b.text}</h2>;
            case "h3": return <h3 key={i} id={b.id} className="mt-8 scroll-mt-20 text-xl font-semibold text-primary">{b.text}</h3>;
            case "p": return <p key={i} className="mt-4 leading-relaxed text-muted-foreground">{b.text}</p>;
            case "note": return <Card key={i} className="mt-6 border-primary/40 bg-primary/5 p-5 text-sm leading-relaxed">{b.text}</Card>;
            case "ul": return <ul key={i} className="mt-4 list-disc space-y-2 pl-6 text-muted-foreground">{b.items.map((t) => <li key={t}>{t}</li>)}</ul>;
            case "ol": return <ol key={i} className="mt-4 list-decimal space-y-2 pl-6 text-muted-foreground">{b.items.map((t) => <li key={t}>{t}</li>)}</ol>;
            case "faq": return (
              <Accordion key={i} type="multiple" className="mt-4 rounded-xl border border-border bg-card px-4">
                {b.items.map((f, j) => (
                  <AccordionItem key={j} value={`q${j}`}>
                    <AccordionTrigger className="text-left">{f.q}</AccordionTrigger>
                    <AccordionContent className="leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            );
          }
        })}
      </article>
    </div>
  );
}
