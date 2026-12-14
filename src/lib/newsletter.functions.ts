import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  attachMixedImagesToSections,
  buildBrandedNewsletterDraft,
  buildNewsletterEmailProps,
  buildStructuredNewsletterFromFeed,
  formatNewsletterMoney,
  normalizeNewsletterImageUrl,
  parseNewsletterSections,
  pickMixedRandomImages,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterInvestingGuide,
  type NewsletterItem,
  type NewsletterSection,
} from "./newsletter-assets";
import { collectLiveFinancialSnapshot } from "./financial-feed.server";

const SITE = "https://vietai.dev";

export type NewsletterSubscriber = {
  id: string;
  email: string;
  name?: string;
  categories: string[];
  status: "active" | "unsubscribed";
  unsubscribeToken: string;
  consentAccepted: boolean;
  createdAt: string;
  unsubscribedAt?: string;
};

export type NewsletterCampaignMetrics = {
  opens: number;
  clicks: number;
  deliveries: number;
  lastActivityAt?: string;
};

const categorySchema = z.enum([
  "ai_systems",
  "world_crypto",
  "huge_investment",
  "withdrawals",
]);

const serviceTypeSchema = z.enum([
  "aiBots",
  "copyTrading",
  "investmentPlans",
  "mining",
  "goldMining",
  "signals",
]);

const guidePickSchema = z.object({
  id: z.string().max(120).optional(),
  name: z.string().trim().min(1).max(160),
  subtitle: z.string().trim().max(200),
  metricA: z.string().trim().max(80),
  metricB: z.string().trim().max(80),
  description: z.string().max(500).optional(),
});

const investingGuideSchema = z.object({
  serviceKey: serviceTypeSchema,
  serviceLabel: z.string().trim().min(1).max(120),
  servicePath: z.string().trim().min(1).max(120),
  depositPath: z.string().trim().min(1).max(120).default("/deposit"),
  actionLabel: z.string().trim().min(1).max(120),
  depositUrl: z.string().max(400).optional(),
  serviceUrl: z.string().max(400).optional(),
  picks: z.array(guidePickSchema).min(1).max(6),
  steps: z.array(z.string().trim().min(1).max(400)).min(1).max(8),
});

const sectionSchema = z.object({
  heading: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  image: z.string().max(600).optional(),
  caption: z.string().max(400).optional(),
});

const marketCardSchema = z.object({
  symbol: z.string().trim().min(1).max(24),
  name: z.string().trim().min(1).max(80),
  price: z.string().trim().min(1).max(40),
  change24h: z.number(),
  strengthPct: z.number().min(0).max(100).default(50),
});

const newsStorySchema = z.object({
  title: z.string().trim().min(1).max(240),
  summary: z.string().trim().min(1).max(1000),
  url: z.string().trim().min(1).max(800),
  source: z.string().trim().min(1).max(120),
  image: z.string().max(800).optional(),
  tag: z.string().max(60).optional(),
});

const DEFAULT_DAILY_CFG: NewsletterDailyConfig = {
  dailyAutoEnabled: true,
  defaultCategory: "ai_systems",
  autoHugeAmount: 2500000,
};

function getBaseUrl(): string {
  return (process.env["APP_URL"] || SITE).replace(/\/$/, "");
}

function resolveAbsoluteEmailImageUrl(rawUrl: string): string {
  const norm = normalizeNewsletterImageUrl(rawUrl);
  if (/^https?:\/\//i.test(norm)) return norm;
  const base = getBaseUrl();
  return `${base}${norm.startsWith("/") ? norm : `/${norm}`}`;
}

async function assertAdmin(supabase: any, userId: string) {
  const { data } = await supabase.rpc("has_role", {
    _user_id: userId,
    _role: "admin",
  });
  if (!data) throw new Error("Admins only");
}

async function readSetting<T>(admin: any, key: string, fallback: T): Promise<T> {
  const { data } = await admin
    .from("site_settings")
    .select("value")
    .eq("key", key)
    .maybeSingle();
  return (data?.value ?? fallback) as T;
}

async function writeSetting(admin: any, key: string, value: unknown) {
  const { error } = await admin
    .from("site_settings")
    .upsert(
      { key, value, updated_at: new Date().toISOString() },
      { onConflict: "key" },
    );
  if (error) throw new Error(error.message);
}

export async function recordNewsletterTracking(
  type: "open" | "click",
  newsletterId: string,
  subscriberId?: string,
) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const tracking = await readSetting<Record<string, NewsletterCampaignMetrics>>(
    supabaseAdmin,
    "newsletter_tracking",
    {},
  );
  const current = tracking[newsletterId] ?? {
    opens: 0,
    clicks: 0,
    deliveries: 0,
  };
  const updated: NewsletterCampaignMetrics = {
    ...current,
    opens: type === "open" ? current.opens + 1 : current.opens,
    clicks: type === "click" ? current.clicks + 1 : current.clicks,
    lastActivityAt: new Date().toISOString(),
  };
  await writeSetting(supabaseAdmin, "newsletter_tracking", {
    ...tracking,
    [newsletterId]: updated,
  });
  void subscriberId;
}

async function resolveAdminRecipient(admin: any, overrideEmail?: string): Promise<string> {
  if (overrideEmail?.trim()) return overrideEmail.trim();
  const notifCfg = await readSetting<{ email?: string } | null>(
    admin,
    "admin_notifications",
    null,
  );
  if (notifCfg?.email?.trim()) return notifCfg.email.trim();
  const { data: fallbackAdmin } = await admin
    .from("user_roles")
    .select("user_id")
    .eq("role", "admin")
    .limit(1)
    .maybeSingle();
  if (fallbackAdmin?.user_id) {
    const { data: prof } = await admin
      .from("profiles")
      .select("email")
      .eq("id", fallbackAdmin.user_id)
      .maybeSingle();
    if (prof?.email) return String(prof.email).trim();
  }
  return "";
}

async function sendAdminPreviewCopy(
  admin: any,
  item: NewsletterItem,
  options?: { overrideEmail?: string; forceFreshKey?: boolean },
): Promise<{ emailSent: boolean; emailedTo: string }> {
  const recipient = await resolveAdminRecipient(admin, options?.overrideEmail);
  if (!recipient) return { emailSent: false, emailedTo: "" };

  const baseUrl = getBaseUrl();
  const templateData = buildNewsletterEmailProps(item, {
    approvalMode: true,
    baseUrl,
    resolveUrl: resolveAbsoluteEmailImageUrl,
  });

  let emailSent = false;
  try {
    const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
    const res = await sendTemplateEmail("newsletter-dispatch", recipient, {
      idempotencyKey: options?.forceFreshKey
        ? `newsletter-preview-${item.id}-${Date.now()}`
        : `newsletter-preview-${item.id}`,
      templateData,
    });
    emailSent = res.sent;
  } catch (err) {
    console.warn("[newsletter] preview email dispatch skipped/failed:", err);
  }

  try {
    const { data: adminProfile } = await admin
      .from("profiles")
      .select("id")
      .eq("email", recipient)
      .maybeSingle();
    await admin.from("sent_emails").insert({
      user_id: adminProfile?.id ?? null,
      to_email: recipient,
      subject: `[Admin Review] ${item.headline}`.slice(0, 120),
      body: `${item.summary}\n\n${templateData.sections.map((s) => `${s.heading}\n${s.body}`).join("\n\n")}`.slice(
        0,
        4000,
      ),
      kind: "admin_newsletter_preview",
    });
  } catch {
    // Non-fatal if sent_emails log fails
  }

  return { emailSent, emailedTo: recipient };
}

async function deliverNewsletterToSubscribers(
  admin: any,
  item: NewsletterItem,
): Promise<number> {
  const subscribers = await readSetting<NewsletterSubscriber[]>(
    admin,
    "newsletter_subscribers",
    [],
  );
  const active = (Array.isArray(subscribers) ? subscribers : []).filter(
    (s) => s.status === "active" && s.email,
  );
  if (active.length === 0) return 0;

  const baseUrl = getBaseUrl();
  const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");

  let delivered = 0;
  for (const sub of active.slice(0, 150)) {
    const unsubscribeUrl = `${baseUrl}/newsletter?unsubscribe=${encodeURIComponent(
      sub.unsubscribeToken,
    )}`;
    const trackingPixelUrl = `${baseUrl}/api/newsletter-track?type=open&nid=${encodeURIComponent(
      item.id,
    )}&sid=${encodeURIComponent(sub.id)}`;

    const templateData = buildNewsletterEmailProps(item, {
      approvalMode: false,
      baseUrl,
      resolveUrl: resolveAbsoluteEmailImageUrl,
      newsletterId: item.id,
      subscriberId: sub.id,
      unsubscribeUrl,
      trackingPixelUrl,
    });

    try {
      const res = await sendTemplateEmail("newsletter-dispatch", sub.email, {
        idempotencyKey: `nl-send-${item.id}-${sub.id}`,
        templateData,
      });
      if (res.sent) delivered++;
    } catch (err) {
      console.warn("[newsletter] subscriber send skipped:", sub.email, err);
    }
  }

  const tracking = await readSetting<Record<string, NewsletterCampaignMetrics>>(
    admin,
    "newsletter_tracking",
    {},
  );
  const prev = tracking[item.id] ?? { opens: 0, clicks: 0, deliveries: 0 };
  await writeSetting(admin, "newsletter_tracking", {
    ...tracking,
    [item.id]: {
      ...prev,
      deliveries: prev.deliveries + delivered,
      lastActivityAt: new Date().toISOString(),
    },
  });

  return delivered;
}

async function promoteScheduledNewsletters(admin: any, list: NewsletterItem[]): Promise<{
  list: NewsletterItem[];
  changed: boolean;
}> {
  const nowIso = new Date().toISOString();
  let changed = false;
  const newlyPublished: NewsletterItem[] = [];

  const updated = list.map((n) => {
    if (
      n.status === "pending_approval" &&
      n.scheduledFor &&
      n.scheduledFor <= nowIso
    ) {
      changed = true;
      const pub: NewsletterItem = {
        ...n,
        status: "published",
        approvedAt: n.approvedAt || nowIso,
      };
      newlyPublished.push(pub);
      return pub;
    }
    return n;
  });

  if (changed) {
    await writeSetting(admin, "newsletters", updated);
    for (const item of newlyPublished) {
      await deliverNewsletterToSubscribers(admin, item);
    }
  }

  return { list: updated, changed };
}

async function polishStructuredNewsletterWithGemini(
  baseDraft: Omit<NewsletterItem, "id" | "createdAt" | "status">,
  topic?: string,
): Promise<Partial<Omit<NewsletterItem, "id" | "createdAt" | "status">> | null> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return null;

  try {
    const { GoogleGenAI, Type } = await import("@google/genai");
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const factsContext = JSON.stringify({
      marketOverview: baseDraft.marketOverview,
      cryptoHeadlines: (baseDraft.cryptoNews ?? []).map((s) => `${s.title} (${s.source})`),
      stockHeadlines: (baseDraft.stockNews ?? []).map((s) => `${s.title} (${s.source})`),
      economyHeadlines: (baseDraft.economyNews ?? []).map((s) => `${s.title} (${s.source})`),
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [
        `Using ONLY the factual real-time headlines and market numbers below, write a concise Bloomberg/WSJ/Morning Brew style lead headline, subtitle, factual executive summary, market sentiment note, and Investing Insights (separating factual context, 2 constructive themes, and 2 balanced risks).`,
        topic ? `Editorial focus: ${topic}` : "",
        `NEVER invent prices or percentages not present in this verified context:\n${factsContext}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      config: {
        systemInstruction:
          "You are the Managing Editor of VIET AI Financial Markets Brief. Ground all prose strictly in supplied facts. Zero speculative price targets or guaranteed returns.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            sentimentNote: { type: Type.STRING },
            factualContext: { type: Type.STRING },
            bullishThemes: { type: Type.ARRAY, items: { type: Type.STRING } },
            riskWatch: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    return {
      ...(parsed.headline ? { headline: String(parsed.headline).trim() } : {}),
      ...(parsed.subtitle ? { subtitle: String(parsed.subtitle).trim() } : {}),
      ...(parsed.summary ? { summary: String(parsed.summary).trim() } : {}),
      ...(baseDraft.marketOverview && parsed.sentimentNote
        ? {
            marketOverview: {
              ...baseDraft.marketOverview,
              sentimentNote: String(parsed.sentimentNote).trim(),
            },
          }
        : {}),
      ...(parsed.factualContext
        ? {
            investingInsights: {
              factualContext: String(parsed.factualContext).trim(),
              bullishThemes: Array.isArray(parsed.bullishThemes)
                ? parsed.bullishThemes.map(String).slice(0, 3)
                : baseDraft.investingInsights?.bullishThemes ?? [],
              riskWatch: Array.isArray(parsed.riskWatch)
                ? parsed.riskWatch.map(String).slice(0, 3)
                : baseDraft.investingInsights?.riskWatch ?? [],
            },
          }
        : {}),
    };
  } catch (err) {
    console.warn("[newsletter] Gemini enrichment skipped:", err);
    return null;
  }
}

async function polishServiceGuideWithGemini(
  baseDraft: Omit<NewsletterItem, "id" | "createdAt" | "status">,
  guide: NewsletterInvestingGuide,
  topic?: string,
): Promise<Partial<Omit<NewsletterItem, "id" | "createdAt" | "status">> | null> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) return null;

  try {
    const { GoogleGenAI, Type } = await import("@google/genai");
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: { headers: { "User-Agent": "aistudio-build" } },
    });

    const guideFacts = JSON.stringify({
      serviceLabel: guide.serviceLabel,
      depositPath: guide.depositPath,
      servicePath: guide.servicePath,
      picks: guide.picks,
      steps: guide.steps,
    });

    const response = await ai.models.generateContent({
      model: "gemini-4-hydrogen",
      contents: [
        `Write a crisp institutional Bloomberg/WSJ/Morning Brew style email investing guide strictly for ONE service: "${guide.serviceLabel}".`,
        `IMPORTANT RULE: Mention ONLY "${guide.serviceLabel}" and the exact listed picks. NEVER mention, bundle, or combine any other platform services.`,
        `Instruct readers clearly to sign in on the website, deposit funds via ${guide.depositPath}, and select from the recommended ${guide.serviceLabel} list at ${guide.servicePath}.`,
        topic ? `Editorial focus: ${topic}` : "",
        `Grounded facts (never invent different product names, prices, or guaranteed returns):\n${guideFacts}`,
      ]
        .filter(Boolean)
        .join("\n\n"),
      config: {
        systemInstruction:
          "You are the Managing Editor of VIET AI. Produce factual, well-structured onboarding investment journalism strictly for the single specified service. Zero fabricated metrics or guaranteed profits.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            subtitle: { type: Type.STRING },
            summary: { type: Type.STRING },
            strategyOverview: { type: Type.STRING },
          },
        },
      },
    });

    const parsed = JSON.parse((response.text ?? "{}").trim());
    const nextSections =
      parsed.strategyOverview && baseDraft.sections?.length
        ? baseDraft.sections.map((sec, idx) =>
            idx === 0 ? { ...sec, body: String(parsed.strategyOverview).trim() } : sec,
          )
        : undefined;

    return {
      ...(parsed.headline ? { headline: String(parsed.headline).trim() } : {}),
      ...(parsed.subtitle ? { subtitle: String(parsed.subtitle).trim() } : {}),
      ...(parsed.summary ? { summary: String(parsed.summary).trim() } : {}),
      ...(nextSections
        ? {
            sections: nextSections,
            body: nextSections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n"),
          }
        : {}),
    };
  } catch (err) {
    console.warn("[newsletter] Gemini service guide enrichment skipped:", err);
    return null;
  }
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/** Public: loads all published newsletters (and executes any due scheduled dispatches). */
export const getPublishedNewslettersPublic = createServerFn({ method: "GET" }).handler(
  async () => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return [] as NewsletterItem[];
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const list = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const { list: checked } = await promoteScheduledNewsletters(
      supabaseAdmin,
      Array.isArray(list) ? list : [],
    );
    return checked.filter((n) => n.status === "published");
  },
);

/** Public: loads a single published newsletter issue by ID for "Read Online". */
export const getNewsletterByIdPublic = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return null;
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const list = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    return (
      (Array.isArray(list) ? list : []).find(
        (n) => n.id === data.id && n.status === "published",
      ) ?? null
    );
  },
);

/** Public: subscribe to the VIET AI financial newsletter with preferences + GDPR consent. */
export const subscribeNewsletterPublic = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        email: z.string().trim().email("Enter a valid email address.").max(180),
        name: z.string().trim().max(100).optional(),
        categories: z
          .array(z.enum(["crypto", "stocks", "investing", "economy"]))
          .min(1)
          .default(["crypto", "stocks", "investing", "economy"]),
        consentAccepted: z.boolean().refine((v) => v === true, {
          message: "Please accept the privacy consent to subscribe.",
        }),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const cleanEmail = data.email.toLowerCase();
    const now = new Date().toISOString();
    const fallbackSubscriber: NewsletterSubscriber = {
      id: crypto.randomUUID(),
      email: cleanEmail,
      name: data.name || undefined,
      categories: data.categories,
      status: "active",
      unsubscribeToken: crypto.randomUUID(),
      consentAccepted: true,
      createdAt: now,
    };
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return { ok: true, subscriber: fallbackSubscriber };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await readSetting<NewsletterSubscriber[]>(
      supabaseAdmin,
      "newsletter_subscribers",
      [],
    );
    const list = Array.isArray(existing) ? [...existing] : [];
    const foundIdx = list.findIndex((s) => s.email.toLowerCase() === cleanEmail);

    let subscriber: NewsletterSubscriber;
    if (foundIdx >= 0) {
      subscriber = {
        ...list[foundIdx]!,
        name: data.name || list[foundIdx]!.name,
        categories: data.categories,
        status: "active",
        consentAccepted: true,
        unsubscribedAt: undefined,
      };
      list[foundIdx] = subscriber;
    } else {
      subscriber = {
        id: crypto.randomUUID(),
        email: cleanEmail,
        name: data.name || undefined,
        categories: data.categories,
        status: "active",
        unsubscribeToken: crypto.randomUUID(),
        consentAccepted: true,
        createdAt: now,
      };
      list.unshift(subscriber);
    }

    await writeSetting(supabaseAdmin, "newsletter_subscribers", list);

    const baseUrl = getBaseUrl();
    const unsubUrl = `${baseUrl}/newsletter?unsubscribe=${encodeURIComponent(
      subscriber.unsubscribeToken,
    )}`;

    try {
      const { sendTemplateEmail } = await import("@/lib/email-templates/send-email");
      await sendTemplateEmail("account-notification", cleanEmail, {
        idempotencyKey: `nl-welcome-${subscriber.id}-${Date.now()}`,
        templateData: {
          heading: "Welcome to VIET AI Financial Briefing",
          greeting: subscriber.name ? `Hello ${subscriber.name},` : "Welcome,",
          message: `You are now subscribed to VIET AI daily briefings covering ${data.categories.join(", ")}. You can read past editions anytime in our online archive or manage preferences via the link below.`,
          ctaLabel: "Browse Archive",
          ctaUrl: `${baseUrl}/newsletter`,
          footerNote: `To unsubscribe at any time, visit ${unsubUrl}`,
        },
      });
    } catch (err) {
      console.warn("[newsletter] welcome email skipped:", err);
    }

    try {
      const { dispatchAdminAlertServer } = await import("./notify.functions");
      await dispatchAdminAlertServer({
        category: "engagement",
        title: `New Newsletter Subscriber: ${cleanEmail}`,
        summary: `Subscribed to topics: ${data.categories.join(", ")}`,
        details: [
          { label: "Email", value: cleanEmail },
          ...(subscriber.name ? [{ label: "Name", value: subscriber.name }] : []),
          { label: "Topics", value: data.categories.join(", ") },
        ],
      });
    } catch (err) {
      console.warn("[newsletter] admin alert skipped:", err);
    }

    return { ok: true, subscriber };
  });

/** Public: one-click unsubscribe via token. */
export const unsubscribeNewsletterPublic = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        token: z.string().trim().min(4).max(160),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (!process.env["SUPABASE_URL"] || !process.env["SUPABASE_SERVICE_ROLE_KEY"]) {
      return { ok: true, email: data.token };
    }
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await readSetting<NewsletterSubscriber[]>(
      supabaseAdmin,
      "newsletter_subscribers",
      [],
    );
    const list = Array.isArray(existing) ? [...existing] : [];
    const idx = list.findIndex(
      (s) =>
        s.unsubscribeToken === data.token ||
        s.email.toLowerCase() === data.token.toLowerCase(),
    );
    if (idx < 0) {
      return { ok: false, email: "" };
    }
    const now = new Date().toISOString();
    list[idx] = {
      ...list[idx]!,
      status: "unsubscribed",
      unsubscribedAt: now,
    };
    await writeSetting(supabaseAdmin, "newsletter_subscribers", list);

    try {
      const { dispatchAdminAlertServer } = await import("./notify.functions");
      await dispatchAdminAlertServer({
        category: "engagement",
        title: `Newsletter Unsubscribe: ${list[idx]!.email}`,
        summary: "Subscriber opted out via unsubscribe link.",
        details: [{ label: "Email", value: list[idx]!.email }],
      });
    } catch {
      // non-fatal
    }

    return { ok: true, email: list[idx]!.email };
  });

/** Admin: load all newsletters + daily config; auto-composes live daily briefing when enabled & due. */
export const getNewslettersAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const rawList = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const { list: promotedList } = await promoteScheduledNewsletters(
      supabaseAdmin,
      Array.isArray(rawList) ? rawList : [],
    );

    const cfg = {
      ...DEFAULT_DAILY_CFG,
      ...(await readSetting<Partial<NewsletterDailyConfig>>(
        supabaseAdmin,
        "newsletter_daily_cfg",
        DEFAULT_DAILY_CFG,
      )),
    };

    const today = todayKey();
    let updatedList = [...promotedList];
    let updatedCfg = cfg;
    let autoComposedToday: NewsletterItem | null = null;

    if (cfg.dailyAutoEnabled && cfg.lastDailyDate !== today) {
      try {
        const snapshot = await collectLiveFinancialSnapshot(false);
        const draftBase = buildStructuredNewsletterFromFeed(snapshot, {
          category: cfg.defaultCategory || "ai_systems",
          hugeAmount: cfg.autoHugeAmount,
          autoDaily: true,
        });
        const item: NewsletterItem = {
          ...draftBase,
          id: crypto.randomUUID(),
          status: "pending_approval",
          createdAt: new Date().toISOString(),
        };
        const mailRes = await sendAdminPreviewCopy(supabaseAdmin, item);
        item.emailedTo = mailRes.emailedTo || undefined;
        item.emailedAdminAt = new Date().toISOString();
        item.emailSent = mailRes.emailSent;

        updatedList = [item, ...updatedList].slice(0, 100);
        updatedCfg = { ...cfg, lastDailyDate: today };
        autoComposedToday = item;
        await writeSetting(supabaseAdmin, "newsletters", updatedList);
        await writeSetting(supabaseAdmin, "newsletter_daily_cfg", updatedCfg);
      } catch (err) {
        console.warn("[newsletter] daily auto compose failed:", err);
      }
    }

    return {
      items: updatedList,
      config: updatedCfg,
      autoComposedToday,
    };
  });

/** Member: returns ONLY admin-approved & published newsletters. */
export const getPublishedNewsletters = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const list = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const { list: checked } = await promoteScheduledNewsletters(
      supabaseAdmin,
      Array.isArray(list) ? list : [],
    );
    return checked.filter((n) => n.status === "published");
  });

/** Admin: collect live market quotes + RSS news and compose a full Sections A-H edition. */
export const generateDailyBriefingAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        category: categorySchema.default("ai_systems"),
        topic: z.string().max(300).optional(),
        useAi: z.boolean().default(true),
        scheduledFor: z.string().max(60).optional(),
        overrideAdminEmail: z.string().email().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const snapshot = await collectLiveFinancialSnapshot(true);
    let draftBase = buildStructuredNewsletterFromFeed(snapshot, {
      category: data.category,
      topic: data.topic,
    });

    if (data.useAi) {
      const polish = await polishStructuredNewsletterWithGemini(draftBase, data.topic);
      if (polish) {
        draftBase = { ...draftBase, ...polish };
      }
    }

    const item: NewsletterItem = {
      ...draftBase,
      id: crypto.randomUUID(),
      status: "pending_approval",
      scheduledFor: data.scheduledFor?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const mailRes = await sendAdminPreviewCopy(supabaseAdmin, item, {
      overrideEmail: data.overrideAdminEmail,
      forceFreshKey: true,
    });
    item.emailedTo = mailRes.emailedTo || undefined;
    item.emailedAdminAt = new Date().toISOString();
    item.emailSent = mailRes.emailSent;

    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const next = [item, ...(Array.isArray(existing) ? existing : [])].slice(0, 100);
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { item, emailSent: mailRes.emailSent, emailedTo: mailRes.emailedTo };
  });

/** Admin: send an instant preview copy of ANY saved or draft newsletter to the Admin Notification Email. */
export const sendNewsletterPreviewToAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().optional(),
        overrideAdminEmail: z.string().email().optional(),
        draft: z
          .object({
            category: categorySchema,
            serviceType: serviceTypeSchema.optional(),
            investingGuide: investingGuideSchema.optional(),
            headline: z.string().min(1).max(220),
            subtitle: z.string().max(260).default(""),
            summary: z.string().max(1500).default(""),
            body: z.string().max(24000).default(""),
            highlightLabel: z.string().max(80).default(""),
            highlightValue: z.string().max(80).default(""),
            images: z.array(z.string().max(600)).default([]),
          })
          .optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    let targetItem: NewsletterItem | null = null;
    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const list = Array.isArray(existing) ? [...existing] : [];

    if (data.id) {
      targetItem = list.find((n) => n.id === data.id) ?? null;
    }

    if (!targetItem && data.draft) {
      const built = buildBrandedNewsletterDraft({
        category: data.draft.category,
        headline: data.draft.headline,
        subtitle: data.draft.subtitle,
        summary: data.draft.summary,
        body: data.draft.body,
        highlightLabel: data.draft.highlightLabel,
        highlightValue: data.draft.highlightValue,
        images: data.draft.images,
      });
      targetItem = {
        ...built,
        serviceType: data.draft.serviceType ?? data.draft.investingGuide?.serviceKey,
        investingGuide: data.draft.investingGuide,
        id: data.id || `preview-${crypto.randomUUID()}`,
        status: "pending_approval",
        createdAt: new Date().toISOString(),
      };
    }

    if (!targetItem) {
      throw new Error("Select or compose a newsletter first before sending a preview.");
    }

    const res = await sendAdminPreviewCopy(supabaseAdmin, targetItem, {
      overrideEmail: data.overrideAdminEmail,
      forceFreshKey: true,
    });

    if (!res.emailedTo) {
      throw new Error(
        "No Admin Notification Email configured. Set it under Admin > Settings > Admin Notifications.",
      );
    }

    if (data.id) {
      const updatedList = list.map((n) =>
        n.id === data.id
          ? {
              ...n,
              emailedTo: res.emailedTo,
              emailedAdminAt: new Date().toISOString(),
              emailSent: res.emailSent,
            }
          : n,
      );
      await writeSetting(supabaseAdmin, "newsletters", updatedList);
    }

    return {
      ok: true,
      emailSent: res.emailSent,
      emailedTo: res.emailedTo,
    };
  });

/** Admin: compose a custom or template newsletter (enters pending_approval & emails preview copy to admin). */
export const composeNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        category: categorySchema,
        serviceType: serviceTypeSchema.optional(),
        investingGuide: investingGuideSchema.optional(),
        headline: z.string().max(220).optional(),
        subtitle: z.string().max(260).optional(),
        summary: z.string().max(1500).optional(),
        body: z.string().max(24000).optional(),
        sections: z.array(sectionSchema).max(10).optional(),
        highlightLabel: z.string().max(80).optional(),
        highlightValue: z.string().max(80).optional(),
        hugeAmount: z.number().min(0).max(1_000_000_000).optional(),
        images: z.array(z.string().min(1).max(600)).min(1).max(12).optional(),
        topic: z.string().max(300).optional(),
        useAi: z.boolean().optional(),
        scheduledFor: z.string().max(60).optional(),
        overrideAdminEmail: z.string().email().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // When no manual body and NOT a dedicated single-service investing guide, blend live market snapshot
    let structuredDraft: Omit<NewsletterItem, "id" | "createdAt" | "status"> | null = null;
    if (!data.investingGuide && !data.body?.trim() && !data.sections?.length) {
      try {
        const snapshot = await collectLiveFinancialSnapshot(false);
        structuredDraft = buildStructuredNewsletterFromFeed(snapshot, {
          category: data.category,
          headline: data.headline,
          subtitle: data.subtitle,
          hugeAmount: data.hugeAmount,
          topic: data.topic,
        });
        if (data.useAi) {
          const polish = await polishStructuredNewsletterWithGemini(structuredDraft, data.topic);
          if (polish) structuredDraft = { ...structuredDraft, ...polish };
        }
      } catch {
        // Fallback to offline branded draft below
      }
    }

    const mixedImages =
      data.images && data.images.length > 0
        ? data.images.slice(0, 3)
        : pickMixedRandomImages(data.category, 3);

    let draftBase =
      structuredDraft ??
      buildBrandedNewsletterDraft({
        category: data.category,
        headline: data.headline?.trim(),
        subtitle: data.subtitle?.trim(),
        summary: data.summary?.trim(),
        body: data.body?.trim(),
        sections: data.sections,
        highlightLabel: data.highlightLabel?.trim(),
        highlightValue: data.highlightValue?.trim(),
        hugeAmount: data.hugeAmount,
        images: mixedImages,
      });

    if (data.investingGuide && data.useAi) {
      const guidePolish = await polishServiceGuideWithGemini(
        draftBase,
        data.investingGuide,
        data.topic,
      );
      if (guidePolish) {
        draftBase = { ...draftBase, ...guidePolish };
      }
    }

    if (data.summary?.trim() && !data.useAi) draftBase.summary = data.summary.trim();
    if (data.headline?.trim() && !data.useAi) draftBase.headline = data.headline.trim();
    if (data.subtitle?.trim() && !data.useAi) draftBase.subtitle = data.subtitle.trim();

    const item: NewsletterItem = {
      ...draftBase,
      ...(data.serviceType || data.investingGuide
        ? { serviceType: data.serviceType ?? data.investingGuide?.serviceKey }
        : {}),
      ...(data.investingGuide ? { investingGuide: data.investingGuide } : {}),
      id: crypto.randomUUID(),
      status: "pending_approval",
      scheduledFor: data.scheduledFor?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const mailRes = await sendAdminPreviewCopy(supabaseAdmin, item, {
      overrideEmail: data.overrideAdminEmail,
      forceFreshKey: Boolean(data.investingGuide),
    });
    item.emailedTo = mailRes.emailedTo || undefined;
    item.emailedAdminAt = new Date().toISOString();
    item.emailSent = mailRes.emailSent;

    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const next = [item, ...(Array.isArray(existing) ? existing : [])].slice(0, 100);
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { item, emailSent: mailRes.emailSent, emailedTo: mailRes.emailedTo };
  });

/** Admin: edit a draft or published newsletter (headlines, stories, market cards, schedule, images). */
export const updateNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        category: categorySchema.optional(),
        serviceType: serviceTypeSchema.optional(),
        investingGuide: investingGuideSchema.optional(),
        headline: z.string().trim().min(1).max(220),
        subtitle: z.string().trim().max(260).default(""),
        summary: z.string().trim().max(1500).default(""),
        body: z.string().trim().min(1).max(24000),
        sections: z.array(sectionSchema).max(10).optional(),
        highlightLabel: z.string().trim().max(80).default(""),
        highlightValue: z.string().trim().max(80).default(""),
        images: z.array(z.string().min(1).max(600)).min(1).max(12),
        scheduledFor: z.string().max(60).optional(),
        cryptoNews: z.array(newsStorySchema).max(6).optional(),
        stockNews: z.array(newsStorySchema).max(6).optional(),
        economyNews: z.array(newsStorySchema).max(6).optional(),
        marketOverviewCards: z.array(marketCardSchema).max(8).optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const next = (Array.isArray(existing) ? existing : []).map((n) => {
      if (n.id !== data.id) return n;
      const cat = data.category ?? n.category;
      const updatedBase: NewsletterItem = {
        ...n,
        category: cat,
        ...(data.serviceType ? { serviceType: data.serviceType } : {}),
        ...(data.investingGuide ? { investingGuide: data.investingGuide } : {}),
        headline: data.headline,
        subtitle: data.subtitle,
        summary: data.summary,
        body: data.body,
        highlightLabel: data.highlightLabel,
        highlightValue: data.highlightValue,
        images: data.images.map(normalizeNewsletterImageUrl),
        scheduledFor: data.scheduledFor?.trim() || undefined,
        ...(data.cryptoNews ? { cryptoNews: data.cryptoNews } : {}),
        ...(data.stockNews ? { stockNews: data.stockNews } : {}),
        ...(data.economyNews ? { economyNews: data.economyNews } : {}),
        ...(data.marketOverviewCards && n.marketOverview
          ? {
              marketOverview: {
                ...n.marketOverview,
                cards: data.marketOverviewCards,
              },
            }
          : {}),
      };
      const sections = data.sections
        ? attachMixedImagesToSections(data.sections, updatedBase.images, cat)
        : parseNewsletterSections({ ...updatedBase, sections: undefined });
      return { ...updatedBase, sections };
    });
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { ok: true };
  });

/** Admin: approve a pending newsletter, publish to Archive, notify members, and email all active subscribers. */
export const approveAndPublishNewsletter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    let publishedItem: NewsletterItem | null = null;
    const stamp = new Date().toISOString();
    const next = (Array.isArray(existing) ? existing : []).map((n) => {
      if (n.id !== data.id) return n;
      publishedItem = { ...n, status: "published", approvedAt: stamp };
      return publishedItem;
    });
    await writeSetting(supabaseAdmin, "newsletters", next);

    let deliveredCount = 0;
    if (publishedItem) {
      const notifs = await readSetting<
        { id: string; userId: string | null; title: string; body: string; createdAt: string }[]
      >(supabaseAdmin, "member_notifications", []);
      const notifRow = {
        id: crypto.randomUUID(),
        userId: null,
        title: (publishedItem as NewsletterItem).headline,
        body:
          (publishedItem as NewsletterItem).summary ||
          (publishedItem as NewsletterItem).subtitle,
        createdAt: stamp,
      };
      await writeSetting(
        supabaseAdmin,
        "member_notifications",
        [notifRow, ...(Array.isArray(notifs) ? notifs : [])].slice(0, 500),
      );
      deliveredCount = await deliverNewsletterToSubscribers(supabaseAdmin, publishedItem);
    }

    return { ok: true, item: publishedItem, deliveredCount };
  });

/** Admin: delete a newsletter draft or published issue. */
export const deleteNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const existing = await readSetting<NewsletterItem[]>(supabaseAdmin, "newsletters", []);
    const next = (Array.isArray(existing) ? existing : []).filter((n) => n.id !== data.id);
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { ok: true };
  });

/** Admin: update daily auto-newsletter settings. */
export const saveNewsletterDailyConfig = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        dailyAutoEnabled: z.boolean(),
        defaultCategory: categorySchema,
        autoHugeAmount: z.number().min(1000).max(1_000_000_000),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const prev = await readSetting<Partial<NewsletterDailyConfig>>(
      supabaseAdmin,
      "newsletter_daily_cfg",
      DEFAULT_DAILY_CFG,
    );
    const next: NewsletterDailyConfig = {
      ...prev,
      dailyAutoEnabled: data.dailyAutoEnabled,
      defaultCategory: data.defaultCategory,
      autoHugeAmount: data.autoHugeAmount,
    };
    await writeSetting(supabaseAdmin, "newsletter_daily_cfg", next);
    return { ok: true, config: next };
  });

/** Admin: load subscriber list & open/click campaign tracking metrics. */
export const getSubscribersAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [subscribers, metricsByNewsletter] = await Promise.all([
      readSetting<NewsletterSubscriber[]>(supabaseAdmin, "newsletter_subscribers", []),
      readSetting<Record<string, NewsletterCampaignMetrics>>(
        supabaseAdmin,
        "newsletter_tracking",
        {},
      ),
    ]);
    const list = Array.isArray(subscribers) ? subscribers : [];
    const totalActive = list.filter((s) => s.status === "active").length;
    const totalUnsubscribed = list.filter((s) => s.status === "unsubscribed").length;
    return {
      subscribers: list,
      metricsByNewsletter: metricsByNewsletter ?? {},
      totalActive,
      totalUnsubscribed,
    };
  });

/** Admin: remove a subscriber from the list. */
export const removeSubscriberAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const subscribers = await readSetting<NewsletterSubscriber[]>(
      supabaseAdmin,
      "newsletter_subscribers",
      [],
    );
    const next = (Array.isArray(subscribers) ? subscribers : []).filter(
      (s) => s.id !== data.id,
    );
    await writeSetting(supabaseAdmin, "newsletter_subscribers", next);
    return { ok: true };
  });
