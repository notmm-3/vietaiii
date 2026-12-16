import { useEffect, useState } from "react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  NEWSLETTER_ASSET_LIBRARY,
  NEWSLETTER_CATEGORY_META,
  NEWSLETTER_SERVICE_META,
  NEWSLETTER_SERVICE_ORDER,
  buildBrandedNewsletterDraft,
  buildServiceGuideNewsletterDraft,
  normalizeNewsletterImageUrl,
  pickMixedRandomImages,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterInvestingGuide,
  type NewsletterItem,
  type NewsletterServiceKey,
} from "@/lib/newsletter-assets";
import { renderNewsletterInboxEmail } from "@/lib/newsletter-email-preview";
import {
  approveAdminNewsletter,
  composeAdminNewsletter,
  composeAllServicesSeparateNewsletters,
  composeServiceGuideNewsletter,
  deleteSubscriberAdmin,
  extractCatalogPicksForService,
  generateLiveAdminBriefing,
  loadAdminNewsletters,
  loadSubscribersAdmin,
  removeAdminNewsletter,
  saveAdminNewsletterDailyConfig,
  saveAdminNewsletterDraft,
  sendAdminNewsletterPreview,
  type NewsletterCampaignMetrics,
  type NewsletterSubscriber,
} from "@/lib/newsletter-client";
import { NewsletterFullscreenModal } from "@/components/newsletter-fullscreen";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
import {
  BarChart3,
  Bot,
  CalendarClock,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  Globe,
  ImagePlus,
  Layers,
  Mail,
  Monitor,
  Newspaper,
  Pencil,
  Send,
  Shuffle,
  Smartphone,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";

export function NewslettersTab() {
  const adminEmail = useStore((s) => s.settings.adminNotifications?.email ?? "");
  const storeBots = useStore((s) => s.bots);
  const storeTraders = useStore((s) => s.traders);
  const storeInvestmentPlans = useStore((s) => s.investmentPlans);
  const storeMiningPlans = useStore((s) => s.miningPlans);
  const storeSignals = useStore((s) => s.signals);

  const [items, setItems] = useState<NewsletterItem[]>([]);
  const [cfg, setCfg] = useState<NewsletterDailyConfig>({
    dailyAutoEnabled: true,
    defaultCategory: "ai_systems",
    autoHugeAmount: 2500000,
  });
  const [loading, setLoading] = useState(true);
  const [composing, setComposing] = useState(false);
  const [collectingLive, setCollectingLive] = useState(false);
  const [generatingGuide, setGeneratingGuide] = useState(false);
  const [generatingAllGuides, setGeneratingAllGuides] = useState(false);
  const [sendingPreviewId, setSendingPreviewId] = useState<string | null>(null);
  const [savingCfg, setSavingCfg] = useState(false);

  // Separate Service Investing Guide state
  const [guideService, setGuideService] = useState<NewsletterServiceKey>("aiBots");
  const [guideSearch, setGuideSearch] = useState("");
  const [guideTopic, setGuideTopic] = useState("");
  const [selectedIdsByService, setSelectedIdsByService] = useState<
    Partial<Record<NewsletterServiceKey, string[]>>
  >({});

  // Subscribers & campaign metrics
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [metricsByNewsletter, setMetricsByNewsletter] = useState<
    Record<string, NewsletterCampaignMetrics>
  >({});
  const [subStats, setSubStats] = useState({ totalActive: 0, totalUnsubscribed: 0 });
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);

  // Composer form
  const [category, setCategory] = useState<NewsletterCategory>("ai_systems");
  const [hugeAmount, setHugeAmount] = useState(2500000);
  const [topic, setTopic] = useState("");
  const [headline, setHeadline] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [summary, setSummary] = useState("");
  const [body, setBody] = useState("");
  const [highlightLabel, setHighlightLabel] = useState("");
  const [highlightValue, setHighlightValue] = useState("");
  const [composerGuide, setComposerGuide] = useState<NewsletterInvestingGuide | undefined>(
    undefined,
  );
  const [scheduledFor, setScheduledFor] = useState("");
  const [selectedImages, setSelectedImages] = useState<string[]>(() =>
    pickMixedRandomImages("ai_systems", 3),
  );
  const [customImgUrl, setCustomImgUrl] = useState("");

  // Edit & preview state
  const [previewItems, setPreviewItems] = useState<NewsletterItem[]>([]);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [emailPreviewItem, setEmailPreviewItem] = useState<NewsletterItem | null>(null);
  const [emailPreviewApprovalMode, setEmailPreviewApprovalMode] = useState(false);
  const [emailPreviewDevice, setEmailPreviewDevice] = useState<"desktop" | "mobile">("desktop");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState<NewsletterItem | null>(null);

  const catalog = {
    bots: storeBots,
    traders: storeTraders,
    investmentPlans: storeInvestmentPlans,
    miningPlans: storeMiningPlans,
    signals: storeSignals,
  };

  const getCatalogRowsForService = (svc: NewsletterServiceKey) => {
    if (svc === "aiBots") {
      return storeBots
        .filter((b) => b.active)
        .map((b) => ({
          id: b.id,
          name: b.name,
          meta: `+${b.roi}% ROI · ${b.durationDays}d · ${b.risk.toUpperCase()} Risk · Min $${b.minInvestment.toLocaleString()}`,
        }));
    }
    if (svc === "copyTrading") {
      return storeTraders
        .filter((t) => t.active)
        .map((t) => ({
          id: t.id,
          name: t.name,
          meta: `${t.strategy} · ${t.roi}% ROI · ${t.winRate}% Win Rate`,
        }));
    }
    if (svc === "investmentPlans") {
      return storeInvestmentPlans
        .filter((p) => p.active)
        .map((p) => ({
          id: p.id,
          name: p.name,
          meta: `+${p.roi}% Cycle ROI · ${p.durationDays}d · Min $${p.minAmount.toLocaleString()}`,
        }));
    }
    if (svc === "mining") {
      return storeMiningPlans
        .filter((m) => m.active && m.kind !== "gold")
        .map((m) => ({
          id: m.id,
          name: m.name,
          meta: `${m.coin} · ${m.hashrate} · ${m.dailyRoi}%/day · $${m.pricePerUnit.toLocaleString()}/unit`,
        }));
    }
    if (svc === "goldMining") {
      return storeMiningPlans
        .filter((m) => m.active && m.kind === "gold")
        .map((m) => ({
          id: m.id,
          name: m.name,
          meta: `XAU · ${m.hashrate} · ${m.dailyRoi}%/day · $${m.pricePerUnit.toLocaleString()}/unit`,
        }));
    }
    return storeSignals
      .filter((s) => s.active)
      .map((s) => ({
        id: s.id,
        name: s.name,
        meta: `${s.successRate}% Accuracy · $${s.price.toLocaleString()} Access`,
      }));
  };

  const buildServicePreviewItem = (svc: NewsletterServiceKey): NewsletterItem => {
    const picks = extractCatalogPicksForService(
      svc,
      catalog,
      selectedIdsByService[svc],
    );
    const built = buildServiceGuideNewsletterDraft({
      serviceKey: svc,
      picks,
      topic: guideTopic.trim() || undefined,
      baseUrl: typeof window !== "undefined" ? window.location.origin : "https://vietai.dev",
    });
    return {
      ...built,
      id: `guide-preview-${svc}`,
      status: "pending_approval",
      scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
      createdAt: new Date().toISOString(),
      emailedTo: adminEmail || undefined,
    };
  };

  const buildComposerDraftItem = (): NewsletterItem => {
    const mixedForIssue =
      selectedImages.length > 0
        ? selectedImages.map(normalizeNewsletterImageUrl).slice(0, 3)
        : pickMixedRandomImages(category, 3);
    const fallback = buildBrandedNewsletterDraft({
      category,
      headline: topic.trim()
        ? `${NEWSLETTER_CATEGORY_META[category].shortLabel}: ${topic.trim()}`
        : undefined,
      hugeAmount,
      images: mixedForIssue,
    });
    return {
      id: "composer-preview",
      category,
      ...(composerGuide
        ? { serviceType: composerGuide.serviceKey, investingGuide: composerGuide }
        : {}),
      headline: headline.trim() || fallback.headline,
      subtitle: subtitle.trim() || fallback.subtitle,
      summary: summary.trim() || fallback.summary,
      body: body.trim() || fallback.body,
      highlightLabel: highlightLabel.trim() || fallback.highlightLabel,
      highlightValue: highlightValue.trim() || fallback.highlightValue,
      images: mixedForIssue,
      readTime: "6 min read",
      status: "pending_approval",
      scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
      createdAt: new Date().toISOString(),
      emailedTo: adminEmail || undefined,
    };
  };

  const openInboxEmailPreview = (item: NewsletterItem, approvalMode = false) => {
    setEmailPreviewItem(item);
    setEmailPreviewApprovalMode(approvalMode);
  };

  const renderedInboxEmail = emailPreviewItem
    ? renderNewsletterInboxEmail(emailPreviewItem, {
        approvalMode: emailPreviewApprovalMode,
      })
    : null;

  const refreshSubscribers = async () => {
    setLoadingSubscribers(true);
    try {
      const res = await loadSubscribersAdmin();
      setSubscribers(res.subscribers);
      setMetricsByNewsletter(res.metricsByNewsletter);
      setSubStats({
        totalActive: res.totalActive,
        totalUnsubscribed: res.totalUnsubscribed,
      });
    } catch {
      // ignore if offline or unauthenticated
    } finally {
      setLoadingSubscribers(false);
    }
  };

  const refresh = async () => {
    setLoading(true);
    try {
      const res = await loadAdminNewsletters();
      setItems(res.items);
      setCfg(res.config);
      if (res.autoComposedToday) {
        toast.info(
          `Daily newsletter draft composed${
            res.autoComposedToday.emailedTo
              ? ` and preview emailed to ${res.autoComposedToday.emailedTo}`
              : ""
          }. Review & approve before sending to users.`,
        );
      }
      void refreshSubscribers();
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const applyCategoryPreset = (cat: NewsletterCategory) => {
    setCategory(cat);
    setComposerGuide(undefined);
    const mixed = pickMixedRandomImages(cat, 3);
    setSelectedImages(mixed);
    const built = buildBrandedNewsletterDraft({
      category: cat,
      hugeAmount,
      images: mixed,
    });
    setHeadline(built.headline);
    setSubtitle(built.subtitle);
    setSummary(built.summary);
    setBody(built.body);
    setHighlightLabel(built.highlightLabel);
    setHighlightValue(built.highlightValue);
  };

  const toggleServicePickId = (svc: NewsletterServiceKey, id: string) => {
    setSelectedIdsByService((prev) => {
      const current = prev[svc] ?? [];
      if (current.includes(id)) {
        return { ...prev, [svc]: current.filter((x) => x !== id) };
      }
      const next = current.length >= 4 ? [...current.slice(1), id] : [...current, id];
      return { ...prev, [svc]: next };
    });
  };

  const handleLoadServiceGuideIntoComposer = (svc: NewsletterServiceKey) => {
    const draft = buildServicePreviewItem(svc);
    setCategory(draft.category);
    setComposerGuide(draft.investingGuide);
    setHeadline(draft.headline);
    setSubtitle(draft.subtitle);
    setSummary(draft.summary);
    setBody(draft.body);
    setHighlightLabel(draft.highlightLabel);
    setHighlightValue(draft.highlightValue);
    setSelectedImages(draft.images);
    toast.success(
      `Loaded ${NEWSLETTER_SERVICE_META[svc].label} investing guide into composer`,
    );
  };

  const handleGenerateSingleServiceMail = async (svc: NewsletterServiceKey) => {
    setGeneratingGuide(true);
    try {
      const picks = extractCatalogPicksForService(
        svc,
        catalog,
        selectedIdsByService[svc],
      );
      const res = await composeServiceGuideNewsletter({
        serviceKey: svc,
        picks,
        topic: guideTopic.trim() || undefined,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        overrideAdminEmail: adminEmail || undefined,
      });
      setItems((prev) => [res.item, ...prev]);
      toast.success(
        `Created separate ${NEWSLETTER_SERVICE_META[svc].label} investing guide mail (${picks.map((p) => p.name).join(", ")})`,
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not generate service investing guide",
      );
    } finally {
      setGeneratingGuide(false);
    }
  };

  const handleGenerateAllSeparateServiceMails = async () => {
    setGeneratingAllGuides(true);
    try {
      const created = await composeAllServicesSeparateNewsletters({
        selectedIdsByService,
        topic: guideTopic.trim() || undefined,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        overrideAdminEmail: adminEmail || undefined,
      });
      setItems((prev) => [...created.map((c) => c.item).reverse(), ...prev]);
      toast.success(
        `Created ${created.length} separate service emails (1 dedicated mail per service — none combined)`,
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not generate separate service mails",
      );
    } finally {
      setGeneratingAllGuides(false);
    }
  };

  const toggleAssetImage = (url: string) => {
    setSelectedImages((prev) => {
      if (prev.includes(url)) {
        return prev.length > 1 ? prev.filter((x) => x !== url) : prev;
      }
      return prev.length >= 3 ? [...prev.slice(1), url] : [...prev, url];
    });
  };

  const handleCompose = async (useAi: boolean) => {
    setComposing(true);
    try {
      const mixedForIssue =
        selectedImages.length > 0
          ? selectedImages.slice(0, 3)
          : pickMixedRandomImages(category, 3);
      const res = await composeAdminNewsletter({
        category,
        ...(composerGuide
          ? { serviceType: composerGuide.serviceKey, investingGuide: composerGuide }
          : {}),
        headline: headline.trim() || undefined,
        subtitle: subtitle.trim() || undefined,
        summary: summary.trim() || undefined,
        body: body.trim() || undefined,
        highlightLabel: highlightLabel.trim() || undefined,
        highlightValue: highlightValue.trim() || undefined,
        hugeAmount,
        images: mixedForIssue,
        topic: topic.trim() || undefined,
        useAi,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        overrideAdminEmail: adminEmail || undefined,
      });
      setItems((prev) => [res.item, ...prev]);
      toast.success(
        res.emailedTo
          ? `Executive dispatch saved & emailed to ${res.emailedTo}`
          : "Newsletter draft created & awaiting admin approval",
      );
      setTopic("");
      setScheduledFor("");
      setComposerGuide(undefined);
      setSelectedImages(pickMixedRandomImages(category, 3));
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not compose newsletter",
      );
    } finally {
      setComposing(false);
    }
  };

  const handleCollectLiveBriefing = async (useAi: boolean) => {
    setCollectingLive(true);
    try {
      const res = await generateLiveAdminBriefing({
        category,
        topic: topic.trim() || undefined,
        useAi,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        overrideAdminEmail: adminEmail || undefined,
      });
      setItems((prev) => [res.item, ...prev]);
      toast.success(
        res.emailedTo
          ? `Live market & news edition collected and emailed preview to ${res.emailedTo}`
          : "Live market & news edition collected and added to Pending Approval",
      );
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not collect live market & news briefing",
      );
    } finally {
      setCollectingLive(false);
    }
  };

  const handleGenerateNewsletterDraft = async () => {
    setCollectingLive(true);
    try {
      const res = await generateLiveAdminBriefing({
        category,
        topic: topic.trim() || undefined,
        useAi: true,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : undefined,
        overrideAdminEmail: adminEmail || undefined,
      });
      setComposerGuide(res.item.investingGuide);
      setHeadline(res.item.headline);
      setSubtitle(res.item.subtitle);
      setSummary(res.item.summary);
      setBody(res.item.body);
      setHighlightLabel(res.item.highlightLabel);
      setHighlightValue(res.item.highlightValue);
      if (res.item.images?.length) setSelectedImages(res.item.images.slice(0, 3));
      setItems((prev) => [res.item, ...prev]);
      toast.success("Newsletter generated and loaded into Composer");
    } catch {
      const mixed = pickMixedRandomImages(category, 3);
      const built = buildBrandedNewsletterDraft({
        category,
        headline: topic.trim()
          ? `${NEWSLETTER_CATEGORY_META[category].shortLabel}: ${topic.trim()}`
          : undefined,
        hugeAmount,
        images: mixed,
      });
      setComposerGuide(undefined);
      setHeadline(built.headline);
      setSubtitle(built.subtitle);
      setSummary(built.summary);
      setBody(built.body);
      setHighlightLabel(built.highlightLabel);
      setHighlightValue(built.highlightValue);
      setSelectedImages(mixed);
      toast.success("Newsletter draft generated in Composer");
    } finally {
      setCollectingLive(false);
    }
  };

  const handleSendPreviewEmail = async (item: NewsletterItem) => {
    const key = item.id;
    setSendingPreviewId(key);
    try {
      const payload =
        item.id === "composer-preview" || item.id.startsWith("guide-preview-")
          ? {
              overrideAdminEmail: adminEmail || undefined,
              draft: {
                category: item.category,
                serviceType: item.serviceType,
                investingGuide: item.investingGuide,
                headline: item.headline,
                subtitle: item.subtitle,
                summary: item.summary,
                body: item.body,
                highlightLabel: item.highlightLabel,
                highlightValue: item.highlightValue,
                images: item.images,
              },
            }
          : {
              id: item.id,
              overrideAdminEmail: adminEmail || undefined,
            };
      const res = await sendAdminNewsletterPreview(payload);
      if (res.emailSent) {
        toast.success(`Preview email sent to ${res.emailedTo}`);
      } else {
        toast.info(
          `Preview logged for ${res.emailedTo || "configured admin email"} (check Admin Notification Email & SMTP settings)`,
        );
      }
      if (item.id !== "composer-preview" && res.emailedTo) {
        setItems((prev) =>
          prev.map((n) =>
            n.id === item.id
              ? { ...n, emailedTo: res.emailedTo, emailSent: res.emailSent }
              : n,
          ),
        );
      }
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not send preview to admin email",
      );
    } finally {
      setSendingPreviewId(null);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const { item: published, deliveredCount } = await approveAdminNewsletter(id);
      setItems((prev) =>
        prev.map((n) =>
          n.id === id ? (published ?? { ...n, status: "published" }) : n,
        ),
      );
      toast.success(
        deliveredCount > 0
          ? `Approved, published online, and emailed to ${deliveredCount} subscriber${deliveredCount === 1 ? "" : "s"}`
          : "Newsletter approved, published online, and shared in full-screen to all members",
      );
      void refreshSubscribers();
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not approve newsletter",
      );
    }
  };

  const handleSaveEdit = async () => {
    if (!editDraft) return;
    try {
      await saveAdminNewsletterDraft({
        id: editDraft.id,
        category: editDraft.category,
        headline: editDraft.headline,
        subtitle: editDraft.subtitle,
        summary: editDraft.summary,
        body: editDraft.body,
        highlightLabel: editDraft.highlightLabel,
        highlightValue: editDraft.highlightValue,
        images: editDraft.images,
        scheduledFor: editDraft.scheduledFor,
      });
      setItems((prev) =>
        prev.map((n) => (n.id === editDraft.id ? editDraft : n)),
      );
      setEditingId(null);
      setEditDraft(null);
      toast.success("Newsletter draft updated");
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not save draft changes",
      );
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await removeAdminNewsletter(id);
      setItems((prev) => prev.filter((n) => n.id !== id));
      toast.success("Newsletter removed");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not delete newsletter");
    }
  };

  const handleRemoveSubscriber = async (id: string) => {
    try {
      await deleteSubscriberAdmin(id);
      setSubscribers((prev) => prev.filter((s) => s.id !== id));
      toast.success("Subscriber removed");
      void refreshSubscribers();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not remove subscriber");
    }
  };

  const exportSubscribersCsv = () => {
    const header = ["Email", "Name", "Status", "Categories", "Consent", "Joined At"];
    const rows = subscribers.map((s) => [
      s.email,
      s.name ?? "",
      s.status,
      (s.categories ?? []).join("|"),
      s.consentAccepted ? "Yes" : "No",
      s.createdAt,
    ]);
    const csv = [header, ...rows]
      .map((cols) =>
        cols
          .map((c) => `"${String(c).replace(/"/g, '""')}"`)
          .join(","),
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `vietai-subscribers-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const pendingItems = items.filter((i) => i.status === "pending_approval");
  const publishedItems = items.filter((i) => i.status === "published");
  const totalOpens = Object.values(metricsByNewsletter).reduce(
    (sum, m) => sum + (m.opens ?? 0),
    0,
  );
  const totalClicks = Object.values(metricsByNewsletter).reduce(
    (sum, m) => sum + (m.clicks ?? 0),
    0,
  );

  return (
    <div className="space-y-6">
      {/* Daily Auto-Compose & Admin Preview Email Settings */}
      <Card className="glass-card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-[Space_Grotesk] text-base font-semibold">
              <Mail className="h-4 w-4 text-primary" />
              Daily Auto-Newsletter &amp; Admin Email Approval Gate
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              Every daily or manually composed newsletter stays in{" "}
              <span className="font-medium text-foreground">Pending Approval</span>{" "}
              and sends an automatic review copy to your admin setup email (
              <span className="font-mono text-foreground">
                {adminEmail || "Set email in Settings -> Notifications"}
              </span>
              ) before you share it with members and subscribers.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Daily auto-compose</span>
            <Switch
              checked={cfg.dailyAutoEnabled}
              onCheckedChange={(v) =>
                setCfg((c) => ({ ...c, dailyAutoEnabled: v }))
              }
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-3 items-end">
          <div>
            <Label className="text-xs">Default Daily Topic</Label>
            <Select
              value={cfg.defaultCategory}
              onValueChange={(v) =>
                setCfg((c) => ({ ...c, defaultCategory: v as NewsletterCategory }))
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ai_systems">AI Systems</SelectItem>
                <SelectItem value="world_crypto">World Crypto News</SelectItem>
                <SelectItem value="huge_investment">Huge Investment</SelectItem>
                <SelectItem value="withdrawals">Withdrawals</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">Featured Huge Investment Amount (USD)</Label>
            <Input
              type="number"
              min={1000}
              step={50000}
              value={cfg.autoHugeAmount}
              onChange={(e) =>
                setCfg((c) => ({
                  ...c,
                  autoHugeAmount: Math.max(1000, Number(e.target.value) || 0),
                }))
              }
            />
          </div>

          <Button
            loading={savingCfg}
            className="gradient-primary text-primary-foreground"
            onClick={async () => {
              setSavingCfg(true);
              try {
                const updated = await saveAdminNewsletterDailyConfig({
                  dailyAutoEnabled: cfg.dailyAutoEnabled,
                  defaultCategory: cfg.defaultCategory,
                  autoHugeAmount: cfg.autoHugeAmount,
                });
                setCfg(updated);
                toast.success("Daily newsletter automation settings saved");
              } finally {
                setSavingCfg(false);
              }
            }}
          >
            Save Automation Settings
          </Button>
        </div>
      </Card>

      {/* Dedicated Single-Service Investing Guide Builder (Separate Mail Per Service) */}
      {(() => {
        const svcMeta = NEWSLETTER_SERVICE_META[guideService];
        const allRows = getCatalogRowsForService(guideService);
        const q = guideSearch.trim().toLowerCase();
        const filteredRows = q
          ? allRows.filter(
              (r) =>
                r.name.toLowerCase().includes(q) ||
                r.meta.toLowerCase().includes(q),
            )
          : allRows;
        const selectedIds = selectedIdsByService[guideService] ?? [];
        const activePicks = extractCatalogPicksForService(
          guideService,
          catalog,
          selectedIds,
        );

        return (
          <Card className="glass-card space-y-4 p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-[Space_Grotesk] text-lg font-bold">
                  <Compass className="h-5 w-5 text-primary" />
                  Website Investing Guide Builder (Separate Mail Per Service)
                </div>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pick exact names from your live AI Bots, Copy Traders, Investment Plans, Cloud Mining, Gold Mining, or Signals catalogs and generate{" "}
                  <span className="font-semibold text-foreground">
                    separate standalone emails
                  </span>{" "}
                  guiding users to visit the website, deposit, and activate that single recommended service.
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={generatingAllGuides || generatingGuide}
                onClick={() => void handleGenerateAllSeparateServiceMails()}
              >
                <Layers className="mr-1.5 h-3.5 w-3.5 text-primary" />
                {generatingAllGuides
                  ? "Creating 6 Separate Mails..."
                  : "Create 6 Separate Mails (1 Per Service)"}
              </Button>
            </div>

            {/* Service Tabs */}
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
              {NEWSLETTER_SERVICE_ORDER.map((svcKey) => {
                const meta = NEWSLETTER_SERVICE_META[svcKey];
                const count = getCatalogRowsForService(svcKey).length;
                const pickedCount = (selectedIdsByService[svcKey] ?? []).length;
                const active = guideService === svcKey;
                return (
                  <button
                    key={svcKey}
                    type="button"
                    onClick={() => {
                      setGuideService(svcKey);
                      setGuideSearch("");
                    }}
                    className={`rounded-lg border px-3 py-2 text-left transition ${
                      active
                        ? "border-primary bg-primary/10 text-foreground ring-1 ring-primary/40"
                        : "border-border/60 bg-background/40 text-muted-foreground hover:bg-background/70 hover:text-foreground"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                      <span className="truncate">{meta.shortLabel}</span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {count}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-primary">
                      {pickedCount > 0 ? `${pickedCount} picked` : "Auto top 2"}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Live Catalog Name Picker */}
            <div className="space-y-3 rounded-xl border border-border/60 bg-background/40 p-3 sm:p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-semibold">
                  <Bot className="h-3.5 w-3.5 text-primary" />
                  <span>
                    Pick from Live {svcMeta.label} List ({selectedIds.length}/4 selected)
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <Input
                    value={guideSearch}
                    onChange={(e) => setGuideSearch(e.target.value)}
                    placeholder={`Search ${svcMeta.shortLabel} name...`}
                    className="h-8 w-full text-xs sm:w-52"
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() =>
                      setSelectedIdsByService((prev) => ({
                        ...prev,
                        [guideService]: [],
                      }))
                    }
                  >
                    Use Recommended Top 2
                  </Button>
                </div>
              </div>

              <div className="grid max-h-56 gap-2 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                {filteredRows.map((row) => {
                  const checked = selectedIds.includes(row.id);
                  return (
                    <button
                      key={row.id}
                      type="button"
                      onClick={() => toggleServicePickId(guideService, row.id)}
                      className={`rounded-lg border p-2.5 text-left transition ${
                        checked
                          ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                          : "border-border/60 bg-card/60 hover:border-border"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="truncate text-xs font-semibold text-foreground">
                          {row.name}
                        </span>
                        {checked && (
                          <Badge className="shrink-0 bg-primary/20 text-[10px] text-primary">
                            Picked
                          </Badge>
                        )}
                      </div>
                      <div className="mt-1 truncate text-[11px] text-muted-foreground">
                        {row.meta}
                      </div>
                    </button>
                  );
                })}
                {filteredRows.length === 0 && (
                  <div className="col-span-full py-4 text-center text-xs text-muted-foreground">
                    No active entries match "{guideSearch}".
                  </div>
                )}
              </div>

              <div className="grid gap-3 border-t border-border/50 pt-3 md:grid-cols-[1fr_auto] md:items-end">
                <div>
                  <Label className="text-xs">
                    Optional Editorial Angle for {svcMeta.label} Guide
                  </Label>
                  <Input
                    value={guideTopic}
                    onChange={(e) => setGuideTopic(e.target.value)}
                    placeholder={`e.g. Featured ${svcMeta.pickNoun}: ${activePicks.map((p) => p.name).join(", ")}`}
                  />
                </div>
                <div className="text-xs text-muted-foreground">
                  Email preview picks:{" "}
                  <span className="font-medium text-foreground">
                    {activePicks.map((p) => p.name).join(", ")}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                className="gradient-primary text-primary-foreground"
                disabled={generatingGuide || generatingAllGuides}
                onClick={() => void handleGenerateSingleServiceMail(guideService)}
              >
                <Sparkles className="mr-1.5 h-4 w-4" />
                {generatingGuide
                  ? "Generating Mail..."
                  : `Generate Mail (${svcMeta.shortLabel})`}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => openInboxEmailPreview(buildServicePreviewItem(guideService), false)}
              >
                <Monitor className="mr-1.5 h-4 w-4 text-primary" />
                Preview {svcMeta.shortLabel} Email
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={sendingPreviewId === `guide-preview-${guideService}`}
                onClick={() => void handleSendPreviewEmail(buildServicePreviewItem(guideService))}
              >
                <Mail className="mr-1.5 h-4 w-4 text-primary" />
                Email Preview to Admin
              </Button>
              <Button
                type="button"
                variant="ghost"
                onClick={() => handleLoadServiceGuideIntoComposer(guideService)}
              >
                <Pencil className="mr-1.5 h-4 w-4" />
                Customize in Composer
              </Button>
            </div>
          </Card>
        );
      })()}

      {/* Branded Multi-Image Newsletter Composer */}
      <Card className="glass-card space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-[Space_Grotesk] text-lg font-bold">
              <Newspaper className="h-5 w-5 text-primary" />
              Compose Financial Newsletter Edition
            </div>
            <p className="text-xs text-muted-foreground">
              Build a Sections A–H financial newsletter or customized single-service guide, preview the exact user email, send a test copy to{" "}
              <span className="font-mono">{adminEmail || "configured admin email"}</span>, and publish when approved.
              {composerGuide ? (
                <span className="ml-2 inline-flex items-center rounded border border-primary/40 bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
                  Attached Guide: {composerGuide.serviceLabel} (
                  {composerGuide.picks.map((p) => p.name).join(", ")})
                </span>
              ) : null}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              className="gradient-primary text-primary-foreground whitespace-nowrap"
              disabled={collectingLive || composing}
              onClick={() => void handleGenerateNewsletterDraft()}
            >
              <Sparkles className="mr-1.5 h-3.5 w-3.5" />
              {collectingLive ? "Generating Newsletter..." : "Generate Newsletter"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={collectingLive}
              onClick={() => void handleCollectLiveBriefing(false)}
            >
              <Globe className="mr-1.5 h-3.5 w-3.5 text-primary" />
              {collectingLive ? "Collecting Live Feeds..." : "Collect Live Market & News"}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => applyCategoryPreset(category)}
            >
              Load Branded Template
            </Button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-4">
          <div>
            <Label className="text-xs">Newsletter Category</Label>
            <Select
              value={category}
              onValueChange={(v) => applyCategoryPreset(v as NewsletterCategory)}
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ai_systems">AI Systems &amp; Tech</SelectItem>
                <SelectItem value="world_crypto">World Crypto News</SelectItem>
                <SelectItem value="huge_investment">
                  Institutional Markets &amp; Investing
                </SelectItem>
                <SelectItem value="withdrawals">
                  Economy, Treasury &amp; Payouts
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label className="text-xs">
              {category === "withdrawals"
                ? "Batch Payout Volume (USD)"
                : "Investment Highlight Amount (USD)"}
            </Label>
            <Input
              type="number"
              min={1000}
              step={50000}
              value={hugeAmount}
              onChange={(e) => setHugeAmount(Number(e.target.value) || 2500000)}
            />
          </div>

          <div>
            <Label className="text-xs">Focus / Angle (Optional for Live / AI Draft)</Label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. Fed rate outlook, BTC ETFs & NVDA earnings"
            />
          </div>

          <div>
            <Label className="flex items-center gap-1 text-xs">
              <CalendarClock className="h-3.5 w-3.5 text-primary" /> Schedule Send (Optional)
            </Label>
            <Input
              type="datetime-local"
              value={scheduledFor}
              onChange={(e) => setScheduledFor(e.target.value)}
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="text-xs">Headline</Label>
            <Input
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="Leave blank to auto-generate branded headline"
            />
          </div>
          <div>
            <Label className="text-xs">Subtitle</Label>
            <Input
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="e.g. VIET AI Institutional Dispatch"
            />
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          <div>
            <Label className="text-xs">Highlight Metric Label</Label>
            <Input
              value={highlightLabel}
              onChange={(e) => setHighlightLabel(e.target.value)}
              placeholder="e.g. Capital Allocated / Settled Payouts"
            />
          </div>
          <div>
            <Label className="text-xs">Highlight Metric Value</Label>
            <Input
              value={highlightValue}
              onChange={(e) => setHighlightValue(e.target.value)}
              placeholder="e.g. $2,500,000 / 99.98%"
            />
          </div>
        </div>

        <div>
          <Label className="text-xs">Executive Summary</Label>
          <Textarea
            rows={2}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="Brief lead summary shown at top of the email & online edition..."
          />
        </div>

        <div>
          <Label className="text-xs">
            Long-Form Newsletter Sections &amp; Body{" "}
            <span className="font-normal text-muted-foreground">
              (use ## Heading to split inline images automatically, or click Collect Live Market &amp; News above)
            </span>
          </Label>
          <Textarea
            rows={7}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Full multi-section institutional newsletter copy..."
          />
        </div>

        {/* Multi-image picker */}
        <div className="space-y-3 rounded-xl border border-border/60 bg-background/40 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Editorial Visuals ({selectedImages.length}/3 selected · 1 compact cover + up to 2 inline figures)
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const next = pickMixedRandomImages(category, 3);
                  setSelectedImages(next);
                  toast.success("Selected 3 balanced editorial images");
                }}
              >
                <Shuffle className="mr-1.5 h-3.5 w-3.5 text-primary" />
                Shuffle 3 Editorial Images
              </Button>
              <Input
                value={customImgUrl}
                onChange={(e) => setCustomImgUrl(e.target.value)}
                placeholder="Paste extra image URL (https://...)"
                className="h-8 w-full text-xs sm:w-56"
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  const u = customImgUrl.trim();
                  if (!u) return;
                  setSelectedImages((prev) =>
                    Array.from(new Set([...prev, u])).slice(-3),
                  );
                  setCustomImgUrl("");
                }}
              >
                <ImagePlus className="mr-1 h-3.5 w-3.5" /> Add URL
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-6 xl:grid-cols-8">
            {NEWSLETTER_ASSET_LIBRARY.map((asset) => {
              const checked = selectedImages.some(
                (u) => normalizeNewsletterImageUrl(u) === asset.url,
              );
              return (
                <button
                  key={asset.url}
                  type="button"
                  onClick={() => toggleAssetImage(asset.url)}
                  className={`group relative overflow-hidden rounded-lg border text-left transition ${
                    checked
                      ? "border-primary ring-2 ring-primary/30"
                      : "border-border/60 opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={asset.url}
                    alt={asset.label}
                    referrerPolicy="no-referrer"
                    className="aspect-[16/10] w-full object-cover"
                  />
                  <div className="truncate p-1 text-[10px] leading-tight text-muted-foreground">
                    {asset.label}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            type="button"
            disabled={composing}
            className="gradient-primary text-primary-foreground"
            onClick={() => void handleCompose(false)}
          >
            <Send className="mr-1.5 h-4 w-4" />
            {composing
              ? "Composing..."
              : "Compose & Save Draft"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={composing || collectingLive}
            onClick={() => void handleCollectLiveBriefing(true)}
          >
            <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            {collectingLive ? "Building Live Edition..." : "Live Feed + AI Draft"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={sendingPreviewId === "composer-preview"}
            onClick={() => void handleSendPreviewEmail(buildComposerDraftItem())}
          >
            <Mail className="mr-1.5 h-4 w-4 text-primary" />
            {sendingPreviewId === "composer-preview"
              ? "Sending Preview..."
              : "Send Preview to Admin Email"}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openInboxEmailPreview(buildComposerDraftItem(), false)}
          >
            <Monitor className="mr-1.5 h-4 w-4 text-primary" />
            Preview Exact Inbox Email
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              setPreviewItems([buildComposerDraftItem()]);
              setPreviewOpen(true);
            }}
          >
            <Eye className="mr-1.5 h-4 w-4" />
            Full-Screen Reader
          </Button>
        </div>
      </Card>

      {/* Pending Admin Approval Queue */}
      <Card className="glass-card space-y-4 p-4 sm:p-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-[Space_Grotesk] text-base font-semibold">
              Pending Approval ({pendingItems.length})
            </div>
            <p className="text-xs text-muted-foreground">
              Review the exact email, send a fresh preview to your admin email, edit copy or schedule, and approve to publish online &amp; deliver to active subscribers.
            </p>
          </div>
          {loading && (
            <span className="text-xs text-muted-foreground">Syncing...</span>
          )}
        </div>

        {pendingItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 py-8 text-center text-sm text-muted-foreground">
            No pending newsletter drafts. Collect a live market brief above or compose a custom edition.
          </div>
        ) : (
          <div className="space-y-3">
            {pendingItems.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-border/60 bg-background/50 p-4 space-y-3"
              >
                {editingId === item.id && editDraft ? (
                  <div className="space-y-3">
                    <div className="grid gap-2 md:grid-cols-3">
                      <Input
                        value={editDraft.headline}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, headline: e.target.value })
                        }
                        placeholder="Headline"
                      />
                      <Input
                        value={editDraft.subtitle}
                        onChange={(e) =>
                          setEditDraft({ ...editDraft, subtitle: e.target.value })
                        }
                        placeholder="Subtitle"
                      />
                      <Input
                        type="datetime-local"
                        value={
                          editDraft.scheduledFor
                            ? editDraft.scheduledFor.slice(0, 16)
                            : ""
                        }
                        onChange={(e) =>
                          setEditDraft({
                            ...editDraft,
                            scheduledFor: e.target.value
                              ? new Date(e.target.value).toISOString()
                              : undefined,
                          })
                        }
                        aria-label="Scheduled delivery date and time"
                      />
                    </div>
                    <Textarea
                      rows={2}
                      value={editDraft.summary}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, summary: e.target.value })
                      }
                      placeholder="Summary"
                    />
                    <Textarea
                      rows={4}
                      value={editDraft.body}
                      onChange={(e) =>
                        setEditDraft({ ...editDraft, body: e.target.value })
                      }
                      placeholder="Body"
                    />
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="gradient-primary text-primary-foreground"
                        onClick={() => void handleSaveEdit()}
                      >
                        Save Draft
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setEditingId(null);
                          setEditDraft(null);
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge variant="outline">
                            {NEWSLETTER_CATEGORY_META[item.category].shortLabel}
                          </Badge>
                          {item.investingGuide && (
                            <Badge variant="outline" className="border-primary/40 text-primary">
                              Guide: {item.investingGuide.serviceLabel} (
                              {item.investingGuide.picks.map((p) => p.name).slice(0, 2).join(", ")})
                            </Badge>
                          )}
                          <Badge className="bg-warning/15 text-warning border border-warning/30">
                            Pending Approval
                          </Badge>
                          {item.autoDaily && (
                            <Badge variant="outline">Daily Auto</Badge>
                          )}
                          {item.scheduledFor && (
                            <Badge variant="outline">
                              Scheduled: {new Date(item.scheduledFor).toLocaleString()}
                            </Badge>
                          )}
                          <span className="text-xs text-muted-foreground">
                            {new Date(item.createdAt).toLocaleString()}
                          </span>
                        </div>
                        <div className="font-[Space_Grotesk] text-base font-semibold">
                          {item.headline}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {item.summary}
                        </p>
                        {item.emailedTo && (
                          <div className="text-[11px] text-success">
                            Preview copy addressed to {item.emailedTo}
                          </div>
                        )}
                      </div>

                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={sendingPreviewId === item.id}
                          onClick={() => void handleSendPreviewEmail(item)}
                        >
                          <Send className="mr-1.5 h-3.5 w-3.5 text-primary" />
                          {sendingPreviewId === item.id ? "Sending..." : "Email Admin Preview"}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openInboxEmailPreview(item, false)}
                        >
                          <Mail className="mr-1.5 h-3.5 w-3.5 text-primary" />
                          Inbox Email
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setPreviewItems([item]);
                            setPreviewOpen(true);
                          }}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          Full-Screen
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditDraft(item);
                          }}
                        >
                          <Pencil className="mr-1.5 h-3.5 w-3.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          className="gradient-primary text-primary-foreground"
                          onClick={() => void handleApprove(item.id)}
                        >
                          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                          Approve &amp; Share
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive"
                          onClick={() => void handleDelete(item.id)}
                          aria-label="Delete draft"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {item.images.length > 0 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {item.images.map((src, i) => {
                          const normalizedSrc = normalizeNewsletterImageUrl(src);
                          return (
                            <img
                              key={`${normalizedSrc}-${i}`}
                              src={normalizedSrc}
                              alt=""
                              referrerPolicy="no-referrer"
                              className="h-14 w-24 shrink-0 rounded-md border border-border/50 object-cover"
                            />
                          );
                        })}
                      </div>
                    )}
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Published History */}
      <Card className="glass-card space-y-4 p-4 sm:p-6">
        <div className="font-[Space_Grotesk] text-base font-semibold">
          Approved &amp; Shared Dispatches ({publishedItems.length})
        </div>
        {publishedItems.length === 0 ? (
          <div className="text-xs text-muted-foreground">
            Approved newsletters shared with members and subscribers will appear here.
          </div>
        ) : (
          <div className="space-y-2.5">
            {publishedItems.map((item) => {
              const m = metricsByNewsletter[item.id];
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-success/15 text-success">
                        Published
                      </Badge>
                      {item.investingGuide && (
                        <Badge variant="outline" className="border-primary/40 text-primary">
                          {item.investingGuide.serviceLabel}
                        </Badge>
                      )}
                      <span className="text-xs text-muted-foreground">
                        {NEWSLETTER_CATEGORY_META[item.category].shortLabel} ·{" "}
                        {new Date(item.approvedAt ?? item.createdAt).toLocaleDateString()}
                      </span>
                      {m && (
                        <span className="text-xs font-mono text-muted-foreground">
                          · {m.deliveries} sent · {m.opens} opens · {m.clicks} clicks
                        </span>
                      )}
                    </div>
                    <div className="mt-1 truncate font-medium">
                      {item.headline}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={sendingPreviewId === item.id}
                      onClick={() => void handleSendPreviewEmail(item)}
                    >
                      <Send className="mr-1.5 h-3.5 w-3.5 text-primary" />
                      {sendingPreviewId === item.id ? "Sending..." : "Email Preview"}
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openInboxEmailPreview(item, false)}
                    >
                      <Mail className="mr-1.5 h-3.5 w-3.5 text-primary" /> Inbox Email
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => {
                        setPreviewItems([item]);
                        setPreviewOpen(true);
                      }}
                    >
                      <Eye className="mr-1.5 h-3.5 w-3.5" /> Full-Screen
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="text-destructive"
                      onClick={() => void handleDelete(item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      {/* Subscribers & Campaign Tracking */}
      <Card className="glass-card space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-[Space_Grotesk] text-base font-semibold">
              <Users className="h-4 w-4 text-primary" />
              Subscribers &amp; Campaign Analytics
            </div>
            <p className="text-xs text-muted-foreground">
              Manage public website newsletter signups, track email opens &amp; link clicks, and export CSV records.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={loadingSubscribers}
              onClick={() => void refreshSubscribers()}
            >
              <BarChart3 className="mr-1.5 h-3.5 w-3.5" />
              {loadingSubscribers ? "Refreshing..." : "Refresh Analytics"}
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={subscribers.length === 0}
              onClick={exportSubscribersCsv}
            >
              <Download className="mr-1.5 h-3.5 w-3.5" />
              Export CSV
            </Button>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-4">
          <div className="rounded-lg border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">Active Subscribers</div>
            <div className="mt-1 font-mono text-xl font-bold text-success">
              {subStats.totalActive}
            </div>
          </div>
          <div className="rounded-lg border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">Unsubscribed</div>
            <div className="mt-1 font-mono text-xl font-bold">
              {subStats.totalUnsubscribed}
            </div>
          </div>
          <div className="rounded-lg border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">Total Email Opens</div>
            <div className="mt-1 font-mono text-xl font-bold text-primary">
              {totalOpens}
            </div>
          </div>
          <div className="rounded-lg border border-border/60 bg-background/40 p-3">
            <div className="text-xs text-muted-foreground">Total Link Clicks</div>
            <div className="mt-1 font-mono text-xl font-bold text-primary">
              {totalClicks}
            </div>
          </div>
        </div>

        {subscribers.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 py-6 text-center text-xs text-muted-foreground">
            No public newsletter subscribers recorded yet.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-border/60 text-muted-foreground">
                  <th className="py-2 pr-3 font-medium">Email</th>
                  <th className="py-2 pr-3 font-medium">Name</th>
                  <th className="py-2 pr-3 font-medium">Desks</th>
                  <th className="py-2 pr-3 font-medium">Status</th>
                  <th className="py-2 pr-3 font-medium">Joined</th>
                  <th className="py-2 text-right font-medium">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {subscribers.map((sub) => (
                  <tr key={sub.id}>
                    <td className="py-2 pr-3 font-mono">{sub.email}</td>
                    <td className="py-2 pr-3">{sub.name || "—"}</td>
                    <td className="py-2 pr-3 text-muted-foreground">
                      {(sub.categories ?? []).join(", ") || "All"}
                    </td>
                    <td className="py-2 pr-3">
                      <Badge
                        variant="outline"
                        className={
                          sub.status === "active"
                            ? "border-success/40 text-success"
                            : "text-muted-foreground"
                        }
                      >
                        {sub.status}
                      </Badge>
                    </td>
                    <td className="py-2 pr-3 text-muted-foreground">
                      {new Date(sub.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2 text-right">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="h-7 px-2 text-destructive"
                        onClick={() => void handleRemoveSubscriber(sub.id)}
                        aria-label={`Remove ${sub.email}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Exact Inbox Email Preview Modal */}
      <Dialog
        open={Boolean(emailPreviewItem)}
        onOpenChange={(v) => {
          if (!v) setEmailPreviewItem(null);
        }}
      >
        <DialogContent className="flex max-h-[92dvh] w-[calc(100%-1rem)] max-w-4xl flex-col gap-3 overflow-hidden p-3 sm:p-5">
          <DialogHeader className="space-y-2 pr-6 text-left">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <DialogTitle className="flex items-center gap-2 text-base font-semibold">
                <Mail className="h-4 w-4 text-primary" />
                Exact User Inbox Email Preview
              </DialogTitle>
              <div className="flex flex-wrap items-center gap-1.5">
                <Button
                  type="button"
                  size="sm"
                  variant={!emailPreviewApprovalMode ? "default" : "outline"}
                  onClick={() => setEmailPreviewApprovalMode(false)}
                >
                  Member Inbox
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={emailPreviewApprovalMode ? "default" : "outline"}
                  onClick={() => setEmailPreviewApprovalMode(true)}
                >
                  Admin Review Copy
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={emailPreviewDevice === "desktop" ? "secondary" : "ghost"}
                  onClick={() => setEmailPreviewDevice("desktop")}
                  aria-label="Desktop email preview width"
                >
                  <Monitor className="mr-1 h-3.5 w-3.5" />
                  Desktop
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={emailPreviewDevice === "mobile" ? "secondary" : "ghost"}
                  onClick={() => setEmailPreviewDevice("mobile")}
                  aria-label="Mobile email preview width"
                >
                  <Smartphone className="mr-1 h-3.5 w-3.5" />
                  Mobile
                </Button>
              </div>
            </div>
          </DialogHeader>

          {renderedInboxEmail && emailPreviewItem && (
            <>
              {/* Realistic email envelope header */}
              <div className="rounded-lg border border-border/70 bg-muted/40 p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-muted-foreground">From:</span>
                  <span className="truncate font-mono text-foreground">
                    VIET AI Research Desk &lt;dispatch@vietai.dev&gt;
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-muted-foreground">To:</span>
                  <span className="truncate font-mono text-foreground">
                    {emailPreviewApprovalMode
                      ? adminEmail || "admin@vietai.dev"
                      : "All Active Subscribers"}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-2">
                  <span className="font-semibold text-muted-foreground">Subject:</span>
                  <span className="font-medium text-foreground">
                    {renderedInboxEmail.subject}
                  </span>
                </div>
              </div>

              {/* Exact HTML email client viewport */}
              <div className="flex-1 overflow-auto rounded-xl border border-border/70 bg-slate-200/80 p-2 sm:p-4">
                <div
                  className={`mx-auto transition-all duration-200 ${
                    emailPreviewDevice === "mobile" ? "max-w-[375px]" : "max-w-[680px]"
                  }`}
                >
                  <iframe
                    title="Exact Newsletter Inbox Email Preview"
                    sandbox="allow-same-origin"
                    srcDoc={renderedInboxEmail.html}
                    className="h-[58dvh] w-full rounded-lg border border-slate-300 bg-white shadow-sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] text-muted-foreground">
                  Rendered directly from the shared dispatch template sent to inboxes.
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={sendingPreviewId === emailPreviewItem.id}
                    onClick={() => void handleSendPreviewEmail(emailPreviewItem)}
                  >
                    <Send className="mr-1.5 h-3.5 w-3.5 text-primary" />
                    {sendingPreviewId === emailPreviewItem.id
                      ? "Sending..."
                      : "Send Preview to Admin Email"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      const target = emailPreviewItem;
                      setEmailPreviewItem(null);
                      setPreviewItems([target]);
                      setPreviewOpen(true);
                    }}
                  >
                    <Eye className="mr-1.5 h-3.5 w-3.5" />
                    Full-Screen Reader
                  </Button>
                  {emailPreviewItem.status === "pending_approval" &&
                    emailPreviewItem.id !== "composer-preview" && (
                      <Button
                        type="button"
                        size="sm"
                        className="gradient-primary text-primary-foreground"
                        onClick={() => {
                          const targetId = emailPreviewItem.id;
                          setEmailPreviewItem(null);
                          void handleApprove(targetId);
                        }}
                      >
                        <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
                        Approve &amp; Share
                      </Button>
                    )}
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <NewsletterFullscreenModal
        open={previewOpen}
        items={previewItems}
        previewBadge="ADMIN PREVIEW"
        onClose={() => setPreviewOpen(false)}
      />
    </div>
  );
}
