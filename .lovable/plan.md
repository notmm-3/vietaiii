# VIET AI — Crypto Trading & Investment Platform

Full-stack dark fintech platform matching the provided screenshots, branded as **VIET AI**. Built on TanStack Start + Lovable Cloud with real crypto prices (CoinGecko) and TradingView chart widgets.

## Design system

- Dark navy base (`#0b1120` → `#0f172a`), electric blue → cyan gradient accents matching screenshots
- Glassmorphism cards (blurred surfaces, subtle borders, soft glows)
- Semantic tokens in `src/styles.css` (no hardcoded colors in components)
- Typography: Inter + Space Grotesk display; smooth hover/press animations, skeletons, toasts (sonner)
- Mobile-first: collapsible sidebar, touch targets ≥44px, responsive grids

## Public site

**`/` — Landing page**
- Hero: "Trade Global Markets With Confidence" + CTAs + mini live market chart
- 4 feature tiles (Trading Tools, Trading Products, Trading Platforms, Portfolio Diversify)
- Live market overview (BTC, ETH, EUR/USD, GBP/USD — real CoinGecko + mock forex)
- Trading products grid (Forex, Stocks, Metals, Indices)
- Crypto trading section + "Learn from Market Experts"
- Copy Trading benefits + About Us
- Investment plans (3 tiers with ROI %)
- Advanced trading tools + "Why VIET AI"
- Testimonials, brand strip (BTC/ETH/USDT/BNB icons), footer

**`/auth` — Login + Register (tabbed)**
- Centered glass card, VIET AI logo, "Welcome Back" / "Create Account"
- Email + password, Remember me, Forgot password
- Google sign-in via Lovable broker
- Optional 2FA toggle on register (stored on profile; enforcement stubbed to TOTP-ready field)

## Authenticated app (`/_authenticated/*`)

Shared layout: collapsible sidebar (Overview, Portfolio & Investments, Trading & Markets, Market Intelligence, Wallet & Funds, Credit & Financing, Account Management, Growth & Rewards, Support & Help, Sign Out) + top bar (logo, LIVE ticker, account balance chip, Quick Trade, notifications, theme toggle, user menu).

- **`/dashboard`** — Welcome header, Account Balance card + Deposit/Withdraw, Total Profit/Deposit/Withdrawal/Bonus stat cards, Verified banner, Connect Wallet promo, Market Overview with **TradingView Advanced Chart widget**, Quick Trade / Place a Trade panel (asset, amount, leverage, expiration, BUY/SELL — creates a mock trade), Latest Trades table, TradingView mini symbol widgets, crypto/forex table, Top Stories
- **`/copy-trading`** — Stats (Active Copies, Total Invested, Current Value, Total P&L), grid of trader cards (name, strategy tag, ROI, PnL, Investment, Current Value, win rate, View Details + Copy/Stop toggle), Copy Trading History table
- **`/ai-bots`** — Hero + bot grid (ROI %, duration, risk badge, min investment, Activate/Deactivate); Active Bots section with live simulated earnings tick
- **`/signals`** — Premium Trading Signals grid (monthly pricing, success rate, feature list, Subscribe). Signal details locked behind active subscription
- **`/wallet`** — Deposit Funds, Withdraw Funds, Internal Transfer (mock flows create pending transactions)
- **`/portfolio`, `/investment-plans`, `/performance`, `/live-markets`, `/referrals`, `/profile`, `/account-verified`, `/support`, `/credit`** — real pages with content, not stubs
- **`/referrals`** — personal referral link, commission tracker, referred users list

## Admin (`/_authenticated/_admin/*`)

Role-gated via `has_role(auth.uid(),'admin')`. Sidebar variant.

- **`/admin`** — KPIs (users, deposits, withdrawals pending, active bots/subs)
- **`/admin/users`** — table (name, email, phone, balance, status, joined); actions: credit/debit balance, suspend/activate, set verified, view activity
- **`/admin/bots`** — CRUD (name, ROI %, duration, risk, min deposit, active)
- **`/admin/signals`** — CRUD (name, monthly price, success rate, features[])
- **`/admin/traders`** — CRUD copy-trading profiles (name, strategy, ROI, PnL, win rate, avatar)
- **`/admin/transactions`** — deposits/withdrawals list; Approve / Reject (updates balance)
- **`/admin/notifications`** — send in-app notification to one/all users

## Backend (Lovable Cloud)

Enable Cloud. Single migration creating tables + RLS + GRANTs + seed data.

**Tables** (all `public`, RLS on, service_role granted, authenticated granted per policy):
- `profiles` (id=auth.users, full_name, email, phone, avatar_url, is_suspended, is_verified, two_fa_enabled, referral_code, referred_by, created_at) — auto-created via `on_auth_user_created` trigger
- `app_role` enum (`admin`, `user`) + `user_roles` + security-definer `has_role()`
- `wallets` (user_id PK, balance numeric, total_profit, total_deposit, total_withdrawal, bonus)
- `transactions` (id, user_id, type[deposit|withdrawal|bonus|trade|adjustment], amount, status[pending|approved|rejected], note, created_at)
- `trades` (id, user_id, asset, side[buy|sell], amount, leverage, expiration, entry_price, exit_price, pnl, status[open|win|loss], created_at)
- `bots` (id, name, description, roi_percent, duration_days, risk[low|med|high], min_investment, active)
- `bot_activations` (id, user_id, bot_id, invested, current_earnings, active, activated_at)
- `signals` (id, name, monthly_price, success_rate, features text[], active)
- `signal_subscriptions` (id, user_id, signal_id, active, started_at, ends_at)
- `traders` (id, name, strategy, roi_percent, pnl, win_rate, avatar_url, active, months_active)
- `copy_positions` (id, user_id, trader_id, invested, current_value, pnl, active, started_at)
- `notifications` (id, user_id nullable=broadcast, title, body, read, created_at)
- `referrals` (id, referrer_id, referred_id, commission_earned, created_at)

**RLS pattern**: users read/write own rows via `auth.uid()`; admins full access via `has_role`; catalog tables (`bots`, `signals`, `traders`) public SELECT for `authenticated`.

**Seed**: 5 bots, 6 signals (from screenshot), 12 copy traders (from screenshot).

**Server functions** (`src/lib/*.functions.ts`, `requireSupabaseAuth`):
- Wallet: `getMyWallet`, `requestDeposit`, `requestWithdrawal`
- Trades: `placeTrade`, `listMyTrades`, `resolveTrade` (auto win/loss simulation)
- Bots: `listBots`, `activateBot`, `deactivateBot`, `listMyBotActivations`
- Signals: `listSignals`, `subscribeSignal`, `listMySubscriptions`
- Copy: `listTraders`, `startCopy`, `stopCopy`, `listMyCopyPositions`
- Referrals: `getMyReferralStats`
- Notifications: `listMyNotifications`, `markNotificationRead`
- Admin (checks `has_role` first): `adminListUsers`, `adminAdjustBalance`, `adminSetSuspended`, `adminUpsertBot/Signal/Trader`, `adminDeleteBot/Signal/Trader`, `adminApproveTransaction`, `adminRejectTransaction`, `adminSendNotification`

**Public server function**: `getCryptoPrices` fetches CoinGecko (BTC, ETH, BNB, SOL) server-side (no key needed) and returns prices for landing + dashboard.

## Security

- Auth via Supabase (email/password + Google broker)
- Passwords hashed by Supabase; HIBP check enabled
- Roles in separate `user_roles` table with `has_role()` security-definer
- All admin server fns re-verify role server-side
- Zod validation on every mutation input
- RLS on all tables; owner-scoped policies

## Tech notes

- TradingView: embed official free widgets (Advanced Chart, Mini Symbol, Ticker Tape) via `<ClientOnly>` — no API key
- CoinGecko public API for prices (server-fn cached 30s)
- All routes have unique `head()` SEO metadata
- The first bootstrap admin: after Cloud enable, first user signing up with email `admin@vietai.app` gets `admin` role via signup trigger (documented, editable)

## Out of scope (explicit)

- Real crypto wallet connection (Web3 provider) — "Connect Wallet" button shows modal saying coming soon; DB has `wallet_address` field ready
- Real payments/Stripe — deposits/withdrawals are admin-approved mock flows
- Real 2FA TOTP verification — toggle stored on profile; enforcement stubbed
- Email sending for notifications — in-app only (email domain not set up)

Ready to build in one pass once approved.