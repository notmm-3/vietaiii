# Viet AI

Prompt:

Build a modern, responsive crypto trading & investment platform based on the provided UI screenshots. Match the dark fintech design, layout, and structure exactly, including gradients, cards, charts, and spacing.

🌐 CORE PAGES (MATCH SCREENSHOTS)

Create the following fully functional pages:

Homepage (Landing Page)

 Hero section with headline, CTA buttons, and live market charts

 Features section (AI trading, copy trading, signals)

 Market overview (crypto + forex prices)

 Investment plans / trading benefits

 Testimonials and trust indicators

 Footer with links and crypto icons

Login / Authentication Page

 Email + password login

 “Remember me” + forgot password

 Clean centered card UI

 Add registration page

 Add 2FA option (optional toggle)

User Dashboard

 Account balance, profit, deposit, withdrawal stats

 Live trading chart (TradingView style)

 Quick trade panel (buy/sell)

 Recent trades list

 Market overview widgets

 Referral system with link

 Wallet connect button

Copy Trading Page

 Grid of traders (cards)

 Each trader shows:

 Name, strategy, ROI, PnL

 Investment amount

 “Copy Trade” button

 Copy trading history table

 Ability to start/stop copying

AI Trading Bot Page

 List of AI bots (cards)

 Each bot shows:

 ROI %, duration, risk level

 Minimum investment

 “Activate Bot” button

 User can activate bot and track profit

 Show active bots + earnings

Premium Signals Page

 Subscription-based signals

 Different plans (monthly pricing)

 Show:

 Success rate

 Features (notifications, analysis)

 “Subscribe” button

 Lock signals unless subscribed

📱 RESPONSIVENESS

 Fully responsive (mobile + tablet + desktop)

 Mobile sidebar menu (collapsible)

 Touch-friendly buttons

 Optimized cards and charts for small screens

⚙️ FUNCTIONALITY (IMPORTANT)

 All sidebar menu links must work

 Buttons must be interactive (no dead UI)

 Simulate trading activity (mock or real API-ready)

 User authentication system

 Store:

 User balance

 Trades

 Active bots

 Subscriptions

👑 ADMIN DASHBOARD (VERY IMPORTANT)

Create a secure admin panel with full control:

Admin Features:

 View all users

 Name, email, phone number

 Balance

 Activity

 Manage Users:

 Credit / debit balance

 Suspend / activate accounts

 Manage AI Bots:

 Add / edit / delete bots

 Set ROI %, duration, risk, minimum deposit

 Manage Trading Signals:

 Add / edit / delete signals

 Set price, success rate, features

 Manage Copy Traders:

 Add trader profiles

 Set ROI, stats, performance

 Transactions:

 View deposits / withdrawals

 Approve or reject transactions

 Notifications:

 Send email or in-app messages to users

🎨 UI / UX REQUIREMENTS

 Dark theme (navy/blue gradient like screenshots)

 Glassmorphism cards

 Smooth hover effects

 Button animations

 Loading skeletons

 Toast notifications

 Clean typography

 Professional fintech look

🔐 SECURITY (BASIC)

 Authentication with JWT/session

 Password hashing

 Role-based access (admin vs user)

🧠 EXTRA (OPTIONAL BUT STRONG)

 Add fake/live price feeds (BTC, ETH, Forex)

 Add TradingView widget integration

 Add referral commission system

 Add wallet connection (crypto)

⚡ SHORT VERSION (IF TOOL NEEDS IT)

If your builder prefers short prompts:

Build a responsive crypto trading platform matching my screenshots with homepage, login, user dashboard, copy trading, AI bots, and premium signals. Include full functionality, working navigation, and admin dashboard where admin can manage users, bots, signals, traders, balances, and view user phone numbers. Use modern dark fintech UI with animations and mobile support.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://vietaii.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/5ddca980-7279-4639-afc1-cd0911c32793).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
