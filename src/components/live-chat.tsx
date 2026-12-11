import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useStore } from "@/lib/store";
import { supabase } from "@/integrations/supabase/client";
import {
  chatSendMember, chatSendGuest, chatFetchMember, chatFetchGuest, chatCloseMember, chatCloseGuest,
  type ChatRow,
} from "@/lib/chat.functions";
import { notifyAdmin } from "@/lib/notify";
import { MessageCircle, X, Send, Bot, Minus, RotateCcw } from "lucide-react";

type Msg = { id: string; from: "ai" | "me" | "agent" | "system"; text: string };
type Stage = "topic" | "detail" | "describe" | "done";

const STORAGE_KEY = "vietai-live-chat-v2";
const RECEIVED = "Thank you — we've received your request and it's being attended to. An agent will reply here, and you'll also get the reply by email.";

const TOPICS: Record<string, { label: string; intro: string; options: string[] }> = {
  deposit: { label: "Deposits", intro: "Deposits are made from Wallet → Deposit. Choose a coin and network, send to the address shown, then tap \"I have paid\". Funds are credited after confirmation.\n\nWhat do you need help with?", options: ["My deposit hasn't arrived", "Which network should I use?", "Minimum deposit and fees", "Something else"] },
  withdraw: { label: "Withdrawals", intro: "Request withdrawals from Wallet → Withdraw and follow their status in your transaction history.\n\nWhat do you need help with?", options: ["My withdrawal is pending", "Withdrawal fees", "Change my withdrawal method", "Something else"] },
  vault: { label: "Crypto Vault", intro: "Your Crypto Vault holds coins separately from your trading balance. Use Receive to add coins and Send or More → Transfer to move them.\n\nWhat do you need help with?", options: ["Vault balance looks wrong", "Move coins to trading balance", "Swap or sell coins", "Something else"] },
  services: { label: "Bots, copy trading & mining", intro: "You can run AI bots, copy traders, crypto mining and gold mining from the menu. Each shows its terms before you start, and all investing carries risk.\n\nWhat do you need help with?", options: ["Activate a service", "Service limit reached", "Earnings not showing", "Something else"] },
  account: { label: "Account & verification", intro: "Verification takes four short steps under Verification. Profile settings let you update your details and currency.\n\nWhat do you need help with?", options: ["Verification status", "Change my name or email", "Sign-in problems", "Something else"] },
  other: { label: "Something else", intro: "No problem — please describe what you need below.", options: [] },
};

type Saved = { chatId: string; msgs: Msg[]; name: string; email: string; stage: Stage; topic: string; detail: string; seen: string[] };

const newId = () => `chat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
const welcome = (): Msg[] => [{ id: "w", from: "ai", text: "Hi! I'm the VietAi help assistant. Choose a topic below so we can point you in the right direction." }];
const fresh = (name = "", email = ""): Saved => ({ chatId: newId(), msgs: welcome(), name, email, stage: "topic", topic: "", detail: "", seen: [] });

function load(): Saved | null {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? (JSON.parse(raw) as Saved) : null; } catch { return null; }
}

export function LiveChat() {
  const [open, setOpen] = useState(false);
  const [minimized, setMinimized] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const user = useStore((s) => s.currentUser());
  const [signedIn, setSignedIn] = useState(false);
  const [state, setState] = useState<Saved>(() => fresh());
  const [ready, setReady] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setState(load() ?? fresh()); setReady(true); }, []);
  useEffect(() => { if (ready) localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }, [state, ready]);
  useEffect(() => {
    void Promise.resolve()
      .then(() => supabase.auth.getSession())
      .then(({ data }) => setSignedIn(!!data?.session))
      .catch(() => setSignedIn(false));
  }, [user?.id]);
  useEffect(() => { endRef.current?.scrollIntoView({ behavior: "smooth" }); }, [state.msgs, open, minimized]);

  /** Pull the conversation from the backend so it follows the user across devices. */
  const sync = useCallback(async () => {
    try {
      let rows: ChatRow[] = [];
      if (signedIn) rows = (await chatFetchMember()).messages;
      else if (state.chatId) rows = (await chatFetchGuest({ data: { chatId: state.chatId } })).messages;
      if (!rows.length) return;
      // Members: adopt their most recent conversation from any device.
      const latestChat = signedIn ? rows[rows.length - 1].chatId : state.chatId;
      const mine = rows.filter((r) => r.chatId === latestChat);
      if (mine.every((r) => r.status === "closed")) {
        // Closed by an agent (or on another device): clear the visitor's copy.
        setState((s) => (s.chatId === latestChat ? fresh(s.name, s.email) : s));
        return;
      }
      setState((s) => {
        const msgs: Msg[] = welcome();
        for (const r of mine) {
          msgs.push({ id: `${r.id}-u`, from: "me", text: r.body });
          if (r.aiReply) msgs.push({ id: `${r.id}-a`, from: "system", text: r.aiReply });
          if (r.reply) msgs.push({ id: `${r.id}-r`, from: "agent", text: r.reply });
        }
        return { ...s, chatId: latestChat, msgs, stage: "done" };
      });
    } catch (e) {
      console.error("[live-chat] sync failed", e);
    }
  }, [signedIn, state.chatId]);

  useEffect(() => {
    if (!ready) return;
    void sync();
    const t = setInterval(() => { void sync(); }, open ? 10_000 : 45_000);
    return () => clearInterval(t);
  }, [ready, open, sync]);

  const email = (user?.email ?? state.email).trim();
  const name = (user?.fullName ?? state.name).trim();
  const needsDetails = !signedIn && (!name || !/^\S+@\S+\.\S+$/.test(email));

  const push = (...m: Msg[]) => setState((s) => ({ ...s, msgs: [...s.msgs, ...m] }));
  const mid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

  const pickTopic = (key: string) => {
    const t = TOPICS[key];
    setState((s) => ({ ...s, topic: key, stage: t.options.length ? "detail" : "describe", msgs: [...s.msgs, { id: mid(), from: "me", text: t.label }, { id: mid(), from: "ai", text: t.intro }] }));
  };
  const pickDetail = (opt: string) => {
    setState((s) => ({ ...s, detail: opt, stage: "describe", msgs: [...s.msgs, { id: mid(), from: "me", text: opt }, { id: mid(), from: "ai", text: "Thanks. Please describe your issue in a sentence or two (include amounts, coin or transaction dates if relevant)." }] }));
  };

  const submit = async () => {
    const value = text.trim();
    if (!value || needsDetails || busy) return;
    const topic = TOPICS[state.topic]?.label ?? "Support";
    const subject = [topic, state.detail].filter(Boolean).join(" — ").slice(0, 120);
    setBusy(true);
    push({ id: mid(), from: "me", text: value });
    setText("");
    const payload = { chatId: state.chatId, name, email, subject, body: value, aiReply: state.stage === "done" ? undefined : RECEIVED };
    try {
      if (signedIn) await chatSendMember({ data: payload }); else await chatSendGuest({ data: payload });
      const adminCfg = useStore.getState().settings.adminNotifications;
      if (adminCfg?.events?.support !== false) {
        notifyAdmin({
          event: "support",
          idKey: `${state.chatId}-${Date.now()}`,
          title: `New live chat message — ${subject || "Support"}`,
          message: `${name || "Visitor"} (${email}) wrote: ${value}`,
          rows: [
            { label: "Visitor", value: `${name || "Visitor"} (${email})` },
            { label: "Topic", value: subject || "Live chat" },
          ],
          path: "/admin",
          fallbackEmail: adminCfg?.email || undefined,
        });
      }
      if (state.stage !== "done") {
        setTimeout(() => setState((s) => ({ ...s, stage: "done", msgs: [...s.msgs, { id: mid(), from: "system", text: RECEIVED }] })), 400);
      }
    } catch {
      push({ id: mid(), from: "ai", text: "Sorry, your message couldn't be sent. Please try again." });
    } finally {
      setBusy(false);
    }
  };

  const endChat = async () => {
    if (!window.confirm("End this chat? Your conversation will be cleared from this chat window.")) return;
    try {
      if (state.msgs.some((m) => m.from === "me") && state.stage === "done") {
        if (signedIn) await chatCloseMember({ data: { chatId: state.chatId } });
        else await chatCloseGuest({ data: { chatId: state.chatId } });
      }
    } catch { /* still clear locally */ }
    setState((s) => fresh(s.name, s.email));
    setOpen(false); setMinimized(false);
  };

  const showInput = state.stage === "describe" || state.stage === "done";

  return (
    <>
      {open && (
        <Card className={`fixed bottom-24 right-4 z-50 flex w-[min(92vw,360px)] flex-col overflow-hidden border-primary/30 shadow-2xl ${minimized ? "h-auto" : "h-[500px]"}`}>
          <div className="flex items-center gap-2 border-b border-border/60 bg-muted/40 px-4 py-3">
            <Bot className="h-4 w-4 text-primary" />
            <div className="text-sm font-semibold">VietAi Support</div>
            <Badge variant="outline" className="border-success/40 text-success">online</Badge>
            <div className="ml-auto flex items-center gap-1">
              <button onClick={() => setMinimized((v) => !v)} aria-label={minimized ? "Expand chat" : "Minimize chat"} className="rounded p-1 text-muted-foreground hover:text-foreground"><Minus className="h-4 w-4" /></button>
              <button onClick={endChat} aria-label="End chat" className="rounded p-1 text-muted-foreground hover:text-foreground"><X className="h-4 w-4" /></button>
            </div>
          </div>
          {!minimized && (
            <>
              <div className="flex-1 space-y-3 overflow-y-auto p-4">
                {state.msgs.map((m) => (
                  <div key={m.id} className={m.from === "me" ? "flex justify-end" : "flex justify-start"}>
                    <div className={`max-w-[85%] whitespace-pre-line rounded-2xl px-3 py-2 text-sm ${
                      m.from === "me" ? "gradient-primary text-primary-foreground"
                      : m.from === "agent" ? "border border-primary/40 bg-primary/10 text-foreground"
                      : m.from === "system" ? "border border-success/40 bg-success/10 text-foreground"
                      : "bg-muted text-foreground"}`}>
                      {m.from === "agent" && <div className="mb-1 text-[11px] font-semibold text-primary">Support agent</div>}
                      {m.text}
                    </div>
                  </div>
                ))}
                {state.stage === "topic" && (
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(TOPICS).map(([k, t]) => (
                      <Button key={k} size="sm" variant="outline" className="h-auto whitespace-normal py-1.5 text-xs" onClick={() => pickTopic(k)}>{t.label}</Button>
                    ))}
                  </div>
                )}
                {state.stage === "detail" && (
                  <div className="flex flex-wrap gap-2">
                    {TOPICS[state.topic]?.options.map((o) => (
                      <Button key={o} size="sm" variant="outline" className="h-auto whitespace-normal py-1.5 text-xs" onClick={() => pickDetail(o)}>{o}</Button>
                    ))}
                  </div>
                )}
                {state.stage === "done" && (
                  <button onClick={endChat} className="mx-auto flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><RotateCcw className="h-3 w-3" /> End and start a new chat</button>
                )}
                <div ref={endRef} />
              </div>
              {showInput && !signedIn && (
                <div className="grid grid-cols-2 gap-2 border-t border-border/60 px-3 py-2">
                  <Input value={state.name} onChange={(e) => setState((s) => ({ ...s, name: e.target.value }))} placeholder="Your name" className="h-9" />
                  <Input type="email" value={state.email} onChange={(e) => setState((s) => ({ ...s, email: e.target.value }))} placeholder="Your email" className="h-9" />
                  {needsDetails && <div className="col-span-2 text-[11px] text-muted-foreground">Enter your name and email so an agent can reply.</div>}
                </div>
              )}
              {showInput && (
                <div className="flex items-center gap-2 border-t border-border/60 p-3">
                  <Input value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") void submit(); }}
                    placeholder={state.stage === "done" ? "Add more details…" : "Describe your issue…"} className="h-9" disabled={needsDetails || busy} />
                  <Button size="icon" className="h-9 w-9 gradient-primary text-primary-foreground" onClick={() => void submit()} disabled={needsDetails || busy} aria-label="Send message">
                    <Send className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </>
          )}
        </Card>
      )}
      <button
        onClick={() => { if (open && !minimized) setMinimized(true); else { setOpen(true); setMinimized(false); } }}
        aria-label="Open live chat"
        className="fixed bottom-5 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-full gradient-primary text-primary-foreground shadow-xl transition-transform hover:scale-105"
      >
        <MessageCircle className="h-6 w-6" />
      </button>
    </>
  );
}
