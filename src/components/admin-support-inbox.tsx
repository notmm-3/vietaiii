import { useCallback, useEffect, useMemo, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { RefreshCw, Trash2 } from "lucide-react";
import { chatAdminList, chatAdminReply, chatAdminClose, chatAdminDelete, type ChatRow } from "@/lib/chat.functions";

/** Admin: every live-chat conversation from every device, grouped per chat. */
export function AdminSupportInbox() {
  const [rows, setRows] = useState<ChatRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"open" | "closed" | "all">("open");
  const [drafts, setDrafts] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    try { setRows((await chatAdminList()).messages); }
    catch { toast.error("Couldn't load support messages"); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); const t = setInterval(() => void load(), 15_000); return () => clearInterval(t); }, [load]);

  const chats = useMemo(() => {
    const map = new Map<string, ChatRow[]>();
    for (const r of [...rows].reverse()) map.set(r.chatId, [...(map.get(r.chatId) ?? []), r]);
    return [...map.entries()]
      .map(([chatId, msgs]) => ({ chatId, msgs, closed: msgs.every((m) => m.status === "closed"), last: msgs[msgs.length - 1] }))
      .filter((c) => filter === "all" || (filter === "closed" ? c.closed : !c.closed))
      .sort((a, b) => b.last.createdAt.localeCompare(a.last.createdAt));
  }, [rows, filter]);

  const reply = async (chatId: string, id: string, email: string) => {
    const text = (drafts[chatId] ?? "").trim();
    if (!text) { toast.error("Write a reply first"); return; }
    try { await chatAdminReply({ data: { id, reply: text } }); setDrafts((d) => ({ ...d, [chatId]: "" })); toast.success(`Reply sent to ${email}`); void load(); }
    catch { toast.error("Reply failed"); }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {(["open", "closed", "all"] as const).map((f) => (
          <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)} className="capitalize">{f}</Button>
        ))}
        <Button size="sm" variant="ghost" className="ml-auto" onClick={() => void load()}><RefreshCw className="mr-1 h-3.5 w-3.5" />Refresh</Button>
      </div>
      {loading && <Card className="glass-card p-8 text-center text-sm text-muted-foreground">Loading…</Card>}
      {!loading && chats.length === 0 && <Card className="glass-card p-8 text-center text-sm text-muted-foreground">No {filter === "all" ? "" : filter} conversations.</Card>}
      {chats.map((c) => {
        const first = c.msgs[0];
        const target = [...c.msgs].reverse().find((m) => !m.reply) ?? c.last;
        return (
          <Card key={c.chatId} className="glass-card space-y-3 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <div className="font-semibold">{first.name || "Guest"}</div>
              <span className="text-xs text-muted-foreground">{first.email}</span>
              <Badge variant="outline">{first.userId ? "member" : "guest"}</Badge>
              <Badge variant="outline" className={c.closed ? "text-muted-foreground" : c.msgs.some((m) => m.reply) ? "text-success" : "text-warning"}>{c.closed ? "closed" : c.msgs.some((m) => m.reply) ? "answered" : "open"}</Badge>
              <span className="ml-auto text-xs text-muted-foreground">{new Date(c.last.createdAt).toLocaleString()}</span>
            </div>
            <div className="text-sm font-medium">{first.subject}</div>
            <div className="space-y-2">
              {c.msgs.map((m) => (
                <div key={m.id} className="space-y-1">
                  <div className="flex items-start gap-2 rounded-md bg-muted/40 p-2 text-sm">
                    <div className="flex-1"><span className="font-medium">Visitor:</span> {m.body}<div className="text-[11px] text-muted-foreground">{new Date(m.createdAt).toLocaleString()}</div></div>
                    <button className="text-destructive" aria-label="Delete message" onClick={async () => { if (!window.confirm("Delete this message? This cannot be undone.")) return; await chatAdminDelete({ data: { id: m.id } }); void load(); }}><Trash2 className="h-3.5 w-3.5" /></button>
                  </div>
                  {m.reply && <div className="ml-6 rounded-md border border-primary/30 bg-primary/5 p-2 text-sm"><span className="font-medium text-primary">You:</span> {m.reply}</div>}
                </div>
              ))}
            </div>
            {!c.closed && (
              <div className="flex flex-wrap items-end gap-2">
                <div className="min-w-0 w-full sm:w-auto sm:min-w-[220px] sm:flex-1">
                  <Label>Reply (emailed to {first.email})</Label>
                  <Textarea rows={2} value={drafts[c.chatId] ?? ""} onChange={(e) => setDrafts({ ...drafts, [c.chatId]: e.target.value })} />
                </div>
                <Button size="sm" className="gradient-primary text-primary-foreground" onClick={() => void reply(c.chatId, target.id, first.email)}>Send reply</Button>
                <Button size="sm" variant="outline" onClick={async () => {
                  if (!window.confirm("Close this chat? It will be cleared for the visitor but kept here.")) return;
                  await chatAdminClose({ data: { chatId: c.chatId } }); toast.success("Chat closed"); void load();
                }}>Close chat</Button>
              </div>
            )}
          </Card>
        );
      })}
    </div>
  );
}
