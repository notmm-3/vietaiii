import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { X } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { groups } from "@/components/app-sidebar";
import { saveMenuBadges } from "@/lib/admin-control.functions";
import { useMenuBadges, DEFAULT_TAGS } from "@/lib/menu-badges";

export function MenuTagsTab() {
  const current = useMenuBadges((s) => s.data);
  const setStore = useMenuBadges((s) => s.set);
  const save = useServerFn(saveMenuBadges);
  const allItems = groups.flatMap((g) => g.items);
  const [tags, setTags] = useState<string[]>(() => current?.tags?.length ? current.tags : DEFAULT_TAGS);
  const [items, setItems] = useState<Record<string, string>>(() =>
    Object.fromEntries(allItems.map((i) => [i.title, current?.items && i.title in current.items ? current.items[i.title]! : i.badge ?? ""])));
  const [newTag, setNewTag] = useState("");
  const [glitter, setGlitter] = useState(!!current?.glitter);
  const [hideHeaders, setHideHeaders] = useState(!!current?.hideHeaders);
  const [busy, setBusy] = useState(false);

  const addTag = () => {
    const t = newTag.trim();
    if (!t) return;
    if (tags.includes(t)) { toast.error("Tag already exists"); return; }
    setTags([...tags, t]); setNewTag("");
  };
  const removeTag = (t: string) => {
    setTags(tags.filter((x) => x !== t));
    setItems(Object.fromEntries(Object.entries(items).map(([k, v]) => [k, v === t ? "" : v])));
  };
  const onSave = async () => {
    setBusy(true);
    try { const d = { tags, items, glitter, hideHeaders }; await save({ data: d }); setStore(d); toast.success("Saved"); }
    catch (e: any) { toast.error(e?.message ?? "Could not save"); }
    finally { setBusy(false); }
  };

  return (
    <div className="space-y-4">
      <Card className="glass-card space-y-3 p-5">
        <div className="font-semibold">Display options</div>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Glitter tags (animated color)</span>
          <Switch checked={glitter} onCheckedChange={setGlitter} />
        </label>
        <label className="flex items-center justify-between gap-3 text-sm">
          <span>Show page titles & descriptions on user pages</span>
          <Switch checked={!hideHeaders} onCheckedChange={(v) => setHideHeaders(!v)} />
        </label>
        <Button onClick={onSave} disabled={busy}>{busy ? "Saving…" : "Save display options"}</Button>
      </Card>
      <Card className="glass-card p-5">
        <div className="mb-3 font-semibold">Tag types</div>
        <div className="flex flex-wrap gap-2">
          {tags.map((t) => (
            <Badge key={t} variant="outline" className="gap-1">{t}
              <button onClick={() => removeTag(t)} aria-label={`Remove ${t}`}><X className="h-3 w-3" /></button>
            </Badge>
          ))}
        </div>
        <div className="mt-3 flex gap-2">
          <Input placeholder="New tag e.g. Hot" maxLength={20} value={newTag} onChange={(e) => setNewTag(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addTag()} />
          <Button variant="outline" onClick={addTag}>Add tag</Button>
        </div>
      </Card>
      <Card className="glass-card p-5">
        <div className="mb-3 font-semibold">Menu buttons</div>
        <div className="grid gap-2 sm:grid-cols-2">
          {allItems.map((i) => (
            <div key={i.title} className="flex items-center justify-between gap-2 rounded-lg border border-border/40 px-3 py-2">
              <span className="text-sm">{i.title}</span>
              <Select value={items[i.title] || "__none"} onValueChange={(v) => setItems({ ...items, [i.title]: v === "__none" ? "" : v })}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="__none">No tag</SelectItem>
                  {tags.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
        <Button className="mt-4" onClick={onSave} disabled={busy}>{busy ? "Saving…" : "Save menu tags"}</Button>
      </Card>
    </div>
  );
}
