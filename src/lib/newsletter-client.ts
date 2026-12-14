import {
  approveAndPublishNewsletter,
  composeNewsletterAdmin,
  deleteNewsletterAdmin,
  generateDailyBriefingAdmin,
  getNewslettersAdmin,
  getPublishedNewsletters,
  getSubscribersAdmin,
  removeSubscriberAdmin,
  saveNewsletterDailyConfig,
  sendNewsletterPreviewToAdmin,
  updateNewsletterAdmin,
  type NewsletterCampaignMetrics,
  type NewsletterSubscriber,
} from "./newsletter.functions";
import {
  NEWSLETTER_SERVICE_ORDER,
  buildBrandedNewsletterDraft,
  buildServiceGuideNewsletterDraft,
  pickMixedRandomImages,
  parseNewsletterSections,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterGuidePick,
  type NewsletterInvestingGuide,
  type NewsletterItem,
  type NewsletterSection,
  type NewsletterServiceKey,
} from "./newsletter-assets";
import {
  useStore,
  type Bot,
  type InvestmentPlan,
  type MiningPlan,
  type Signal,
  type Trader,
} from "./store";

export type { NewsletterSubscriber, NewsletterCampaignMetrics };

const LS_ITEMS_KEY = "vietai-newsletters-local-v1";
const LS_CFG_KEY = "vietai-newsletter-daily-cfg-v1";

const DEFAULT_CFG: NewsletterDailyConfig = {
  dailyAutoEnabled: true,
  defaultCategory: "ai_systems",
  autoHugeAmount: 2500000,
};

function readLocalItems(): NewsletterItem[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LS_ITEMS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalItems(items: NewsletterItem[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_ITEMS_KEY, JSON.stringify(items.slice(0, 100)));
  } catch {
    // ignore storage errors
  }
}

function readLocalCfg(): NewsletterDailyConfig {
  if (typeof window === "undefined") return DEFAULT_CFG;
  try {
    const raw = window.localStorage.getItem(LS_CFG_KEY);
    return raw ? { ...DEFAULT_CFG, ...JSON.parse(raw) } : DEFAULT_CFG;
  } catch {
    return DEFAULT_CFG;
  }
}

function writeLocalCfg(cfg: NewsletterDailyConfig) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(LS_CFG_KEY, JSON.stringify(cfg));
  } catch {
    // ignore
  }
}

function logLocalAdminPreviewEmail(item: NewsletterItem, overrideAdminEmail?: string) {
  const st = useStore.getState();
  const recipient = (
    overrideAdminEmail ||
    st.settings.adminNotifications?.email ||
    st.users.find((u) => u.role === "admin")?.email ||
    "notifymail3@gmail.com"
  ).trim();
  const admins = st.users.filter((u) => u.role === "admin");
  const stamp = new Date().toISOString();
  const sections = parseNewsletterSections(item);
  useStore.setState({
    sentEmails: [
      {
        id: crypto.randomUUID(),
        to: recipient,
        userId: admins[0]?.id ?? null,
        subject: `[Admin Review] ${item.headline}`,
        body: `${item.subtitle}\n\n${item.summary}\n\n${sections.map((s) => `${s.heading}\n${s.body}`).join("\n\n")}`,
        template: "newsletter-dispatch",
        createdAt: stamp,
      },
      ...st.sentEmails,
    ],
    notifications: [
      ...admins.map((a) => ({
        id: crypto.randomUUID(),
        userId: a.id,
        title: `Newsletter draft ready (${item.category.replace(/_/g, " ")})`,
        body: `"${item.headline}" was composed and copied to ${recipient} for review.`,
        read: false,
        createdAt: stamp,
      })),
      ...st.notifications,
    ],
  });
  return { emailedTo: recipient, emailSent: true };
}

export async function loadAdminNewsletters(): Promise<{
  items: NewsletterItem[];
  config: NewsletterDailyConfig;
  autoComposedToday: NewsletterItem | null;
}> {
  try {
    return await getNewslettersAdmin({});
  } catch {
    const cfg = readLocalCfg();
    let items = readLocalItems();
    let autoComposedToday: NewsletterItem | null = null;
    const today = new Date().toISOString().slice(0, 10);
    if (cfg.dailyAutoEnabled && cfg.lastDailyDate !== today) {
      const rots: NewsletterCategory[] = [
        "ai_systems",
        "world_crypto",
        "huge_investment",
        "withdrawals",
      ];
      const cat = cfg.defaultCategory || rots[Math.floor(Date.now() / 86_400_000) % rots.length]!;
      const draft = buildBrandedNewsletterDraft({
        category: cat,
        hugeAmount: cfg.autoHugeAmount,
        images: pickMixedRandomImages(cat, 3),
        autoDaily: true,
      });
      const item: NewsletterItem = {
        ...draft,
        id: crypto.randomUUID(),
        status: "pending_approval",
        createdAt: new Date().toISOString(),
      };
      const mail = logLocalAdminPreviewEmail(item);
      item.emailedTo = mail.emailedTo;
      item.emailedAdminAt = new Date().toISOString();
      item.emailSent = mail.emailSent;
      items = [item, ...items];
      writeLocalItems(items);
      writeLocalCfg({ ...cfg, lastDailyDate: today });
      autoComposedToday = item;
    }
    return { items, config: readLocalCfg(), autoComposedToday };
  }
}

export async function loadPublishedNewsletters(): Promise<NewsletterItem[]> {
  try {
    return await getPublishedNewsletters({});
  } catch {
    return readLocalItems().filter((n) => n.status === "published");
  }
}

export async function generateLiveAdminBriefing(input: {
  category: NewsletterCategory;
  topic?: string;
  useAi?: boolean;
  scheduledFor?: string;
  overrideAdminEmail?: string;
}): Promise<{ item: NewsletterItem; emailSent: boolean; emailedTo: string }> {
  return await generateDailyBriefingAdmin({
    data: {
      category: input.category,
      topic: input.topic,
      useAi: input.useAi ?? true,
      scheduledFor: input.scheduledFor,
      overrideAdminEmail: input.overrideAdminEmail,
    },
  });
}

export async function sendAdminNewsletterPreview(input: {
  id?: string;
  overrideAdminEmail?: string;
  draft?: {
    category: NewsletterCategory;
    serviceType?: NewsletterServiceKey;
    investingGuide?: NewsletterInvestingGuide;
    headline: string;
    subtitle: string;
    summary: string;
    body: string;
    highlightLabel: string;
    highlightValue: string;
    images: string[];
  };
}): Promise<{ ok: boolean; emailSent: boolean; emailedTo: string }> {
  return await sendNewsletterPreviewToAdmin({ data: input });
}

export async function composeAdminNewsletter(input: {
  category: NewsletterCategory;
  serviceType?: NewsletterServiceKey;
  investingGuide?: NewsletterInvestingGuide;
  headline?: string;
  subtitle?: string;
  summary?: string;
  body?: string;
  sections?: NewsletterSection[];
  highlightLabel?: string;
  highlightValue?: string;
  hugeAmount?: number;
  images?: string[];
  topic?: string;
  useAi?: boolean;
  scheduledFor?: string;
  overrideAdminEmail?: string;
}): Promise<{ item: NewsletterItem; emailSent: boolean; emailedTo: string }> {
  try {
    return await composeNewsletterAdmin({ data: input });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "";
    if (
      input.useAi &&
      (msg.includes("GEMINI_API_KEY") ||
        msg.includes("Gemini") ||
        msg.includes("PERMISSION_DENIED") ||
        msg.includes("API_KEY_INVALID") ||
        msg.includes("RESOURCE_EXHAUSTED"))
    ) {
      throw err;
    }
    const draft = buildBrandedNewsletterDraft({
      category: input.category,
      headline: input.headline,
      subtitle: input.subtitle,
      summary: input.summary,
      body: input.body,
      sections: input.sections,
      highlightLabel: input.highlightLabel,
      highlightValue: input.highlightValue,
      hugeAmount: input.hugeAmount,
      images:
        input.images && input.images.length > 0
          ? input.images
          : pickMixedRandomImages(input.category, 3),
    });
    const item: NewsletterItem = {
      ...draft,
      ...(input.serviceType || input.investingGuide
        ? { serviceType: input.serviceType ?? input.investingGuide?.serviceKey }
        : {}),
      ...(input.investingGuide ? { investingGuide: input.investingGuide } : {}),
      id: crypto.randomUUID(),
      status: "pending_approval",
      scheduledFor: input.scheduledFor,
      createdAt: new Date().toISOString(),
    };
    const mail = logLocalAdminPreviewEmail(item, input.overrideAdminEmail);
    item.emailedTo = mail.emailedTo;
    item.emailedAdminAt = new Date().toISOString();
    item.emailSent = mail.emailSent;
    const next = [item, ...readLocalItems()];
    writeLocalItems(next);
    return { item, emailSent: mail.emailSent, emailedTo: mail.emailedTo };
  }
}

export function extractCatalogPicksForService(
  serviceKey: NewsletterServiceKey,
  catalog: {
    bots: Bot[];
    traders: Trader[];
    investmentPlans: InvestmentPlan[];
    miningPlans: MiningPlan[];
    signals: Signal[];
  },
  selectedIds?: string[],
): NewsletterGuidePick[] {
  const pickIds = new Set(selectedIds ?? []);
  const selectOrTop = <T extends { id: string; active: boolean }>(
    list: T[],
    score?: (item: T) => number,
  ): T[] => {
    const active = list.filter((x) => x.active);
    if (pickIds.size > 0) {
      const chosen = active.filter((x) => pickIds.has(x.id));
      if (chosen.length > 0) return chosen.slice(0, 4);
    }
    const sorted = score ? [...active].sort((a, b) => score(b) - score(a)) : active;
    return sorted.slice(0, 2);
  };

  if (serviceKey === "aiBots") {
    return selectOrTop(catalog.bots, (b) => b.roi).map((b) => ({
      id: b.id,
      name: b.name,
      subtitle: `${b.risk.toUpperCase()} Risk · ${b.durationDays}d Cycle`,
      metricA: `+${b.roi}% ROI`,
      metricB: `Min $${b.minInvestment.toLocaleString()}`,
      description: b.description,
    }));
  }

  if (serviceKey === "copyTrading") {
    return selectOrTop(catalog.traders, (t) => t.roi).map((t) => ({
      id: t.id,
      name: t.name,
      subtitle: `${t.strategy} · ${t.months} mo track`,
      metricA: `${t.roi}% ROI`,
      metricB: `${t.winRate}% Win Rate`,
      description: t.description || `Tracked P&L $${t.pnl.toLocaleString()} across live sessions.`,
    }));
  }

  if (serviceKey === "investmentPlans") {
    return selectOrTop(catalog.investmentPlans, (p) => (p.popular ? 1000 : p.roi)).map(
      (p) => ({
        id: p.id,
        name: p.name,
        subtitle: `${p.durationDays}d Term · Max $${p.maxAmount.toLocaleString()}`,
        metricA: `+${p.roi}% Cycle ROI`,
        metricB: `Min $${p.minAmount.toLocaleString()}`,
        description: p.features.slice(0, 2).join(" · "),
      }),
    );
  }

  if (serviceKey === "mining") {
    const cryptoRigs = catalog.miningPlans.filter((m) => m.kind !== "gold");
    return selectOrTop(cryptoRigs, (m) => m.dailyRoi).map((m) => ({
      id: m.id,
      name: m.name,
      subtitle: `${m.coin} · ${m.hashrate} · ${m.durationDays}d`,
      metricA: `${m.dailyRoi}% Daily ROI`,
      metricB: `$${m.pricePerUnit.toLocaleString()} / Unit`,
      description: m.equipment ? `Hardware: ${m.equipment}` : undefined,
    }));
  }

  if (serviceKey === "goldMining") {
    const goldRigs = catalog.miningPlans.filter((m) => m.kind === "gold");
    return selectOrTop(goldRigs, (m) => m.dailyRoi).map((m) => ({
      id: m.id,
      name: m.name,
      subtitle: `XAU · ${m.hashrate} · ${m.durationDays}d`,
      metricA: `${m.dailyRoi}% Daily ROI`,
      metricB: `$${m.pricePerUnit.toLocaleString()} / Unit`,
      description: m.equipment ? `Facility: ${m.equipment}` : undefined,
    }));
  }

  return selectOrTop(catalog.signals, (s) => s.successRate).map((s) => ({
    id: s.id,
    name: s.name,
    subtitle: "Verified Market Signal Desk",
    metricA: `${s.successRate}% Accuracy`,
    metricB: `$${s.price.toLocaleString()} Access`,
    description: s.features.slice(0, 2).join(" · "),
  }));
}

/** Creates ONE standalone investing-guide email strictly for ONE platform service. */
export async function composeServiceGuideNewsletter(input: {
  serviceKey: NewsletterServiceKey;
  picks: NewsletterGuidePick[];
  topic?: string;
  headline?: string;
  subtitle?: string;
  images?: string[];
  scheduledFor?: string;
  overrideAdminEmail?: string;
}): Promise<{ item: NewsletterItem; emailSent: boolean; emailedTo: string }> {
  const baseUrl =
    typeof window !== "undefined" ? window.location.origin : "https://vietai.dev";
  const draft = buildServiceGuideNewsletterDraft({
    serviceKey: input.serviceKey,
    picks: input.picks,
    topic: input.topic,
    headline: input.headline,
    subtitle: input.subtitle,
    images: input.images,
    baseUrl,
  });

  return await composeAdminNewsletter({
    category: draft.category,
    serviceType: draft.serviceType,
    investingGuide: draft.investingGuide,
    headline: draft.headline,
    subtitle: draft.subtitle,
    summary: draft.summary,
    body: draft.body,
    sections: draft.sections,
    highlightLabel: draft.highlightLabel,
    highlightValue: draft.highlightValue,
    images: draft.images,
    topic: input.topic,
    scheduledFor: input.scheduledFor,
    overrideAdminEmail: input.overrideAdminEmail,
  });
}

/** Generates 6 completely separate investing-guide emails (1 per service — never joined together). */
export async function composeAllServicesSeparateNewsletters(input: {
  selectedIdsByService?: Partial<Record<NewsletterServiceKey, string[]>>;
  topic?: string;
  scheduledFor?: string;
  overrideAdminEmail?: string;
}): Promise<Array<{ serviceKey: NewsletterServiceKey; item: NewsletterItem; emailSent: boolean; emailedTo: string }>> {
  const st = useStore.getState();
  const catalog = {
    bots: st.bots,
    traders: st.traders,
    investmentPlans: st.investmentPlans,
    miningPlans: st.miningPlans,
    signals: st.signals,
  };

  const results: Array<{
    serviceKey: NewsletterServiceKey;
    item: NewsletterItem;
    emailSent: boolean;
    emailedTo: string;
  }> = [];

  for (const serviceKey of NEWSLETTER_SERVICE_ORDER) {
    const picks = extractCatalogPicksForService(
      serviceKey,
      catalog,
      input.selectedIdsByService?.[serviceKey],
    );
    const created = await composeServiceGuideNewsletter({
      serviceKey,
      picks,
      topic: input.topic,
      scheduledFor: input.scheduledFor,
      overrideAdminEmail: input.overrideAdminEmail,
    });
    results.push({ serviceKey, ...created });
  }

  return results;
}

export async function saveAdminNewsletterDraft(input: {
  id: string;
  category?: NewsletterCategory;
  serviceType?: NewsletterServiceKey;
  investingGuide?: NewsletterInvestingGuide;
  headline: string;
  subtitle: string;
  summary: string;
  body: string;
  sections?: NewsletterSection[];
  highlightLabel: string;
  highlightValue: string;
  images: string[];
  scheduledFor?: string;
}): Promise<void> {
  try {
    await updateNewsletterAdmin({ data: input });
  } catch {
    const next = readLocalItems().map((n) =>
      n.id === input.id
        ? {
            ...n,
            ...(input.category ? { category: input.category } : {}),
            ...(input.serviceType ? { serviceType: input.serviceType } : {}),
            ...(input.investingGuide ? { investingGuide: input.investingGuide } : {}),
            headline: input.headline,
            subtitle: input.subtitle,
            summary: input.summary,
            body: input.body,
            sections: undefined,
            highlightLabel: input.highlightLabel,
            highlightValue: input.highlightValue,
            images: input.images,
            scheduledFor: input.scheduledFor,
          }
        : n,
    );
    writeLocalItems(next);
  }
}

export async function approveAdminNewsletter(
  id: string,
): Promise<{ item: NewsletterItem | null; deliveredCount: number }> {
  try {
    const res = await approveAndPublishNewsletter({ data: { id } });
    return { item: res.item ?? null, deliveredCount: res.deliveredCount ?? 0 };
  } catch {
    const stamp = new Date().toISOString();
    let published: NewsletterItem | null = null;
    const next = readLocalItems().map((n) => {
      if (n.id !== id) return n;
      published = { ...n, status: "published", approvedAt: stamp };
      return published;
    });
    writeLocalItems(next);
    if (published) {
      useStore
        .getState()
        .sendNotification(
          null,
          (published as NewsletterItem).headline,
          (published as NewsletterItem).summary || (published as NewsletterItem).subtitle,
        );
    }
    return { item: published, deliveredCount: 0 };
  }
}

export async function removeAdminNewsletter(id: string): Promise<void> {
  try {
    await deleteNewsletterAdmin({ data: { id } });
  } catch {
    writeLocalItems(readLocalItems().filter((n) => n.id !== id));
  }
}

export async function saveAdminNewsletterDailyConfig(input: {
  dailyAutoEnabled: boolean;
  defaultCategory: NewsletterCategory;
  autoHugeAmount: number;
}): Promise<NewsletterDailyConfig> {
  try {
    const res = await saveNewsletterDailyConfig({ data: input });
    return res.config;
  } catch {
    const prev = readLocalCfg();
    const next: NewsletterDailyConfig = { ...prev, ...input };
    writeLocalCfg(next);
    return next;
  }
}

export async function loadSubscribersAdmin() {
  return await getSubscribersAdmin({});
}

export async function deleteSubscriberAdmin(id: string) {
  return await removeSubscriberAdmin({ data: { id } });
}
