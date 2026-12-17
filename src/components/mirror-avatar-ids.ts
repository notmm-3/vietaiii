const BASE_AVATAR_IDS = [
  "default-pink",
  "face-alex",
  "anime-emerald",
  "face-maya",
  "cyber-gold",
  "face-marcus",
  "neon-visor",
  "face-sofia",
  "space-duck",
  "face-liam",
  "ocean-wave",
  "face-priya",
  "sunset-monk",
  "pixel-frog",
  "crimson-oni",
  "obsidian-wolf",
  "aurora-cat",
  "vapor-bust",
  "cobalt-mech",
  "amber-owl",
  "mint-ghost",
  "indigo-wizard",
  "ruby-knight",
  "lime-alien",
  "teal-fox",
  "bronze-bear",
  "violet-ninja",
  "prism-hawk",
  "solar-lion",
  "ink-samurai",
  "peach-shiba",
  "cyber-ape",
  "halo-trader",
  "matrix-node",
  "emerald-dragon",
  "plum-astronaut",
  "cyan-sentinel",
  "gold-sphinx",
  "scarlet-viper",
  "frost-yeti",
  "copper-golem",
  "jade-lotus",
  "magenta-spark",
  "slate-falcon",
  "coral-koi",
  "azure-comet",
  "olive-ranger",
  "amber-griffin",
  "pearl-orca",
  "onyx-panther",
  "crimson-kite",
  "mint-lynx",
  "cobalt-raven",
  "bronze-bison",
  "violet-titan",
  "emerald-ibis",
] as const;

const GENERATED_AVATAR_IDS = Array.from(
  { length: 340 },
  (_, idx) => `gen-${String(idx + 1).padStart(3, "0")}`,
);

export const UNIQUE_AVATAR_IDS: readonly string[] = [
  ...BASE_AVATAR_IDS,
  ...GENERATED_AVATAR_IDS,
];

export function pickUniqueAvatarId(usedIds: Iterable<string>, seedIndex = 0): string {
  const used = new Set(usedIds);
  for (const id of UNIQUE_AVATAR_IDS) {
    if (id !== "default-pink" && !used.has(id)) return id;
  }
  const fallbackIdx = (seedIndex % (UNIQUE_AVATAR_IDS.length - 1)) + 1;
  return `gen-x-${fallbackIdx}-${used.size}`;
}
