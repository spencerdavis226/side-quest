import type { DicePalette, SessionState } from "../game/types";

export interface ModeThemeSpec<Id extends string> {
  id: Id;
  label: string;
  /** Swatch colors [primary surface, metallic trim] for Setup pills & cards. */
  swatch: readonly [string, string];
  /** Public asset paths (`art/...`), decoded when active. */
  tableArt: string;
  cardBack: string;
  /** Matched 3D dice palette (undefined keeps default mode dice). */
  dice?: DicePalette;
  /** Atmosphere `data-scene` name for Canvas2D particles & rim glow. */
  scene?: string;
}

/** Exclusive visual themes for The Quest (Realms / Pub Crawl). */
export type QuestThemeId = "dragonhold" | "arcane-sanctum" | "gilded-crusade";
export type QuestThemeChoice = "auto" | QuestThemeId;

export const QUEST_THEMES: readonly ModeThemeSpec<QuestThemeId>[] = [
  {
    id: "dragonhold",
    label: "Dragonhold",
    swatch: ["#4a2c16", "#e6b85a"],
    tableArt: "art/table-quest.webp",
    cardBack: "art/card-back-quest.webp",
  },
  {
    id: "arcane-sanctum",
    label: "Arcane Sanctum",
    swatch: ["#2e1856", "#d4a84e"],
    tableArt: "art/table-arcane-sanctum.webp",
    cardBack: "art/card-back-arcane-sanctum.webp",
    dice: { primary: "#321a60", secondary: "#e4bc62" },
    scene: "arcane-sanctum",
  },
  {
    id: "gilded-crusade",
    label: "Gilded Crusade",
    swatch: ["#6e1520", "#f2c864"],
    tableArt: "art/table-gilded-crusade.webp",
    cardBack: "art/card-back-gilded-crusade.webp",
    dice: { primary: "#741622", secondary: "#f4ca66" },
    scene: "gilded-crusade",
  },
] as const;

export const QUEST_THEME_IDS: readonly QuestThemeId[] = QUEST_THEMES.map(
  (t) => t.id,
);

export function isQuestThemeChoice(value: unknown): value is QuestThemeChoice {
  return (
    value === "auto" ||
    (typeof value === "string" &&
      QUEST_THEME_IDS.includes(value as QuestThemeId))
  );
}

export function getQuestTheme(id: QuestThemeId): ModeThemeSpec<QuestThemeId> {
  return QUEST_THEMES.find((t) => t.id === id) ?? QUEST_THEMES[0];
}

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function resolveQuestTheme(
  choice: QuestThemeChoice | undefined,
  session: SessionState | null | undefined,
): ModeThemeSpec<QuestThemeId> {
  if (choice && choice !== "auto") return getQuestTheme(choice);
  if (!session || session.config.quest !== "dungeon") return QUEST_THEMES[0];
  const sample = session.quest?.finale.slice(0, 4).join("|") || session.order.slice(0, 4).join("|");
  const index = hashSeed(`quest:${sample}`) % QUEST_THEMES.length;
  return QUEST_THEMES[index];
}

/** Exclusive visual themes for Pokémon League. */
export type LeagueThemeId =
  | "ancient-temple"
  | "championship-gold"
  | "shadow-syndicate";
export type LeagueThemeChoice = "auto" | LeagueThemeId;

export const LEAGUE_THEMES: readonly ModeThemeSpec<LeagueThemeId>[] = [
  {
    id: "ancient-temple",
    label: "Ancient Temple",
    swatch: ["#18383c", "#d6ac65"],
    tableArt: "art/table-league.webp",
    cardBack: "art/card-back-league.webp",
  },
  {
    id: "championship-gold",
    label: "Championship Gold",
    swatch: ["#143678", "#f4ca54"],
    tableArt: "art/table-championship-gold.webp",
    cardBack: "art/card-back-championship-gold.webp",
    dice: { primary: "#163b82", secondary: "#f6ce5c" },
    scene: "championship-gold",
  },
  {
    id: "shadow-syndicate",
    label: "Shadow Syndicate",
    swatch: ["#22222c", "#e62c50"],
    tableArt: "art/table-shadow-syndicate.webp",
    cardBack: "art/card-back-shadow-syndicate.webp",
    dice: { primary: "#24242e", secondary: "#eb3458" },
    scene: "shadow-syndicate",
  },
] as const;

export const LEAGUE_THEME_IDS: readonly LeagueThemeId[] = LEAGUE_THEMES.map(
  (t) => t.id,
);

export function isLeagueThemeChoice(value: unknown): value is LeagueThemeChoice {
  return (
    value === "auto" ||
    (typeof value === "string" &&
      LEAGUE_THEME_IDS.includes(value as LeagueThemeId))
  );
}

export function getLeagueTheme(id: LeagueThemeId): ModeThemeSpec<LeagueThemeId> {
  return LEAGUE_THEMES.find((t) => t.id === id) ?? LEAGUE_THEMES[0];
}

export function resolveLeagueTheme(
  choice: LeagueThemeChoice | undefined,
  session: SessionState | null | undefined,
): ModeThemeSpec<LeagueThemeId> {
  if (choice && choice !== "auto") return getLeagueTheme(choice);
  if (!session || session.config.quest !== "pokemon") return LEAGUE_THEMES[0];
  const sample = session.quest?.finale.slice(0, 4).join("|") || session.order.slice(0, 4).join("|");
  const index = hashSeed(`league:${sample}`) % LEAGUE_THEMES.length;
  return LEAGUE_THEMES[index];
}
