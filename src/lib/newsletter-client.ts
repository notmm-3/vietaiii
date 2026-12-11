import {
  approveAndPublishNewsletter,
  composeNewsletterAdmin,
  deleteNewsletterAdmin,
  getNewslettersAdmin,
  getPublishedNewsletters,
  saveNewsletterDailyConfig,
  updateNewsletterAdmin,
} from "./newsletter.functions";
import {
  buildBrandedNewsletterDraft,
  pickMixedRandomImages,
  parseNewsletterSections,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterItem,
  type NewsletterSection,
} from "./newsletter-assets";
import { useStore } from "./store";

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
        body: `${item.subtitle}\n\n${item.summary}\n\n${sections.map((s) => `${s.heading}\n${s.body}`).join("\n\n")}\n\nAttached visuals: ${item.images.join(", ")}`,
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
        body: `"${item.headline}" was composed with ${item.images.length} mixed images and copied to ${recipient} for approval.`,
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
      const rots: NewsletterCategory[] = ["ai_systems", "world_crypto", "huge_investment", "withdrawals"];
      const cat = cfg.defaultCategory || rots[Math.floor(Date.now() / 86_400_000) % rots.length]!;
      const draft = buildBrandedNewsletterDraft({
        category: cat,
        hugeAmount: cfg.autoHugeAmount,
        images: pickMixedRandomImages(cat, 6),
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

export async function composeAdminNewsletter(input: {
  category: NewsletterCategory;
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
      images: input.images && input.images.length > 0 ? input.images : pickMixedRandomImages(input.category, 6),
    });
    const item: NewsletterItem = {
      ...draft,
      id: crypto.randomUUID(),
      status: "pending_approval",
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

export async function saveAdminNewsletterDraft(input: {
  id: string;
  category?: NewsletterCategory;
  headline: string;
  subtitle: string;
  summary: string;
  body: string;
  sections?: NewsletterSection[];
  highlightLabel: string;
  highlightValue: string;
  images: string[];
}): Promise<void> {
  try {
    await updateNewsletterAdmin({ data: input });
  } catch {
    const next = readLocalItems().map((n) =>
      n.id === input.id
        ? {
            ...n,
            ...(input.category ? { category: input.category } : {}),
            headline: input.headline,
            subtitle: input.subtitle,
            summary: input.summary,
            body: input.body,
            sections: undefined,
            highlightLabel: input.highlightLabel,
            highlightValue: input.highlightValue,
            images: input.images,
          }
        : n,
    );
    writeLocalItems(next);
  }
}

export async function approveAdminNewsletter(id: string): Promise<NewsletterItem | null> {
  try {
    const res = await approveAndPublishNewsletter({ data: { id } });
    return res.item ?? null;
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
    return published;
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
