import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { Boon, CardDefinition, QuestState } from "../../game/types";
import {
  finaleCard,
  finaleStage,
  isLasting,
  runNames,
  stageKind,
} from "../../game/engine";
import { asset } from "../../presentation/theme";
import {
  crawlIconPath,
  crawlTheme,
  type CrawlIconName,
  type CrawlTheme,
} from "../crawlTheme";

/** One of the crawl's single-colour marks, painted as a mask so it takes the
 * finish of wherever it sits. */
export function CrawlIcon({
  name,
  theme,
  className = "",
}: {
  name: CrawlIconName;
  theme: CrawlTheme;
  className?: string;
}) {
  const src = `url("${asset(crawlIconPath(theme, name))}")`;
  return (
    <span
      className={`crawl-icon icon-${name} ${className}`}
      aria-hidden="true"
      style={{ maskImage: src, WebkitMaskImage: src } as CSSProperties}
    />
  );
}

/** Where the run is: the floor's name (or tonight's omen), whether the
 * card in play is the floor's boss, and the room within the floor. */
export function crawlPlace(quest: QuestState) {
  const at = finaleStage(quest);
  const kind = stageKind(quest.stages[at.stage]);
  let rooms = at.stage;
  while (rooms > 0 && stageKind(quest.stages[rooms]) === "boss") rooms--;
  return {
    name: quest.stages[rooms].label,
    kind,
    omen: kind === "omen" || kind === "adventurer",
    boss: kind === "boss",
    room: at.index + 1,
    rooms: at.size,
  };
}

export function crawlMeterLabel(quest: QuestState) {
  const party = quest.party!;
  const place = crawlPlace(quest);
  const theme = crawlTheme(quest.packId);
  const jinx = party.jinx ? finaleCard(quest, party.jinx)?.jinx : undefined;
  return [
    `${theme.words.Hearts}: ${party.hearts} of ${party.max}`,
    place.name,
    party.loot.length &&
      `${theme.words.Satchel}: ${party.loot.map((l) => theme.loot[l].name).join(", ")}`,
    jinx && theme.words.jinx && `${theme.words.jinx.name}: ${jinx.name}`,
  ]
    .filter(Boolean)
    .join(". ");
}

/** "hurt" or "heal" for a moment after the hearts change, and by how
 * many. */
export function useHeartPulse(hearts: number) {
  const last = useRef(hearts);
  const [change, setChange] = useState<{
    pulse: "" | "hurt" | "heal";
    delta: number;
  }>({ pulse: "", delta: 0 });
  useEffect(() => {
    if (hearts === last.current) return;
    const delta = hearts - last.current;
    setChange({ pulse: delta < 0 ? "hurt" : "heal", delta });
    last.current = hearts;
    // Long enough for the number to float off the heart.
    const id = setTimeout(() => setChange({ pulse: "", delta: 0 }), 1300);
    return () => clearTimeout(id);
  }, [hearts]);
  return change;
}

/** What the strip opens: the satchel, the League's badge case, or one thing
 * on the party, on its own. */
export type StripDialog =
  | "satchel"
  | "badges"
  | "jinx"
  | "matchup"
  // The Quest 2.0 Phase 4: the dragon lore found.
  | "lore"
  // The run's rival and what they hold (2026-11-15).
  | "rival";


/** The spoils sheet's words; the League deals no spoils, so Pub Crawl's. */
export const EQUIPMENT = {
  slots: { weapon: "Weapon", armor: "Armor", trinket: "Trinket" },
  spoils: "Spoils",
  replaces: "Replaces",
  keep: "Keep my gear",
  satchel: "Into the satchel",
} as const;

/** Tonight's omen, kept in the boons: an omen card's boon with no slot. */
export const isOmenBoon = (b: { card: CardDefinition; boon: Boon }) =>
  b.card.encounter === "omen" && !b.boon.slot;
/** What a worn piece does now: its power without the items it came with,
 * which were handed out when it was taken. */
export const wornRules = (boon: Boon) =>
  boon.rules.replace(/\s*Comes with [^.]*\./g, "").trim() || boon.rules;

/** A piece of gear's mark: its slot's, a trinket's for a legacy piece, or
 * the satchel's for one that only brings items. */
export const gearIcon = (boon: Boon): CrawlIconName =>
  boon.slot === "weapon"
    ? "weapon"
    : boon.slot === "armor"
      ? "armor"
      : isLasting(boon)
        ? "trinket"
        : "satchel";


/** An ally's calling and ritual, in one line (The Quest 2.0 Phase 4). */
export const allyLine = (ally: NonNullable<CardDefinition["ally"]>) => {
  const calling = ally.calling.includes("any")
    ? "any fight"
    : ally.calling
        .map((k) => (k === "relic" ? "relic or gamble" : k))
        .join(" or ");
  return `+${ally.bonus} to a ${calling}.${ally.ritual ? ` ${ally.ritual}` : ""}`;
};
/** The run's dragon and the lore lines found so far, in order. */
export function loreFound(quest: QuestState) {
  const { id } = runNames(quest);
  const dragon = id ? finaleCard(quest, id) : undefined;
  if (!dragon?.lairFight) return null;
  const n = quest.party?.lore ?? 0;
  return { dragon: dragon.title, lines: dragon.lairFight.lore.slice(0, n) };
}
