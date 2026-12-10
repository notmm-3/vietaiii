import { useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EMAIL_TEMPLATES } from "@/lib/email-templates";

/** Admin view: preview the branded email templates users receive. */
export function EmailTemplatesTab() {
  const [activeId, setActiveId] = useState(EMAIL_TEMPLATES[0]!.id);
  const active = EMAIL_TEMPLATES.find((t) => t.id === activeId) ?? EMAIL_TEMPLATES[0]!;
  const html = active.render(active.sample);

  return (
    <div className="space-y-4">
      <Card className="glass-card p-4 md:p-6">
        <div className="font-semibold">Email Templates</div>
        <p className="mt-1 text-sm text-muted-foreground">
          These are the branded emails members receive. Select a template to preview exactly what lands in their inbox.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          {EMAIL_TEMPLATES.map((t) => (
            <Button key={t.id} size="sm" variant={t.id === activeId ? "default" : "outline"} onClick={() => setActiveId(t.id)}>
              {t.name}
            </Button>
          ))}
        </div>
      </Card>

      <Card className="glass-card p-4 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="font-semibold">{active.name}</div>
            <div className="text-xs text-muted-foreground">{active.trigger}</div>
          </div>
          <Badge variant="outline">Subject: {active.subject}</Badge>
        </div>
        <div className="mt-4 overflow-hidden rounded-xl border border-border/60 bg-white">
          <iframe title={`${active.name} preview`} srcDoc={html} className="h-[620px] w-full" />
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void navigator.clipboard.writeText(html);
            }}
          >
            Copy HTML
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              const w = window.open("", "_blank");
              if (w) { w.document.write(html); w.document.close(); }
            }}
          >
            Open in new tab
          </Button>
        </div>
      </Card>
    </div>
  );
}
