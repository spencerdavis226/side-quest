import type { DicePalette, SessionState } from "../game/types";

/** Visual theme for Standard and Infinite sessions: pairs a painted tabletop,
 * a matching card back, an ambient atmosphere scene, and matched 3D dice. */
export type NightThemeId =
  | "tavern"
  | "speakeasy"
  | "vip"
  | "cabin"
  | "observatory"
  | "spring"
  | "summer"
  | "autumn"
  | "winter";

/** Stored user preference: `"auto"` picks a fresh theme per new game
 * deterministically from the shuffled deck order so reloads stay consistent. */
export type NightThemeChoice = "auto" | NightThemeId;

export interface NightThemeSpec {
  id: NightThemeId;
  label: string;
  /** Swatch colors [leather/felt, metallic trim] for Setup pills. */
  swatch: readonly [string, string];
  /** Public asset paths (`art/...`), decoded when active. */
  tableArt: string;
  cardBack: string;
  /** Matched 3D dice palette (undefined falls back to classic house teal/brass). */
  dice?: DicePalette;
  /** Atmosphere `data-scene` name (undefined uses default hearth glow). */
  scene?: string;
}

export const NIGHT_THEMES: readonly NightThemeSpec[] = [
  {
    id: "tavern",
    label: "Tavern",
    swatch: ["#1b4744", "#c99b52"],
    tableArt: "art/table.webp",
    cardBack: "art/card-back.webp",
  },
  {
    id: "speakeasy",
    label: "Speakeasy",
    swatch: ["#6e1622", "#d6a44e"],
    tableArt: "art/table-speakeasy.webp",
    cardBack: "art/card-back-speakeasy.webp",
    dice: { primary: "#681420", secondary: "#d8a852" },
    scene: "speakeasy",
  },
  {
    id: "vip",
    label: "VIP",
    swatch: ["#3d184d", "#e4c882"],
    tableArt: "art/table-vip.webp",
    cardBack: "art/card-back-vip.webp",
    dice: { primary: "#3c164c", secondary: "#e6ca86" },
    scene: "vip",
  },
  {
    id: "cabin",
    label: "Cabin",
    swatch: ["#17402c", "#cc7d47"],
    tableArt: "art/table-cabin.webp",
    cardBack: "art/card-back-cabin.webp",
    dice: { primary: "#18422d", secondary: "#d2824a" },
    scene: "cabin",
  },
  {
    id: "observatory",
    label: "Starlight",
    swatch: ["#13224a", "#b8c7dc"],
    tableArt: "art/table-observatory.webp",
    cardBack: "art/card-back-observatory.webp",
    dice: { primary: "#152552", secondary: "#c0cde0" },
    scene: "observatory",
  },
  {
    id: "spring",
    label: "Spring",
    swatch: ["#2d543c", "#f0b4c4"],
    tableArt: "art/table-spring.webp",
    cardBack: "art/card-back-spring.webp",
    dice: { primary: "#2e5c40", secondary: "#f0b8c8" },
    scene: "spring",
  },
  {
    id: "summer",
    label: "Summer",
    swatch: ["#156a7c", "#f2c652"],
    tableArt: "art/table-summer.webp",
    cardBack: "art/card-back-summer.webp",
    dice: { primary: "#146e82", secondary: "#f4ca58" },
    scene: "summer",
  },
  {
    id: "autumn",
    label: "Autumn",
    swatch: ["#6e2c14", "#e09c46"],
    tableArt: "art/table-autumn.webp",
    cardBack: "art/card-back-autumn.webp",
    dice: { primary: "#742e14", secondary: "#e4a04a" },
    scene: "autumn",
  },
  {
    id: "winter",
    label: "Winter",
    swatch: ["#1a3254", "#c8ddf2"],
    tableArt: "art/table-winter.webp",
    cardBack: "art/card-back-winter.webp",
    dice: { primary: "#1b365c", secondary: "#d0e4f8" },
    scene: "winter",
  },
] as const;

export const NIGHT_THEME_IDS: readonly NightThemeId[] = NIGHT_THEMES.map(
  (t) => t.id,
);

export function isNightThemeChoice(value: unknown): value is NightThemeChoice {
  return (
    value === "auto" ||
    (typeof value === "string" &&
      NIGHT_THEME_IDS.includes(value as NightThemeId))
  );
}

export function getNightTheme(id: NightThemeId): NightThemeSpec {
  return NIGHT_THEMES.find((t) => t.id === id) ?? NIGHT_THEMES[0];
}

/** Deterministic FNV-1a hash of a session's dealt order so `"auto"` rotates
 * themes across new games while keeping the exact same look on reload. */
export function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveNightTheme(
  choice: NightThemeChoice | undefined,
  session: SessionState | null | undefined,
): NightThemeSpec {
  if (choice && choice !== "auto") return getNightTheme(choice);
  if (!session || session.config.quest) return NIGHT_THEMES[0];
  const sample = session.order.slice(0, 4).join("|");
  const key = `${sample}#${session.config.packIds.join(",")}`;
  const index = hashSeed(key) % NIGHT_THEMES.length;
  return NIGHT_THEMES[index];
}
