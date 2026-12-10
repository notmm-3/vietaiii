export type Faq = { q: string; a: string };
export type Section = { h: string; p: string[] };
export type Article = {
  slug: string;
  category: string;
  title: string;
  description: string;
  answer: string;
  sections: Section[];
  faqs: Faq[];
  related: { label: string; to: string }[];
  published: string;
};

const RISK =
  "Trading, mining and digital asset products involve risk, including the possible loss of funds. Figures shown on the platform are estimates or historical displays and are not a guarantee of future results.";
export const RISK_NOTE = RISK;

export const ARTICLES: Article[] = [
  {
    slug: "what-is-ai-trading",
    category: "Artificial Intelligence and Trading",
    title: "What Is AI Trading? A Clear Guide for Beginners",
    description: "Learn what AI trading is, how trading bots use rules and data, their limits and risks, and how VietAi presents automated trading tools.",
    answer: "AI trading is the use of software that analyses market data and places or suggests trades according to programmed rules, statistical models or machine-learning techniques, with limited manual input.",
    sections: [
      { h: "How AI trading works", p: [
        "An AI trading system collects market inputs such as price, volume and volatility, evaluates them against a strategy, and produces a decision: buy, sell, hold or adjust position size.",
        "Some systems rely on fixed technical indicators, while others use statistical or machine-learning models trained on historical data. In every case the system follows its configuration; it does not understand the market the way a person does.",
      ] },
      { h: "What AI trading can and cannot do", p: [
        "Automation can react quickly, run around the clock and apply the same rules consistently without emotion.",
        "It cannot predict unexpected news, guarantee profits or remove market risk. Models trained on past data can perform poorly when market conditions change.",
      ] },
      { h: "How VietAi presents AI trading", p: [
        "VietAi offers AI trading bots with a stated risk level, minimum investment, duration and displayed performance. Members review these details in a checkout step before activating a bot and can follow activity in their dashboard.",
      ] },
    ],
    faqs: [
      { q: "Can AI trading bots lose money?", a: "Yes. Any automated strategy can lose money because markets are uncertain and no model predicts every movement." },
      { q: "Is AI trading suitable for beginners?", a: "Beginners can use automated tools, but they should first understand the strategy, fees, risk level and the possibility of loss." },
    ],
    related: [{ label: "AI Trading Bots", to: "/platform/ai-bots" }, { label: "What Is Algorithmic Trading?", to: "/learn/what-is-algorithmic-trading" }],
    published: "2026-10-24",
  },
  {
    slug: "what-is-algorithmic-trading",
    category: "Automated Trading",
    title: "What Is Algorithmic Trading and How Is It Different from AI?",
    description: "Algorithmic trading explained: rule-based execution, how it differs from AI-driven models, common strategies and the main risks.",
    answer: "Algorithmic trading is the automatic execution of trades according to predefined rules such as price levels, timing or indicator signals. AI trading is a subset that uses adaptive or learned models.",
    sections: [
      { h: "Common algorithmic strategies", p: [
        "Trend following buys rising assets and sells falling ones. Mean reversion assumes prices return toward an average. Breakout strategies trade when price leaves a defined range.",
      ] },
      { h: "Risks of algorithmic trading", p: [
        "Execution risk, slippage, sudden volatility, technical outages and over-optimised strategies are the most common causes of losses.",
      ] },
      { h: "How to evaluate an automated strategy", p: [
        "Look at drawdown, the length of the track record, whether results are live or simulated, the costs involved and how the strategy behaves in falling markets.",
      ] },
    ],
    faqs: [{ q: "Are historical results a guarantee?", a: "No. Past or simulated performance does not guarantee future outcomes." }],
    related: [{ label: "What Is AI Trading?", to: "/learn/what-is-ai-trading" }, { label: "Copy Trading", to: "/platform/copy-trading" }],
    published: "2026-10-24",
  },
  {
    slug: "what-is-copy-trading",
    category: "Copy Trading",
    title: "What Is Copy Trading? How Strategy Replication Works",
    description: "Understand copy trading: how following a trader works, how to read ROI and win rate, and the risks of replicating someone else's strategy.",
    answer: "Copy trading lets you follow a selected trader or strategy so that their positions are mirrored in your account in proportion to the amount you allocate.",
    sections: [
      { h: "How copy trading works", p: [
        "You choose a trader, allocate an amount and the platform reflects that trader's activity on your allocation. Gains and losses follow the trader's results.",
      ] },
      { h: "Reading trader statistics", p: [
        "ROI, win rate, months active and number of followers are useful together, but none of them alone shows risk. A high ROI over a short period may reflect high risk.",
      ] },
      { h: "Copy trading on VietAi", p: [
        "VietAi lists traders with displayed ROI, win rate and minimum investment. Members confirm details in a checkout step before following a trader.",
      ] },
    ],
    faqs: [{ q: "Can I lose money copy trading?", a: "Yes. If the trader you follow loses, your allocation loses too." }],
    related: [{ label: "Copy Trading", to: "/platform/copy-trading" }, { label: "What Are Trading Signals?", to: "/learn/what-are-trading-signals" }],
    published: "2026-10-24",
  },
  {
    slug: "what-are-trading-signals",
    category: "Automated Trading",
    title: "What Are Trading Signals and How Are They Generated?",
    description: "Trading signals explained: entry, exit and stop-loss levels, how analysts and algorithms create them, and how to use them responsibly.",
    answer: "A trading signal is a suggestion to buy or sell an asset, usually with an entry price, a target and a stop-loss, produced by an analyst or an algorithm.",
    sections: [
      { h: "How signals are produced", p: [
        "Signals may come from technical analysis, fundamental events, quantitative models or a combination. Quality depends on the method and the discipline of the provider.",
      ] },
      { h: "Using signals responsibly", p: [
        "Treat signals as information, size positions conservatively and always use a stop-loss. No signal service is correct every time.",
      ] },
    ],
    faqs: [{ q: "Does VietAi offer signals?", a: "Yes. VietAi offers premium signal plans that members can subscribe to after reviewing the plan details." }],
    related: [{ label: "Premium Signals", to: "/platform/premium-signals" }],
    published: "2026-10-24",
  },
  {
    slug: "what-is-forex-trading",
    category: "Forex Trading",
    title: "What Is Forex Trading? Currency Markets Explained",
    description: "Forex trading basics: currency pairs, pips, leverage, automated forex trading and the risks to understand before you start.",
    answer: "Forex trading is the buying of one currency while selling another, quoted as a currency pair such as EUR/USD, in a global market open 24 hours a day on weekdays.",
    sections: [
      { h: "Currency pairs and pips", p: [
        "The first currency is the base and the second is the quote. A pip is the smallest standard price movement, used to measure gains and losses.",
      ] },
      { h: "Automated forex trading", p: [
        "Automated forex systems follow rules on currency pairs. Leverage can magnify both gains and losses, so position sizing is essential.",
      ] },
    ],
    faqs: [{ q: "Is forex trading risky?", a: "Yes. Leverage and fast price changes mean losses can occur quickly." }],
    related: [{ label: "Live Markets", to: "/platform/live-markets" }, { label: "What Is AI Trading?", to: "/learn/what-is-ai-trading" }],
    published: "2026-10-24",
  },
  {
    slug: "what-is-a-crypto-wallet",
    category: "Crypto Wallets",
    title: "What Is a Cryptocurrency Wallet and How Does It Work?",
    description: "Learn how crypto wallets work, what a wallet address and network are, custodial vs non-custodial wallets, and wallet security basics.",
    answer: "A cryptocurrency wallet is a tool that manages the keys and addresses needed to receive, hold and send digital assets on a blockchain network.",
    sections: [
      { h: "Wallet addresses and networks", p: [
        "A wallet address is a public identifier you share to receive funds. Each address belongs to a specific blockchain network such as Bitcoin, Ethereum (ERC-20) or Tron (TRC-20). Sending on the wrong network can result in permanent loss.",
      ] },
      { h: "Custodial vs non-custodial", p: [
        "In a custodial wallet a provider manages the keys for you. In a non-custodial wallet you hold the keys yourself. Never share a private key or recovery phrase with anyone, including support staff.",
      ] },
      { h: "Wallet features on VietAi", p: [
        "VietAi's Crypto Vault lets signed-in members view supported coin balances, receive using a displayed address and QR code, send, transfer, swap between supported coins and review history. VietAi never asks for your private key or seed phrase.",
      ] },
    ],
    faqs: [
      { q: "Does VietAi support crypto wallets?", a: "Yes. Members can use the Crypto Vault for supported coins after signing in, subject to account settings." },
      { q: "What happens if I send on the wrong network?", a: "Funds sent on the wrong network may be unrecoverable. Always check the network before sending." },
    ],
    related: [{ label: "How to Receive USDT", to: "/learn/how-to-receive-usdt" }],
    published: "2026-10-24",
  },
  {
    slug: "how-to-receive-usdt",
    category: "Cryptocurrency",
    title: "How to Receive USDT Safely: Networks, Addresses and Checks",
    description: "Step-by-step guide to receiving USDT: choosing TRC-20 or ERC-20, copying the right address, confirming the transfer and avoiding mistakes.",
    answer: "To receive USDT, choose the network the sender will use, share the matching wallet address or QR code, and wait for the transaction to be confirmed on that network.",
    sections: [
      { h: "Step by step", p: [
        "1. Open your wallet and select USDT. 2. Choose the network, for example TRC-20 or ERC-20. 3. Copy the address or show the QR code. 4. Ask the sender to use exactly that network. 5. Check the transaction status until it is confirmed.",
      ] },
      { h: "Common mistakes", p: [
        "Mixing networks, copying an incomplete address and trusting addresses sent through unofficial messages are the most frequent causes of lost funds.",
      ] },
    ],
    faqs: [{ q: "Which network is cheaper?", a: "Fees change over time; TRC-20 transfers are often lower cost than ERC-20, but always check current fees." }],
    related: [{ label: "What Is a Crypto Wallet?", to: "/learn/what-is-a-crypto-wallet" }],
    published: "2026-10-24",
  },
  {
    slug: "what-is-cloud-mining",
    category: "Cloud Mining",
    title: "What Is Cloud Mining? Hash Rate, Profitability and Risks",
    description: "Cloud mining explained: how crypto mining works, what hash rate means, what affects profitability and the risks of mining products.",
    answer: "Cloud mining is a service where you pay for a share of mining capacity, measured as hash rate, instead of buying and running mining hardware yourself.",
    sections: [
      { h: "How crypto mining works", p: [
        "Miners use computing power to validate blocks on proof-of-work networks such as Bitcoin and receive rewards. Hash rate measures how much computing work is performed.",
      ] },
      { h: "What affects profitability", p: [
        "Coin price, network difficulty, electricity and maintenance costs, contract fees and contract length all change the outcome.",
      ] },
      { h: "Mining products on VietAi", p: [
        "VietAi offers mining and gold mining products with displayed daily estimates calculated by the platform. These figures are platform estimates, not verified production from specific hardware, and are not guaranteed.",
      ] },
    ],
    faqs: [{ q: "Is cloud mining guaranteed income?", a: "No. Results depend on many factors and estimates can differ from actual outcomes." }],
    related: [{ label: "Mining", to: "/platform/mining" }, { label: "Gold Investment Guide", to: "/learn/gold-investment-guide" }],
    published: "2026-10-24",
  },
  {
    slug: "gold-investment-guide",
    category: "Gold Investment",
    title: "Gold Investment Guide: How Beginners Invest in Gold Online",
    description: "What gold investment is, ways to buy gold online, what digital gold means, the risks involved and the gold-related products VietAi offers.",
    answer: "Gold investment means gaining exposure to the price of gold through physical bullion, gold funds, digital gold products or other gold-related products.",
    sections: [
      { h: "Ways to invest in gold", p: [
        "Physical bars and coins give direct ownership but require storage. Gold funds track the price. Digital gold products record ownership or exposure electronically; always check who holds the gold and how it is stored.",
      ] },
      { h: "Risks of gold investment", p: [
        "Gold prices move up and down, products can carry fees, and liquidity and custody arrangements vary between providers.",
      ] },
      { h: "Gold-related services on VietAi", p: [
        "VietAi offers Gold Mining plans with displayed daily USD estimates. They are platform products, not purchases of physical gold, and VietAi does not deliver physical gold.",
      ] },
    ],
    faqs: [
      { q: "Can I buy physical gold on VietAi?", a: "No. VietAi's gold products are platform plans and do not include physical gold delivery." },
      { q: "What is digital gold?", a: "Digital gold is an electronic record of gold ownership or exposure; the details depend entirely on the provider." },
    ],
    related: [{ label: "Gold Mining", to: "/platform/gold-mining" }, { label: "What Is Cloud Mining?", to: "/learn/what-is-cloud-mining" }],
    published: "2026-10-24",
  },
  {
    slug: "risks-of-automated-trading",
    category: "Trading Risk Management",
    title: "What Are the Risks of Automated Trading?",
    description: "The main risks of automated and AI trading — volatility, strategy failure, execution and technical risk — and practical ways to manage them.",
    answer: "The main risks of automated trading are market volatility, strategies that stop working, execution problems, technical failures and over-reliance on displayed results.",
    sections: [
      { h: "Managing risk", p: [
        "Only use funds you can afford to lose, diversify across products, start small, review terms and fees, and monitor your account regularly.",
        "Be cautious with anyone who promises guaranteed returns. Legitimate providers explain that losses are possible.",
      ] },
    ],
    faqs: [{ q: "Can risk be removed completely?", a: "No. Risk can be managed but never eliminated." }],
    related: [{ label: "What Is AI Trading?", to: "/learn/what-is-ai-trading" }, { label: "Terms of Service", to: "/terms" }],
    published: "2026-10-24",
  },
];

export const SITE_FAQS: Faq[] = [
  { q: "What is VietAi?", a: "VietAi is a digital financial technology platform offering tools related to AI trading bots, copy trading, premium signals, cryptocurrency wallets, mining and gold mining products, and investment plans." },
  { q: "How does VietAi work?", a: "You create an account with your name, email and phone number, complete identity verification, review the terms of each service and activate the products you choose from your dashboard." },
  { q: "Does VietAi offer AI trading bots?", a: "Yes. Members can activate AI trading bots that show a risk level, minimum investment and displayed performance. Bots can lose money and results are not guaranteed." },
  { q: "Does VietAi support cryptocurrency wallets?", a: "Yes. Signed-in members can use the Crypto Vault to receive, send, transfer and swap supported coins. VietAi never asks for private keys or seed phrases." },
  { q: "Does VietAi offer gold investment services?", a: "VietAi offers Gold Mining plans with displayed daily estimates. They are platform products and do not include physical gold delivery." },
  { q: "Is identity verification required?", a: "Yes. Members complete KYC with a document, selfie and address so accounts can be verified." },
  { q: "What are the risks of automated trading?", a: "Market volatility, strategy limitations, execution issues and technical problems can all cause losses. Never invest more than you can afford to lose." },
  { q: "How do I contact support?", a: "Use live chat on public pages or the Support Center inside your dashboard." },
];

export const SITE = "https://www.vietai.dev";
