import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  NEWSLETTER_CATEGORY_META,
  attachMixedImagesToSections,
  buildBrandedNewsletterDraft,
  buildNewsletterEmailProps,
  formatNewsletterMoney,
  normalizeNewsletterImageUrl,
  parseNewsletterSections,
  pickMixedRandomImages,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterItem,
  type NewsletterSection,
} from "./newsletter-assets";

const SITE = "https://vietai.dev";

const categorySchema = z.enum([
  "ai_systems",
  "world_crypto",
  "huge_investment",
  "withdrawals",
]);

const sectionSchema = z.object({
  heading: z.string().trim().min(1).max(200),
  body: z.string().trim().min(1).max(6000),
  image: z.string().max(600).optional(),
  caption: z.string().max(400).optional(),
});

const DEFAULT_DAILY_CFG: NewsletterDailyConfig = {
  dailyAutoEnabled: true,
  defaultCategory: "ai_systems",
  autoHugeAmount: 2500000,
};

function resolveAbsoluteEmailImageUrl(rawUrl: string): string {
  const norm = normalizeNewsletterImageUrl(rawUrl);
  if (/^https?:\/\//i.test(norm)) return norm;
  const base = (process.env["APP_URL"] || SITE).replace(/\/$/, "");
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

async function sendAdminPreviewCopy(
  admin: any,
  item: NewsletterItem,
  overrideEmail?: string,
): Promise<{ emailSent: boolean; emailedTo: string }> {
  const notifCfg = await readSetting<{ email?: string } | null>(
    admin,
    "admin_notifications",
    null,
  );
  const recipient = (overrideEmail ?? notifCfg?.email ?? "").trim();
  if (!recipient) return { emailSent: false, emailedTo: "" };

  const templateData = buildNewsletterEmailProps(item, {
    approvalMode: true,
    baseUrl: (process.env["APP_URL"] || SITE).replace(/\/$/, ""),
    resolveUrl: resolveAbsoluteEmailImageUrl,
  });

  let emailSent = false;
  try {
    const { sendTemplateEmail } = await import(
      "@/lib/email-templates/send-email"
    );
    const res = await sendTemplateEmail("newsletter-dispatch", recipient, {
      idempotencyKey: `newsletter-preview-${item.id}`,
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
      body: `${item.summary}\n\n${templateData.sections.map((s) => `${s.heading}\n${s.body}`).join("\n\n")}`.slice(0, 4000),
      kind: "admin_newsletter_preview",
    });
  } catch {
    // Non-fatal if sent_emails log fails
  }

  return { emailSent, emailedTo: recipient };
}

async function generateNewsletterCopyWithGemini(params: {
  category: NewsletterCategory;
  topic?: string;
  hugeAmount?: number;
}): Promise<{
  headline: string;
  subtitle: string;
  summary: string;
  sections: NewsletterSection[];
  body: string;
  highlightLabel: string;
  highlightValue: string;
}> {
  const apiKey = process.env["GEMINI_API_KEY"];
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Check Settings > Secrets or compose with Branded Template.",
    );
  }
  const { GoogleGenAI, Type } = await import("@google/genai");
  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
  const amtText = formatNewsletterMoney(params.hugeAmount ?? 2500000);
  const prompt = [
    `Write a long-form, institutional-grade VIET AI investor research & operations newsletter (~750 to 950 words across 5 detailed sections).`,
    `Category: ${params.category}`,
    params.topic ? `Specific focus / angle: ${params.topic}` : "",
    params.category === "huge_investment"
      ? `Featured institutional allocation / mandate size: ${amtText}`
      : "",
    params.category === "withdrawals"
      ? `Include detailed member payout settlement verification, multi-rail crypto/wire execution, and Treasury liquidity progress.`
      : "",
    `Structure: Return a crisp executive summary plus exactly 5 distinct numbered sections ("01. ...", "02. ...", etc.), where each section body has 2 rich, substantive paragraphs separated by \\n\\n.`,
    `Tone: Authoritative Swiss private-wealth & quantitative AI desk prose. Zero hype or emojis. Output JSON matching schema.`,
  ]
    .filter(Boolean)
    .join("\n");

  const response = await ai.models.generateContent({
    model: "gemini-4-hydrogen",
    contents: prompt,
    config: {
      systemInstruction:
        "You are the Chief Editorial Strategist at VIET AI, authoring long-form daily institutional dispatches.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          headline: { type: Type.STRING },
          subtitle: { type: Type.STRING },
          summary: { type: Type.STRING },
          highlightLabel: { type: Type.STRING },
          highlightValue: { type: Type.STRING },
          sections: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                heading: { type: Type.STRING },
                body: { type: Type.STRING },
              },
            },
          },
        },
      },
    },
  });
  const parsed = JSON.parse((response.text ?? "{}").trim());
  const rawSections = Array.isArray(parsed.sections) ? parsed.sections : [];
  const cleanSections: NewsletterSection[] = rawSections
    .filter((s: any) => s?.heading && s?.body)
    .map((s: any) => ({
      heading: String(s.heading).trim(),
      body: String(s.body).trim(),
    }));

  if (!parsed.headline || cleanSections.length === 0) {
    throw new Error("Gemini returned an incomplete newsletter draft.");
  }

  return {
    headline: String(parsed.headline),
    subtitle: String(parsed.subtitle ?? "VIET AI Institutional Dispatch"),
    summary: String(parsed.summary ?? ""),
    sections: cleanSections,
    body: cleanSections.map((s) => `## ${s.heading}\n${s.body}`).join("\n\n"),
    highlightLabel: String(parsed.highlightLabel ?? "Featured Metric"),
    highlightValue: String(parsed.highlightValue ?? amtText),
  };
}

function todayKey() {
  return new Date().toISOString().slice(0, 10);
}

/** Admin: load all newsletters + daily config; auto-composes today's draft when enabled & due. */
export const getNewslettersAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const list = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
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
    let updatedList = Array.isArray(list) ? [...list] : [];
    let updatedCfg = cfg;
    let autoComposedToday: NewsletterItem | null = null;

    if (cfg.dailyAutoEnabled && cfg.lastDailyDate !== today) {
      const rotCats: NewsletterCategory[] = [
        "ai_systems",
        "world_crypto",
        "huge_investment",
        "withdrawals",
      ];
      const dayNum = Math.floor(Date.now() / 86_400_000);
      const chosenCat =
        cfg.defaultCategory || rotCats[dayNum % rotCats.length]!;
      const mixedImages = pickMixedRandomImages(chosenCat, 3);
      const draftBase = buildBrandedNewsletterDraft({
        category: chosenCat,
        hugeAmount: cfg.autoHugeAmount,
        images: mixedImages,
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
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const list = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
    );
    return (Array.isArray(list) ? list : []).filter(
      (n) => n.status === "published",
    );
  });

/** Admin: compose a new newsletter (always enters pending_approval and emails preview copy to admin setup email). */
export const composeNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        category: categorySchema,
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
        overrideAdminEmail: z.string().email().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );

    const aiCopy = data.useAi
      ? await generateNewsletterCopyWithGemini({
          category: data.category,
          topic: data.topic,
          hugeAmount: data.hugeAmount,
        })
      : null;

    const mixedImages =
      data.images && data.images.length > 0
        ? data.images.slice(0, 3)
        : pickMixedRandomImages(data.category, 3);

    const draftBase = buildBrandedNewsletterDraft({
      category: data.category,
      headline: data.headline?.trim() || aiCopy?.headline,
      subtitle: data.subtitle?.trim() || aiCopy?.subtitle,
      summary: data.summary?.trim() || aiCopy?.summary,
      body: data.body?.trim() || aiCopy?.body,
      sections: data.sections ?? aiCopy?.sections,
      highlightLabel: data.highlightLabel?.trim() || aiCopy?.highlightLabel,
      highlightValue: data.highlightValue?.trim() || aiCopy?.highlightValue,
      hugeAmount: data.hugeAmount,
      images: mixedImages,
    });

    const item: NewsletterItem = {
      ...draftBase,
      id: crypto.randomUUID(),
      status: "pending_approval",
      createdAt: new Date().toISOString(),
    };

    const mailRes = await sendAdminPreviewCopy(
      supabaseAdmin,
      item,
      data.overrideAdminEmail,
    );
    item.emailedTo = mailRes.emailedTo || undefined;
    item.emailedAdminAt = new Date().toISOString();
    item.emailSent = mailRes.emailSent;

    const existing = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
    );
    const next = [item, ...(Array.isArray(existing) ? existing : [])].slice(
      0,
      100,
    );
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { item, emailSent: mailRes.emailSent, emailedTo: mailRes.emailedTo };
  });

/** Admin: edit a draft newsletter before approving & sending to users. */
export const updateNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) =>
    z
      .object({
        id: z.string().min(1),
        category: categorySchema.optional(),
        headline: z.string().trim().min(1).max(220),
        subtitle: z.string().trim().max(260).default(""),
        summary: z.string().trim().max(1500).default(""),
        body: z.string().trim().min(1).max(24000),
        sections: z.array(sectionSchema).max(10).optional(),
        highlightLabel: z.string().trim().max(80).default(""),
        highlightValue: z.string().trim().max(80).default(""),
        images: z.array(z.string().min(1).max(600)).min(1).max(12),
      })
      .parse(d),
  )
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const existing = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
    );
    const next = (Array.isArray(existing) ? existing : []).map((n) => {
      if (n.id !== data.id) return n;
      const cat = data.category ?? n.category;
      const updatedBase: NewsletterItem = {
        ...n,
        category: cat,
        headline: data.headline,
        subtitle: data.subtitle,
        summary: data.summary,
        body: data.body,
        highlightLabel: data.highlightLabel,
        highlightValue: data.highlightValue,
        images: data.images.map(normalizeNewsletterImageUrl),
      };
      const sections = data.sections
        ? attachMixedImagesToSections(data.sections, updatedBase.images, cat)
        : parseNewsletterSections({ ...updatedBase, sections: undefined });
      return { ...updatedBase, sections };
    });
    await writeSetting(supabaseAdmin, "newsletters", next);
    return { ok: true };
  });

/** Admin: approve a pending newsletter and publish it to all users (also broadcasts in-app notification). */
export const approveAndPublishNewsletter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const existing = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
    );
    let publishedItem: NewsletterItem | null = null;
    const stamp = new Date().toISOString();
    const next = (Array.isArray(existing) ? existing : []).map((n) => {
      if (n.id !== data.id) return n;
      publishedItem = { ...n, status: "published", approvedAt: stamp };
      return publishedItem;
    });
    await writeSetting(supabaseAdmin, "newsletters", next);

    if (publishedItem) {
      const notifs = await readSetting<
        { id: string; userId: string | null; title: string; body: string; createdAt: string }[]
      >(supabaseAdmin, "member_notifications", []);
      const notifRow = {
        id: crypto.randomUUID(),
        userId: null,
        title: (publishedItem as NewsletterItem).headline,
        body: (publishedItem as NewsletterItem).summary || (publishedItem as NewsletterItem).subtitle,
        createdAt: stamp,
      };
      await writeSetting(
        supabaseAdmin,
        "member_notifications",
        [notifRow, ...(Array.isArray(notifs) ? notifs : [])].slice(0, 500),
      );
    }

    return { ok: true, item: publishedItem };
  });

/** Admin: delete a newsletter draft or published issue. */
export const deleteNewsletterAdmin = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().min(1) }).parse(d))
  .handler(async ({ data, context }) => {
    await assertAdmin(context.supabase, context.userId);
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
    const existing = await readSetting<NewsletterItem[]>(
      supabaseAdmin,
      "newsletters",
      [],
    );
    const next = (Array.isArray(existing) ? existing : []).filter(
      (n) => n.id !== data.id,
    );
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
    const { supabaseAdmin } = await import(
      "@/integrations/supabase/client.server"
    );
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
