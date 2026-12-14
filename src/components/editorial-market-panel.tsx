import type { GlobalCryptoStats, MarketQuote } from "@/lib/financial-feed.types";

function formatPrice(q: MarketQuote): string {
  if (q.assetClass === "index") {
    return q.price.toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(q.price);
}

function formatUsdCompact(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return "$—";
  if (val >= 1e12) return `$${(val / 1e12).toFixed(2)}T`;
  if (val >= 1e9) return `$${(val / 1e9).toFixed(1)}B`;
  return `$${val.toLocaleString("en-US")}`;
}

export function EditorialSparkline({
  values,
  positive,
}: {
  values: number[];
  positive: boolean;
}) {
  const pts = values.filter((v) => Number.isFinite(v));
  if (pts.length < 2) {
    return <div className="h-9 w-full rounded bg-slate-100" />;
  }

  const min = Math.min(...pts);
  const max = Math.max(...pts);
  const span = max - min || 1;
  const w = 140;
  const h = 36;
  const coords = pts.map((v, idx) => {
    const x = (idx / (pts.length - 1)) * w;
    const y = h - 4 - ((v - min) / span) * (h - 8);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const linePath = `M ${coords.join(" L ")}`;
  const areaPath = `${linePath} L ${w},${h} L 0,${h} Z`;
  const stroke = positive ? "#047857" : "#b91c1c";
  const fill = positive ? "rgba(4, 120, 87, 0.12)" : "rgba(185, 28, 28, 0.12)";

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="h-9 w-full overflow-visible"
      aria-hidden="true"
    >
      <path d={areaPath} fill={fill} />
      <path
        d={linePath}
        fill="none"
        stroke={stroke}
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DailyMarketOverviewPanel({
  quotes,
  cryptoGlobal,
  fetchedAt,
}: {
  quotes: MarketQuote[];
  cryptoGlobal: GlobalCryptoStats | null;
  fetchedAt?: string;
}) {
  return (
    <section className="rounded-md border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-3.5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#1d4ed8]">
            Daily Market Overview
          </p>
          <h2 className="font-editorial mt-0.5 text-xl font-bold text-[#0f172a]">
            Global Indices, Equities &amp; Digital Assets
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 font-tabular">
          {cryptoGlobal && (
            <>
              <span>
                Total Crypto Cap:{" "}
                <strong className="text-slate-900">
                  {formatUsdCompact(cryptoGlobal.totalMarketCapUsd)}
                </strong>
              </span>
              <span>
                BTC Dominance:{" "}
                <strong className="text-slate-900">
                  {cryptoGlobal.btcDominancePct.toFixed(1)}%
                </strong>
              </span>
            </>
          )}
          {fetchedAt && (
            <span className="text-slate-500">
              Updated{" "}
              {new Date(fetchedAt).toLocaleTimeString("en-US", {
                hour: "numeric",
                minute: "2-digit",
              })}
            </span>
          )}
        </div>
      </div>

      {quotes.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">
          Market feed updating — check back shortly for live benchmark quotes.
        </p>
      ) : (
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {quotes.slice(0, 8).map((q) => {
            const up = q.change24h >= 0;
            return (
              <div
                key={q.symbol}
                className="flex flex-col justify-between rounded border border-slate-200/90 bg-[#fafaf8] p-3.5 transition-colors hover:border-slate-300"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-xs font-bold text-[#0f172a]">
                      {q.symbol.replace("^", "").replace("=F", "")}
                    </div>
                    <div className="truncate text-[11px] text-slate-500">
                      {q.name}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 font-tabular text-xs font-bold ${
                      up ? "text-[#047857]" : "text-[#b91c1c]"
                    }`}
                  >
                    {up ? "+" : ""}
                    {q.change24h.toFixed(2)}%
                  </span>
                </div>

                <div className="mt-2 font-tabular text-base font-bold text-[#0f172a]">
                  {formatPrice(q)}
                </div>

                <div className="mt-2">
                  <EditorialSparkline values={q.sparkline} positive={up} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
