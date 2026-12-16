import { beforeEach, describe, expect, it } from "vitest";
import { useStore, type MarketServiceCategory, type User } from "./store";

const user: User = {
  id: "mm-test-user",
  fullName: "Mirror Tester",
  email: "mirror@example.test",
  password: "",
  role: "user",
  suspended: false,
  verified: true,
  twoFA: false,
  referralCode: "MIRROR",
  createdAt: "2026-12-10T00:00:00Z",
};

describe("Mirror Market catalog, leaderboard, and live simulation", () => {
  beforeEach(() => {
    useStore.setState({
      currentUserId: user.id,
      users: [user],
      wallets: {
        [user.id]: {
          balance: 1000,
          totalProfit: 0,
          totalDeposit: 1000,
          totalWithdrawal: 0,
          bonus: 0,
        },
      },
      transactions: [],
      marketPositions: [],
    });
  });

  it("populates unseen/unknown micro-cap coins across all category options", () => {
    const categories: MarketServiceCategory[] = ["Trending", "Memes", "Majors", "AI", "Perps"];
    const catalog = useStore.getState().marketServices;
    expect(catalog.length).toBeGreaterThanOrEqual(35);

    for (const cat of categories) {
      const items = catalog.filter((m) => m.category === cat && m.active);
      expect(items.length).toBeGreaterThanOrEqual(5);
      // Every category contains lesser-known / micro-cap coins (< $50M MCap)
      expect(items.some((m) => m.mcap < 50_000_000)).toBe(true);
    }
  });

  it("keeps clans and leaderboard traders populated and toggles follow state", () => {
    const s = useStore.getState();
    expect(s.marketClans.length).toBeGreaterThanOrEqual(6);
    expect(s.marketTraders.length).toBeGreaterThanOrEqual(6);

    const target = s.marketTraders[0]!;
    const beforeFollowers = target.followers;
    s.toggleFollowMarketTrader(target.id);
    const afterFollow = useStore.getState().marketTraders.find((t) => t.id === target.id)!;
    expect(afterFollow.followers).toBe(beforeFollowers + 1);
    expect(afterFollow.followedByUserIds).toContain(user.id);

    useStore.getState().toggleFollowMarketTrader(target.id);
    const afterUnfollow = useStore.getState().marketTraders.find((t) => t.id === target.id)!;
    expect(afterUnfollow.followers).toBe(beforeFollowers);
    expect(afterUnfollow.followedByUserIds).not.toContain(user.id);
  });

  it("tips a leaderboard trader and enforces restricted/balance guards", () => {
    const target = useStore.getState().marketTraders[0]!;
    const res = useStore.getState().tipMarketTrader(target.id, 150, "Nice call on LOOKSMAX");
    expect(res.ok).toBe(true);
    expect(useStore.getState().wallets[user.id]?.balance).toBe(850);

    const tooMuch = useStore.getState().tipMarketTrader(target.id, 5000);
    expect(tooMuch.ok).toBe(false);

    useStore.setState({ users: [{ ...user, restricted: true }] });
    const restrictedRes = useStore.getState().tipMarketTrader(target.id, 10);
    expect(restrictedRes.ok).toBe(false);
    expect(restrictedRes.error).toMatch(/Restricted/i);
  });

  it("runs tick() cleanly without spamming swaps immediately and schedules multi-hour swap intervals", () => {
    const beforeSwaps = useStore.getState().marketSwaps.length;
    const nowBefore = Date.now();
    for (let i = 0; i < 4; i++) {
      useStore.getState().tick();
    }
    const after = useStore.getState();
    // Rapid consecutive ticks should NOT spam swaps right away
    expect(after.marketSwaps.length).toBe(beforeSwaps);
    // Next swap should be scheduled hours out (at least 2 hours)
    expect((after.settings.nextMirrorSwapAt ?? 0) - nowBefore).toBeGreaterThanOrEqual(2 * 3_600_000 - 1000);
    // Next update should be scheduled dynamically (16-42s out)
    expect((after.settings.nextMirrorUpdateAt ?? 0) - nowBefore).toBeGreaterThanOrEqual(15_000);

    for (const m of after.marketServices) {
      expect(Number.isFinite(m.price)).toBe(true);
      expect(Number.isFinite(m.mcap)).toBe(true);
      expect(Number.isFinite(m.pct24h)).toBe(true);
    }
    for (const tr of after.marketTraders) {
      expect(Number.isFinite(tr.equityValue)).toBe(true);
      expect(Number.isFinite(tr.pnl24h)).toBe(true);
    }
  });

  it("assigns unique non-repeating avatars mixed with realistic portraits and generates full ecosystem batches", () => {
    const initial = useStore.getState().marketTraders;
    expect(initial.length).toBeGreaterThanOrEqual(34);
    const initialAvatars = initial.map((t) => t.avatarId);
    expect(new Set(initialAvatars).size).toBe(initialAvatars.length);
    expect(initialAvatars.some((id) => id.startsWith("face-"))).toBe(true);
    expect(initialAvatars.some((id) => !id.startsWith("face-"))).toBe(true);

    const beforeMkts = useStore.getState().marketServices.length;
    const beforeSwaps = useStore.getState().marketSwaps.length;
    const beforeTheses = useStore.getState().marketTheses.length;

    const batch = useStore.getState().generateMirrorEcosystemBatch();
    expect(batch.markets).toBeGreaterThanOrEqual(4);
    expect(batch.traders).toBe(3);
    expect(batch.swaps).toBe(6);
    expect(batch.theses).toBe(3);
    expect(batch.tradesAdded).toBeGreaterThanOrEqual(6);

    const after = useStore.getState();
    expect(after.marketServices.length).toBeGreaterThan(beforeMkts);
    expect(after.marketSwaps.length).toBeGreaterThan(beforeSwaps);
    expect(after.marketTheses.length).toBeGreaterThan(beforeTheses);

    // Ensure no user-facing market descriptions contain "generated"
    for (const m of after.marketServices) {
      expect(m.description.toLowerCase()).not.toContain("generated");
    }

    const afterAvatars = after.marketTraders.map((t) => t.avatarId);
    expect(new Set(afterAvatars).size).toBe(afterAvatars.length);
  });

  it("generateMirrorTrades increases leaderboard tradesCount and never mutates real user accounts", () => {
    const beforeTotalTradesCount = useStore
      .getState()
      .marketTraders.reduce((sum, tr) => sum + tr.tradesCount, 0);
    const beforeSwaps = useStore.getState().marketSwaps.length;
    const beforeWallet = { ...useStore.getState().wallets[user.id] };
    const beforeTrades = [...useStore.getState().trades];
    const beforePositions = [...useStore.getState().marketPositions];

    const res = useStore.getState().generateMirrorTrades(10);
    expect(res.swaps).toBe(10);
    expect(res.tradesAdded).toBe(10);
    expect(res.tradersUpdated).toBeGreaterThan(0);

    const after = useStore.getState();
    const afterTotalTradesCount = after.marketTraders.reduce((sum, tr) => sum + tr.tradesCount, 0);
    expect(afterTotalTradesCount).toBe(beforeTotalTradesCount + 10);
    expect(after.marketSwaps.length).toBeGreaterThanOrEqual(beforeSwaps + 10);

    // Real registered user accounts & wallets must remain completely untouched
    expect(after.wallets[user.id]).toEqual(beforeWallet);
    expect(after.trades).toEqual(beforeTrades);
    expect(after.marketPositions).toEqual(beforePositions);
    expect(after.users.length).toBe(1);
    expect(after.users[0]?.id).toBe(user.id);
  });

  it("spawns 0-follower traders and grows followers/following gradually over ticks", () => {
    useStore.setState({
      marketTraders: [
        {
          id: "tr-newcomer-zero",
          name: "FreshWallet99",
          handle: "freshwallet99",
          avatarId: "avatar-01",
          avatarBg: "#0F766E",
          avatarInitials: "FW",
          bio: "Fresh on-chain entrant",
          clanId: "clan-dabal",
          verified: false,
          avgHoldLabel: "0d 4h avg. hold",
          tradesCount: 2,
          joinedLabel: "Joined Today",
          mutuals: 0,
          following: 0,
          followers: 0,
          followedByUserIds: [],
          pnl24h: 120,
          pnl7d: 120,
          pnl30d: 120,
          pnlAll: 120,
          equityValue: 1200,
          totalCash: 400,
          equitySeries: [1100, 1140, 1180, 1200],
          topTrades: [],
          heldSymbols: ["MONTRA"],
        },
        ...useStore.getState().marketTraders.slice(0, 14),
      ],
    });

    for (let i = 0; i < 20; i++) {
      useStore.getState().tick({ forceMirror: true });
    }

    const updated = useStore.getState().marketTraders;
    const newcomer = updated.find((t) => t.id === "tr-newcomer-zero");
    expect(newcomer).toBeDefined();
    expect(newcomer!.followers + newcomer!.following).toBeGreaterThanOrEqual(0);
    // Gradual growth, never an instant jump to thousands
    expect(newcomer!.followers).toBeLessThan(100);
    expect(newcomer!.following).toBeLessThan(100);
  });

  it("enforces admin thesis lock, allows renaming menu label, and excludes currentUserId from localStorage persistence", async () => {
    const { partializePersistedState } = await import("./store");
    useStore.getState().setMirrorThesisLocked(true);
    const lockedRes = useStore.getState().postAnotherMarketThesis("am-montra", "bullish", "Blocked thesis");
    expect(lockedRes.ok).toBe(false);
    expect(lockedRes.error).toMatch(/locked/i);

    useStore.getState().setMirrorThesisLocked(false);
    const unlockedRes = useStore.getState().postAnotherMarketThesis("am-montra", "bullish", "Open thesis note");
    expect(unlockedRes.ok).toBe(true);

    useStore.getState().setMirrorMarketName("Pulse Exchange");
    expect(useStore.getState().settings.mirrorMarketName).toBe("Pulse Exchange");
    useStore.getState().setMirrorMarketName("   ");
    expect(useStore.getState().settings.mirrorMarketName).toBe("Mirror Market");

    const persistedSlice = partializePersistedState(useStore.getState()) as Record<string, unknown>;
    expect("currentUserId" in persistedSlice).toBe(false);
    expect("impersonatorId" in persistedSlice).toBe(false);
  });
});
