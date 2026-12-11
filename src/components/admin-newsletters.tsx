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
  buildBrandedNewsletterDraft,
  normalizeNewsletterImageUrl,
  pickMixedRandomImages,
  type NewsletterCategory,
  type NewsletterDailyConfig,
  type NewsletterItem,
} from "@/lib/newsletter-assets";
import { renderNewsletterInboxEmail } from "@/lib/newsletter-email-preview";
import {
  approveAdminNewsletter,
  composeAdminNewsletter,
  loadAdminNewsletters,
  removeAdminNewsletter,
  saveAdminNewsletterDailyConfig,
  saveAdminNewsletterDraft,
} from "@/lib/newsletter-client";
import { NewsletterFullscreenModal } from "@/components/newsletter-fullscreen";
import { useStore } from "@/lib/store";
import { toast } from "sonner";
import {
  CheckCircle2,
  Eye,
  ImagePlus,
  Mail,
  Monitor,
  Newspaper,
  Pencil,
  Send,
  Shuffle,
  Smartphone,
  Sparkles,
  Trash2,
} from "lucide-react";

export function NewslettersTab() {
  const adminEmail = useStore((s) => s.settings.adminNotifications?.email ?? "");
  const [items, setItems] = useState<NewsletterItem[]>([]);
  const [cfg, setCfg] = useState<NewsletterDailyConfig>({
    dailyAutoEnabled: true,
    defaultCategory: "ai_systems",
    autoHugeAmount: 2500000,
  });
  const [loading, setLoading] = useState(true);
  const [composing, setComposing] = useState(false);
  const [savingCfg, setSavingCfg] = useState(false);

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
      headline: headline.trim() || fallback.headline,
      subtitle: subtitle.trim() || fallback.subtitle,
      summary: summary.trim() || fallback.summary,
      body: body.trim() || fallback.body,
      highlightLabel: highlightLabel.trim() || fallback.highlightLabel,
      highlightValue: highlightValue.trim() || fallback.highlightValue,
      images: mixedForIssue,
      readTime: "6 min read",
      status: "pending_approval",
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
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void refresh();
  }, []);

  const applyCategoryPreset = (cat: NewsletterCategory) => {
    setCategory(cat);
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
        overrideAdminEmail: adminEmail || undefined,
      });
      setItems((prev) => [res.item, ...prev]);
      toast.success(
        res.emailedTo
          ? `Executive dispatch saved & emailed to ${res.emailedTo}`
          : "Newsletter draft created & awaiting admin approval",
      );
      setTopic("");
      setSelectedImages(pickMixedRandomImages(category, 3));
    } catch (e) {
      toast.error(
        e instanceof Error ? e.message : "Could not compose newsletter",
      );
    } finally {
      setComposing(false);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const published = await approveAdminNewsletter(id);
      setItems((prev) =>
        prev.map((n) =>
          n.id === id ? (published ?? { ...n, status: "published" }) : n,
        ),
      );
      toast.success(
        "Newsletter approved and shared in full-screen to all members",
      );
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

  const pendingItems = items.filter((i) => i.status === "pending_approval");
  const publishedItems = items.filter((i) => i.status === "published");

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
              ) before you share it with members.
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

      {/* Branded Multi-Image Newsletter Composer */}
      <Card className="glass-card space-y-5 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 font-[Space_Grotesk] text-lg font-bold">
              <Newspaper className="h-5 w-5 text-primary" />
              Compose Branded VIET AI Newsletter
            </div>
            <p className="text-xs text-muted-foreground">
              Creates a multi-image institutional dispatch, automatically emails a preview copy to{" "}
              <span className="font-mono">{adminEmail || "configured admin email"}</span>, and waits for your approval.
            </p>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => applyCategoryPreset(category)}
          >
            Load Branded Template
          </Button>
        </div>

        <div className="grid gap-3 md:grid-cols-3">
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
                <SelectItem value="ai_systems">AI Systems</SelectItem>
                <SelectItem value="world_crypto">World Crypto News</SelectItem>
                <SelectItem value="huge_investment">
                  Huge Investment Mandate
                </SelectItem>
                <SelectItem value="withdrawals">
                  Withdrawals &amp; Payouts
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
            <Label className="text-xs">Focus / Angle (Optional for AI Draft)</Label>
            <Input
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="e.g. BTC spot ETF inflows + $5M AI bot mandate"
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
            placeholder="Brief lead summary shown at top of the full-screen reader..."
          />
        </div>

        <div>
          <Label className="text-xs">
            Long-Form Newsletter Sections &amp; Body{" "}
            <span className="font-normal text-muted-foreground">
              (use ## Heading to split inline images automatically, or leave blank for 5-section auto dispatch)
            </span>
          </Label>
          <Textarea
            rows={8}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Full multi-section institutional newsletter copy (leave blank to auto-compose 5 rich sections with mixed imagery)..."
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
              : "Compose & Email Preview to Admin"}
          </Button>
          <Button
            type="button"
            variant="outline"
            disabled={composing}
            onClick={() => void handleCompose(true)}
          >
            <Sparkles className="mr-1.5 h-4 w-4 text-primary" />
            AI-Draft &amp; Email Preview
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => openInboxEmailPreview(buildComposerDraftItem(), false)}
          >
            <Mail className="mr-1.5 h-4 w-4 text-primary" />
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
              Preview full-screen newsletters, edit copy or visuals, and approve when ready to display across all member accounts.
            </p>
          </div>
          {loading && (
            <span className="text-xs text-muted-foreground">Syncing...</span>
          )}
        </div>

        {pendingItems.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border/60 py-8 text-center text-sm text-muted-foreground">
            No pending newsletter drafts. Compose one above or enable Daily Auto-Compose.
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
                    <div className="grid gap-2 md:grid-cols-2">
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
                          <Badge className="bg-warning/15 text-warning border border-warning/30">
                            Pending Approval
                          </Badge>
                          {item.autoDaily && (
                            <Badge variant="outline">Daily Auto</Badge>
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
                            Preview copy sent to {item.emailedTo}
                          </div>
                        )}
                      </div>

                      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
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
            Approved newsletters shared with members will appear here.
          </div>
        ) : (
          <div className="space-y-2.5">
            {publishedItems.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 p-3 text-sm"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-success/15 text-success">
                      Published
                    </Badge>
                    <span className="text-xs text-muted-foreground">
                      {NEWSLETTER_CATEGORY_META[item.category].shortLabel} ·{" "}
                      {new Date(item.approvedAt ?? item.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div className="mt-1 truncate font-medium">
                    {item.headline}
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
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
            ))}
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
                      : "All Active Member Inboxes"}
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
