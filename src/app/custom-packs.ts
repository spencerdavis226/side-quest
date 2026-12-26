import type {
  Category,
  CardDefinition,
  DiceDefinition,
  PackDefinition,
  PackSummary,
} from "../game/types";

export const CUSTOM_PACKS_KEY = "side-quest.custom-packs.v1";

export const MAX_CUSTOM_PACKS = 20;
export const MAX_CARDS_PER_PACK = 80;
export const MAX_PACK_TITLE = 36;
export const MAX_CARD_TITLE = 44;
export const MAX_CARD_RULES = 220;
export const MAX_OUTCOME_TEXT = 90;
export const MAX_SECRET_TEXT = 120;

export type CustomCardKind = "plain" | "coin" | "d6" | "d20" | "secret";

export interface CustomCardInput {
  id: string;
  title: string;
  rules: string;
  kind: CustomCardKind;
  /** Optional outcome overrides for coin / d6 / d20 cards. */
  highText?: string;
  lowText?: string;
  /** Required for `kind === "secret"`: the hold-to-read secret prompt. */
  secret?: string;
  category?: Category;
}

export interface CustomPack {
  version: 1;
  /** Always starts with `house-` so `deckOf(cardId)` isolates each custom pack
   * cleanly during `evenShuffle` and never collides with official pack IDs. */
  id: string;
  title: string;
  cards: CustomCardInput[];
}

export const isCustomPackId = (id: string) => id.startsWith("house-");

const cleanText = (s: unknown, max: number) =>
  typeof s === "string" ? s.replace(/\s+/g, " ").trim().slice(0, max) : "";

export function slugify(text: string, fallback: string): string {
  const s = text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24);
  return s || fallback;
}

export function makeCustomPackId(
  title: string,
  existing: readonly CustomPack[],
): string {
  const base = `house-${slugify(title, "deck")}`;
  const used = new Set(existing.map((p) => p.id));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

export function makeCustomCardId(
  title: string,
  existing: readonly CustomCardInput[],
): string {
  const base = slugify(title, "card");
  const used = new Set(existing.map((c) => c.id));
  if (!used.has(base)) return base;
  let n = 2;
  while (used.has(`${base}-${n}`)) n++;
  return `${base}-${n}`;
}

function customDice(card: CustomCardInput): DiceDefinition | undefined {
  if (card.kind === "coin") {
    return {
      version: 1,
      count: 1,
      sides: 2,
      outcomes: [
        {
          min: 1,
          max: 1,
          instruction:
            cleanText(card.highText, MAX_OUTCOME_TEXT) || "Heads. Give 2.",
        },
        {
          min: 2,
          max: 2,
          instruction:
            cleanText(card.lowText, MAX_OUTCOME_TEXT) || "Tails. Drink 2.",
        },
      ],
    };
  }
  if (card.kind === "d6") {
    return {
      version: 1,
      count: 1,
      sides: 6,
      outcomes: [
        {
          min: 1,
          max: 3,
          instruction:
            cleanText(card.lowText, MAX_OUTCOME_TEXT) ||
            "Low ({total}). Drink {total}.",
        },
        {
          min: 4,
          max: 6,
          instruction:
            cleanText(card.highText, MAX_OUTCOME_TEXT) ||
            "High ({total}). Give {total}.",
        },
      ],
    };
  }
  if (card.kind === "d20") {
    return {
      version: 1,
      count: 1,
      sides: 20,
      outcomes: [
        { min: 1, max: 1, instruction: "Natural 1! Drink 4." },
        {
          min: 2,
          max: 10,
          instruction:
            cleanText(card.lowText, MAX_OUTCOME_TEXT) ||
            "Miss ({total}). Drink 2.",
        },
        {
          min: 11,
          max: 19,
          instruction:
            cleanText(card.highText, MAX_OUTCOME_TEXT) ||
            "Hit ({total}). Give 2.",
        },
        { min: 20, max: 20, instruction: "Natural 20! Give 4." },
      ],
    };
  }
  return undefined;
}

const VALID_KINDS: readonly CustomCardKind[] = [
  "plain",
  "coin",
  "d6",
  "d20",
  "secret",
];
const VALID_CATS: readonly Category[] = [
  "sip",
  "group",
  "category",
  "challenge",
  "rule",
];

/** Sanitize and validate an untrusted custom pack object (from localStorage or
 * a shared `#import=` link). Returns null if empty or invalid. */
export function normalizeCustomPack(raw: unknown): CustomPack | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const title = cleanText(obj.title, MAX_PACK_TITLE);
  if (!title) return null;
  if (!Array.isArray(obj.cards) || obj.cards.length === 0) return null;

  const rawId = typeof obj.id === "string" ? obj.id.trim().toLowerCase() : "";
  const id = /^house-[a-z0-9][a-z0-9-]*$/.test(rawId)
    ? rawId.slice(0, 32)
    : `house-${slugify(title, "deck")}`;

  const seen = new Set<string>();
  const cards: CustomCardInput[] = [];
  for (const item of obj.cards.slice(0, MAX_CARDS_PER_PACK)) {
    if (!item || typeof item !== "object") continue;
    const c = item as Record<string, unknown>;
    const cTitle = cleanText(c.title, MAX_CARD_TITLE);
    const rules = cleanText(c.rules, MAX_CARD_RULES);
    if (!cTitle || !rules) continue;
    const kind: CustomCardKind = VALID_KINDS.includes(c.kind as CustomCardKind)
      ? (c.kind as CustomCardKind)
      : "plain";
    const category: Category | undefined = VALID_CATS.includes(
      c.category as Category,
    )
      ? (c.category as Category)
      : undefined;
    const secret =
      kind === "secret"
        ? cleanText(c.secret, MAX_SECRET_TEXT) || rules.slice(0, MAX_SECRET_TEXT)
        : undefined;
    const highText =
      kind === "coin" || kind === "d6" || kind === "d20"
        ? cleanText(c.highText, MAX_OUTCOME_TEXT) || undefined
        : undefined;
    const lowText =
      kind === "coin" || kind === "d6" || kind === "d20"
        ? cleanText(c.lowText, MAX_OUTCOME_TEXT) || undefined
        : undefined;

    const rawCardId =
      typeof c.id === "string" ? c.id.trim().toLowerCase() : "";
    let cardId = /^[a-z0-9][a-z0-9-]*$/.test(rawCardId)
      ? rawCardId.slice(0, 28)
      : slugify(cTitle, `card-${cards.length + 1}`);
    if (seen.has(cardId)) {
      let n = 2;
      while (seen.has(`${cardId}-${n}`)) n++;
      cardId = `${cardId}-${n}`;
    }
    seen.add(cardId);
    cards.push({
      id: cardId,
      title: cTitle,
      rules,
      kind,
      ...(category ? { category } : {}),
      ...(secret ? { secret } : {}),
      ...(highText ? { highText } : {}),
      ...(lowText ? { lowText } : {}),
    });
  }
  if (!cards.length) return null;
  return { version: 1, id, title, cards };
}

/** Convert a CustomPack into a standard `PackDefinition` so Setup, Play,
 * `evenShuffle`, and Run Posters treat it identically to an official pack. */
export function toPackDefinition(pack: CustomPack): PackDefinition {
  return {
    version: 1,
    id: pack.id,
    title: pack.title,
    description: "House rules deck",
    logo: "art/packs/house.svg",
    cardIds: pack.cards.map((c) => `${pack.id}.${c.id}`),
  };
}

export function toPackSummary(pack: CustomPack): PackSummary {
  return {
    version: 1,
    id: pack.id,
    title: pack.title,
    description: "House rules deck",
    logo: "art/packs/house.svg",
    cardCount: pack.cards.length,
  };
}

/** Convert a CustomPack's cards into full runtime `CardDefinition`s that pass
 * `validateCatalog` and save cleanly into `session.cards`. */
export function toCardDefinitions(pack: CustomPack): CardDefinition[] {
  return pack.cards.map((c): CardDefinition => {
    const dice = customDice(c);
    const category: Category =
      c.category ?? (c.kind === "plain" ? "group" : "challenge");
    return {
      version: 1,
      id: `${pack.id}.${c.id}`,
      title: c.title,
      rules: c.rules,
      category,
      artwork: "art/tankard.webp",
      ribbon: pack.title.slice(0, 32),
      ...(dice ? { dice } : {}),
      ...(c.kind === "secret" && c.secret ? { secret: c.secret } : {}),
    };
  });
}

// Lightweight in-memory mirror so `cardPacks()` can resolve custom pack marks
// on card footers without threading custom packs through every CardFace prop.
let liveCustomPacks: PackDefinition[] = [];
export function getCustomPackDefinitions(): readonly PackDefinition[] {
  return liveCustomPacks;
}
function setCustomPackDefinitions(custom: readonly CustomPack[]) {
  liveCustomPacks = custom.map(toPackDefinition);
}

export function loadCustomPacks(
  storage?: Pick<Storage, "getItem">,
): CustomPack[] {
  try {
    const store = storage ?? localStorage;
    const raw = store.getItem(CUSTOM_PACKS_KEY);
    if (!raw) {
      setCustomPackDefinitions([]);
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      setCustomPackDefinitions([]);
      return [];
    }
    const seen = new Set<string>();
    const out: CustomPack[] = [];
    for (const item of parsed.slice(0, MAX_CUSTOM_PACKS)) {
      const p = normalizeCustomPack(item);
      if (p && !seen.has(p.id)) {
        seen.add(p.id);
        out.push(p);
      }
    }
    setCustomPackDefinitions(out);
    return out;
  } catch {
    setCustomPackDefinitions([]);
    return [];
  }
}

export function saveCustomPacks(
  custom: readonly CustomPack[],
  storage?: Pick<Storage, "setItem">,
): boolean {
  const trimmed = custom.slice(0, MAX_CUSTOM_PACKS);
  setCustomPackDefinitions(trimmed);
  try {
    const store = storage ?? localStorage;
    store.setItem(CUSTOM_PACKS_KEY, JSON.stringify(trimmed));
    return true;
  } catch {
    return false;
  }
}

export function customCardsFor(
  custom: readonly CustomPack[],
  packIds: readonly string[],
): CardDefinition[] {
  const wanted = new Set(packIds);
  return custom
    .filter((p) => wanted.has(p.id))
    .flatMap((p) => toCardDefinitions(p));
}
