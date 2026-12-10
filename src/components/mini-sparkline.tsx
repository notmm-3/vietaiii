import { useMemo } from "react";

export function Sparkline({ trend = "up", color, height = 60, width = 200, seed = 1 }: { trend?: "up" | "down"; color?: string; height?: number; width?: number; seed?: number }) {
  const points = useMemo(() => {
    const n = 40;
    const arr: number[] = [];
    let v = 50;
    let s = (trend === "up" ? 1337 : 7331) + seed * 97;
    const rand = () => { s = (s * 1664525 + 1013904223) % 4294967296; return s / 4294967296; };
    for (let i = 0; i < n; i++) {
      const bias = trend === "up" ? 0.55 : 0.45;
      v += (rand() - (1 - bias)) * 6;
      arr.push(v);
    }
    return arr;
  }, [trend, seed]);
  const max = Math.max(...points), min = Math.min(...points);
  const path = points.map((p, i) => {
    const x = (i / (points.length - 1)) * width;
    const y = height - ((p - min) / Math.max(1, max - min)) * height;
    return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(" ");
  const c = color ?? (trend === "up" ? "hsl(150 70% 55%)" : "hsl(0 80% 62%)");
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="w-full" preserveAspectRatio="none" height={height}>
      <defs>
        <linearGradient id={`sg-${trend}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={c} stopOpacity="0.4" />
          <stop offset="100%" stopColor={c} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${path} L${width},${height} L0,${height} Z`} fill={`url(#sg-${trend})`} />
      <path d={path} fill="none" stroke={c} strokeWidth="2" />
    </svg>
  );
}