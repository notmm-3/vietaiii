import React from "react";
import faceAlex from "../assets/images/trader_face_alex_1797442734908.jpg";
import faceMaya from "../assets/images/trader_face_maya_1797442733267.jpg";
import faceMarcus from "../assets/images/trader_face_marcus_1797442733402.jpg";
import faceSofia from "../assets/images/trader_face_sofia_1797442734734.jpg";
import faceLiam from "../assets/images/trader_face_liam_1797442737401.jpg";
import facePriya from "../assets/images/trader_face_priya_1797442736817.jpg";

export { UNIQUE_AVATAR_IDS, pickUniqueAvatarId } from "./mirror-avatar-ids";

const FACE_AVATAR_SRCS: Record<string, string> = {
  "face-alex": faceAlex,
  "face-maya": faceMaya,
  "face-marcus": faceMarcus,
  "face-sofia": faceSofia,
  "face-liam": faceLiam,
  "face-priya": facePriya,
};

type AvatarPattern = "pink-pill" | "visor" | "anime" | "orb" | "crest" | "geo" | "pixel" | "wave";

const AVATAR_PALETTES: Record<string, { bg: string; accent: string; fg: string; pattern: AvatarPattern }> = {
  "default-pink": { bg: "#ff2ea6", accent: "#ffffff", fg: "#18181b", pattern: "pink-pill" },
  "anime-emerald": { bg: "#0f2e24", accent: "#34d399", fg: "#ecfdf5", pattern: "anime" },
  "cyber-gold": { bg: "#1f1608", accent: "#fbbf24", fg: "#fef3c7", pattern: "visor" },
  "neon-visor": { bg: "#17112b", accent: "#a855f7", fg: "#f3e8ff", pattern: "visor" },
  "space-duck": { bg: "#14243b", accent: "#facc15", fg: "#e0f2fe", pattern: "crest" },
  "ocean-wave": { bg: "#082032", accent: "#38bdf8", fg: "#e0f2fe", pattern: "wave" },
  "sunset-monk": { bg: "#291418", accent: "#fb7185", fg: "#ffe4e6", pattern: "orb" },
  "pixel-frog": { bg: "#0f2916", accent: "#4ade80", fg: "#dcfce7", pattern: "pixel" },
  "crimson-oni": { bg: "#2b0c12", accent: "#f43f5e", fg: "#ffe4e6", pattern: "crest" },
  "obsidian-wolf": { bg: "#111827", accent: "#94a3b8", fg: "#f8fafc", pattern: "geo" },
  "aurora-cat": { bg: "#13222b", accent: "#2dd4bf", fg: "#ccfbf1", pattern: "anime" },
  "vapor-bust": { bg: "#231233", accent: "#e879f9", fg: "#fae8ff", pattern: "orb" },
  "cobalt-mech": { bg: "#0f1c38", accent: "#60a5fa", fg: "#dbeafe", pattern: "pixel" },
  "amber-owl": { bg: "#291a09", accent: "#f59e0b", fg: "#fef3c7", pattern: "geo" },
  "mint-ghost": { bg: "#0c2621", accent: "#5eead4", fg: "#f0fdfa", pattern: "orb" },
  "indigo-wizard": { bg: "#191538", accent: "#818cf8", fg: "#e0e7ff", pattern: "crest" },
  "ruby-knight": { bg: "#2a0e19", accent: "#fb7185", fg: "#fff1f2", pattern: "visor" },
  "lime-alien": { bg: "#16260a", accent: "#a3e635", fg: "#ecfccb", pattern: "pixel" },
  "teal-fox": { bg: "#0d2429", accent: "#22d3ee", fg: "#cffafe", pattern: "anime" },
  "bronze-bear": { bg: "#241911", accent: "#d97706", fg: "#fef3c7", pattern: "crest" },
  "violet-ninja": { bg: "#1e1233", accent: "#c084fc", fg: "#f3e8ff", pattern: "visor" },
  "prism-hawk": { bg: "#0f1f2e", accent: "#38bdf8", fg: "#f0f9ff", pattern: "geo" },
  "solar-lion": { bg: "#2b1608", accent: "#fb923c", fg: "#ffedd5", pattern: "orb" },
  "ink-samurai": { bg: "#141418", accent: "#e2e8f0", fg: "#ffffff", pattern: "wave" },
  "peach-shiba": { bg: "#2b1710", accent: "#fdba74", fg: "#fff7ed", pattern: "anime" },
  "cyber-ape": { bg: "#191d2b", accent: "#34d399", fg: "#ecfdf5", pattern: "pixel" },
  "halo-trader": { bg: "#1a1f2e", accent: "#fde047", fg: "#fefce8", pattern: "orb" },
  "matrix-node": { bg: "#061b12", accent: "#10b981", fg: "#d1fae5", pattern: "geo" },
  "emerald-dragon": { bg: "#0b2419", accent: "#2dd4bf", fg: "#ccfbf1", pattern: "wave" },
  "plum-astronaut": { bg: "#24122b", accent: "#f472b6", fg: "#fdf2f8", pattern: "visor" },
  "cyan-sentinel": { bg: "#08242e", accent: "#06b6d4", fg: "#ecfeff", pattern: "visor" },
  "gold-sphinx": { bg: "#291e07", accent: "#eab308", fg: "#fefce8", pattern: "crest" },
  "scarlet-viper": { bg: "#2e0b12", accent: "#ef4444", fg: "#fef2f2", pattern: "anime" },
  "frost-yeti": { bg: "#0c2233", accent: "#7dd3fc", fg: "#f0f9ff", pattern: "orb" },
  "copper-golem": { bg: "#29150b", accent: "#ea580c", fg: "#fff7ed", pattern: "pixel" },
  "jade-lotus": { bg: "#0b291d", accent: "#10b981", fg: "#ecfdf5", pattern: "wave" },
  "magenta-spark": { bg: "#2b0d26", accent: "#d946ef", fg: "#fdf4ff", pattern: "geo" },
  "slate-falcon": { bg: "#151c28", accent: "#cbd5e1", fg: "#f8fafc", pattern: "crest" },
  "coral-koi": { bg: "#2c1118", accent: "#fb7185", fg: "#fff1f2", pattern: "wave" },
  "azure-comet": { bg: "#0d1b38", accent: "#3b82f6", fg: "#eff6ff", pattern: "orb" },
  "olive-ranger": { bg: "#1b2410", accent: "#84cc16", fg: "#f7fee7", pattern: "visor" },
  "amber-griffin": { bg: "#2b1c08", accent: "#f59e0b", fg: "#fffbeb", pattern: "anime" },
  "pearl-orca": { bg: "#121821", accent: "#93c5fd", fg: "#f8fafc", pattern: "wave" },
  "onyx-panther": { bg: "#0d0f14", accent: "#64748b", fg: "#e2e8f0", pattern: "geo" },
  "crimson-kite": { bg: "#260f16", accent: "#f43f5e", fg: "#ffe4e6", pattern: "crest" },
  "mint-lynx": { bg: "#0b2824", accent: "#2dd4bf", fg: "#f0fdfa", pattern: "anime" },
  "cobalt-raven": { bg: "#0e1736", accent: "#6366f1", fg: "#eef2ff", pattern: "pixel" },
  "bronze-bison": { bg: "#24160d", accent: "#d97706", fg: "#fef3c7", pattern: "geo" },
  "violet-titan": { bg: "#1b1033", accent: "#8b5cf6", fg: "#f5f3ff", pattern: "orb" },
  "emerald-ibis": { bg: "#0a2419", accent: "#34d399", fg: "#ecfdf5", pattern: "crest" },
};

const preventImageDownloadProps = {
  onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  onDragStart: (e: React.DragEvent) => e.preventDefault(),
};

export function UserProfileAvatar({
  avatarId,
  name,
  size = 32,
  className = "",
}: {
  avatarId?: string;
  name?: string;
  size?: number;
  className?: string;
}) {
  const faceSrc = avatarId ? FACE_AVATAR_SRCS[avatarId] : undefined;
  if (faceSrc) {
    return (
      <span
        role="img"
        aria-label={name || "Trader avatar"}
        {...preventImageDownloadProps}
        style={{
          width: size,
          height: size,
          WebkitTouchCallout: "none",
          WebkitUserSelect: "none",
        }}
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full select-none ${className}`}
      >
        <img
          src={faceSrc}
          alt={name || "Trader avatar"}
          referrerPolicy="no-referrer"
          draggable={false}
          {...preventImageDownloadProps}
          className="h-full w-full object-cover pointer-events-none select-none"
        />
        <span
          aria-hidden="true"
          {...preventImageDownloadProps}
          className="absolute inset-0 z-10 bg-transparent select-none"
        />
      </span>
    );
  }

  const key = avatarId && AVATAR_PALETTES[avatarId] ? avatarId : "default-pink";
  const pal = AVATAR_PALETTES[key]!;
  const initials = (name || "VT").slice(0, 2).toUpperCase();

  return (
    <span
      {...preventImageDownloadProps}
      style={{
        width: size,
        height: size,
        WebkitTouchCallout: "none",
        WebkitUserSelect: "none",
      }}
      className={`relative inline-flex shrink-0 overflow-hidden rounded-full select-none ${className}`}
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 40 40"
        className="h-full w-full pointer-events-none select-none"
        aria-label={name || "Trader avatar"}
      >
        <circle cx="20" cy="20" r="20" fill={pal.bg} />
        {pal.pattern === "pink-pill" && (
          <g>
            <rect x="8.5" y="12.5" width="23" height="15" rx="7.5" fill={pal.accent} />
            <rect x="13.5" y="16.5" width="4" height="7" rx="2" fill={pal.fg} />
            <rect x="22.5" y="16.5" width="4" height="7" rx="2" fill={pal.fg} />
          </g>
        )}
        {pal.pattern === "anime" && (
          <g>
            <circle cx="20" cy="17" r="7.5" fill={pal.fg} fillOpacity="0.92" />
            <path d="M11 16c2-7 16-7 18 0-3-3-15-3-18 0z" fill={pal.accent} />
            <path d="M9 36c1.5-6.5 6-10 11-10s9.5 3.5 11 10" fill={pal.accent} fillOpacity="0.85" />
            <circle cx="17" cy="17.5" r="1.3" fill={pal.bg} />
            <circle cx="23" cy="17.5" r="1.3" fill={pal.bg} />
          </g>
        )}
        {pal.pattern === "visor" && (
          <g>
            <circle cx="20" cy="20" r="14" fill="none" stroke={pal.accent} strokeOpacity="0.35" strokeWidth="1.5" />
            <circle cx="20" cy="18" r="8" fill={pal.fg} fillOpacity="0.16" />
            <rect x="11" y="14.5" width="18" height="6.5" rx="3.2" fill={pal.accent} />
            <path d="M10 35c2-5.5 6-8 10-8s8 2.5 10 8" fill={pal.accent} fillOpacity="0.45" />
          </g>
        )}
        {pal.pattern === "pixel" && (
          <g>
            <rect x="10" y="11" width="20" height="18" rx="4" fill={pal.accent} fillOpacity="0.88" />
            <rect x="13" y="16" width="5" height="4" fill={pal.bg} />
            <rect x="22" y="16" width="5" height="4" fill={pal.bg} />
            <rect x="15" y="23" width="10" height="2.5" fill={pal.bg} />
          </g>
        )}
        {pal.pattern === "orb" && (
          <g>
            <circle cx="20" cy="20" r="12" fill={pal.accent} fillOpacity="0.22" />
            <circle cx="20" cy="16" r="6" fill={pal.accent} />
            <path d="M10 34c2-5.5 5.5-8 10-8s8 2.5 10 8" fill={pal.fg} fillOpacity="0.85" />
          </g>
        )}
        {pal.pattern === "crest" && (
          <g>
            <polygon points="20,7 31,15 27,31 13,31 9,15" fill={pal.accent} fillOpacity="0.25" stroke={pal.accent} strokeWidth="1.5" />
            <text
              x="20"
              y="24"
              textAnchor="middle"
              fill={pal.fg}
              fontSize="11"
              fontWeight="800"
              fontFamily="monospace"
            >
              {initials}
            </text>
          </g>
        )}
        {pal.pattern === "geo" && (
          <g>
            <polygon points="20,6 33,20 20,34 7,20" fill={pal.accent} fillOpacity="0.24" stroke={pal.accent} strokeWidth="1.5" />
            <circle cx="20" cy="20" r="5" fill={pal.accent} />
          </g>
        )}
        {pal.pattern === "wave" && (
          <g>
            <path d="M4 24 Q12 14 20 22 T36 18 L36 38 L4 38 Z" fill={pal.accent} fillOpacity="0.4" />
            <path d="M4 28 Q14 20 22 26 T36 24 L36 38 L4 38 Z" fill={pal.accent} fillOpacity="0.85" />
            <circle cx="27" cy="13" r="3.5" fill={pal.fg} />
          </g>
        )}
      </svg>
    </span>
  );
}

const TOKEN_COLORS: Record<string, { bg: string; fg: string; glyph: "star" | "btc" | "eth" | "sol" | "loop" | "ring" | "bolt" | "diamond" }> = {
  MONTRA: { bg: "#0a0a0c", fg: "#ffffff", glyph: "star" },
  BTC: { bg: "#f7931a", fg: "#ffffff", glyph: "btc" },
  "BTC-PERP": { bg: "#f7931a", fg: "#ffffff", glyph: "btc" },
  ETH: { bg: "#627eea", fg: "#ffffff", glyph: "eth" },
  SOL: { bg: "#121826", fg: "#14f195", glyph: "sol" },
  "SOL-PERP": { bg: "#121826", fg: "#14f195", glyph: "sol" },
  LOOKSMAX: { bg: "#0f172a", fg: "#ffffff", glyph: "loop" },
  "LOOKSMAX-PERP": { bg: "#0f172a", fg: "#38bdf8", glyph: "loop" },
  WEIGHTS: { bg: "#111827", fg: "#e2e8f0", glyph: "ring" },
  SKYNET: { bg: "#0b192c", fg: "#38bdf8", glyph: "bolt" },
  "SKYNET-PERP": { bg: "#0b192c", fg: "#38bdf8", glyph: "bolt" },
  HYPE: { bg: "#0c221d", fg: "#5eead4", glyph: "diamond" },
  "HYPE-PERP": { bg: "#0c221d", fg: "#5eead4", glyph: "diamond" },
};

export function TokenSymbolIcon({
  symbol,
  size = 32,
  className = "",
}: {
  symbol: string;
  size?: number;
  className?: string;
}) {
  const upper = (symbol || "MKT").toUpperCase();
  const preset = TOKEN_COLORS[upper];
  let hash = 0;
  for (let i = 0; i < upper.length; i++) hash = (hash * 31 + upper.charCodeAt(i)) >>> 0;
  const hues = ["#10b981", "#f59e0b", "#6366f1", "#ec4899", "#06b6d4", "#8b5cf6", "#ef4444", "#84cc16"];
  const bg = preset?.bg ?? "#111827";
  const fg = preset?.fg ?? hues[hash % hues.length]!;
  const glyph = preset?.glyph ?? (["star", "ring", "bolt", "diamond", "loop"][hash % 5] as "star");
  const short = upper.replace("-PERP", "").slice(0, 3);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      className={`shrink-0 rounded-full select-none ring-1 ring-white/15 ${className}`}
      aria-label={`${upper} icon`}
    >
      <circle cx="18" cy="18" r="18" fill={bg} />
      {glyph === "star" && (
        <g stroke={fg} strokeWidth="2.6" strokeLinecap="round">
          <line x1="18" y1="7" x2="18" y2="29" />
          <line x1="8.5" y1="12.5" x2="27.5" y2="23.5" />
          <line x1="27.5" y1="12.5" x2="8.5" y2="23.5" />
        </g>
      )}
      {glyph === "btc" && (
        <text x="18" y="23.5" textAnchor="middle" fill={fg} fontSize="17" fontWeight="800" fontFamily="sans-serif">
          ₿
        </text>
      )}
      {glyph === "eth" && (
        <g fill={fg}>
          <polygon points="18,6 26,18 18,22.5 10,18" fillOpacity="0.95" />
          <polygon points="18,24.5 26,19.5 18,30 10,19.5" fillOpacity="0.72" />
        </g>
      )}
      {glyph === "sol" && (
        <g fill={fg}>
          <rect x="9" y="10" width="18" height="3.5" rx="1.2" />
          <rect x="9" y="16.2" width="18" height="3.5" rx="1.2" fillOpacity="0.8" />
          <rect x="9" y="22.4" width="18" height="3.5" rx="1.2" fillOpacity="0.65" />
        </g>
      )}
      {glyph === "loop" && (
        <g fill="none" stroke={fg} strokeWidth="2.3">
          <circle cx="13.5" cy="18" r="4.8" />
          <circle cx="22.5" cy="18" r="4.8" />
        </g>
      )}
      {glyph === "ring" && (
        <g fill="none" stroke={fg} strokeWidth="2.2">
          <circle cx="18" cy="18" r="10" strokeOpacity="0.9" />
          <circle cx="18" cy="18" r="5" strokeOpacity="0.6" />
          <circle cx="18" cy="18" r="2" fill={fg} />
        </g>
      )}
      {glyph === "bolt" && (
        <polygon points="20,6 11,19 17.5,19 15.5,30 25,16.5 18.5,16.5" fill={fg} />
      )}
      {glyph === "diamond" && (
        <g>
          <polygon points="18,7 28,18 18,29 8,18" fill={fg} fillOpacity="0.22" stroke={fg} strokeWidth="2" />
          <text x="18" y="21" textAnchor="middle" fill={fg} fontSize="8" fontWeight="800" fontFamily="monospace">
            {short}
          </text>
        </g>
      )}
    </svg>
  );
}
