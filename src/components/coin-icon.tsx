import { useState } from "react";

const CDN = "https://cdn.jsdelivr.net/npm/cryptocurrency-icons@0.18.1/svg/color";

/** Real coin logos with a graceful lettered fallback when the icon set has no match. */
export function CoinIcon({ coin, size = 36, className = "" }: { coin: string; size?: number; className?: string }) {
  const [failed, setFailed] = useState(false);
  const symbol = coin.toLowerCase();

  if (failed) {
    return (
      <div
        className={`flex items-center justify-center rounded-full bg-primary/10 font-bold text-primary ${className}`}
        style={{ width: size, height: size, fontSize: size * 0.32 }}
      >
        {coin.slice(0, 3)}
      </div>
    );
  }

  return (
    <img
      src={`${CDN}/${symbol}.svg`}
      alt={`${coin} logo`}
      width={size}
      height={size}
      loading="lazy"
      onError={() => setFailed(true)}
      className={`rounded-full ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
