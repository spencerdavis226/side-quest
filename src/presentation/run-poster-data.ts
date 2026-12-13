import type { QuestState } from "../game/types";
import { partyTeam, rivalProfile, type questRecord } from "../game/engine";
import { badgeArt } from "./league-art";

export type PosterKind = "quest" | "league" | "party";

export interface PosterBadge {
  name: string;
  art?: string;
}

export interface PosterStat {
  label: string;
  value: string;
}

export interface RunPosterData {
  kind: PosterKind;
  won: boolean;
  kicker: string;
  title: [string, string];
  subtitle?: string;
  date: string;
  count: number;
  dragonId?: string;
  ballad: string[];
  heroLine?: string;
  badges: PosterBadge[];
  team: string[];
  rival?: string;
  packs: string[];
  stats: PosterStat[];
  filename: string;
}

const badgeName = (card: { ribbon?: string; title: string }) =>
  (card.ribbon?.split(" · ").pop() ?? card.title).replace(/ Badge$/, "");

export function formatPosterDate(now = new Date()): string {
  return now.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/** Build the pure, display-only payload for an end-of-night shareable poster.
 * Works for all three modes: The Quest, Pokémon League, and Plain Party games. */
export function buildRunPoster(input: {
  count: number;
  record: ReturnType<typeof questRecord>;
  quest?: QuestState;
  ballad?: string[];
  singleBlow?: boolean;
  dragon?: { id: string; title: string };
  mode?: string;
  league?: boolean;
  packId?: string;
  packTitles?: string[];
  title: [string, string];
  verdict?: string;
  now?: Date;
}): RunPosterData {
  const {
    count,
    record,
    quest,
    ballad = [],
    singleBlow = false,
    dragon,
    mode,
    league = false,
    packId,
    packTitles = [],
    title,
    verdict,
    now = new Date(),
  } = input;
  const date = formatPosterDate(now);
  const party = record?.party;
  const won = !!record?.won;

  // Build starter / adventurer evolution path actually reached during the run.
  let heroLine: string | undefined;
  if (record?.form) {
    const { card, form, title: currentTitle, line } = record.form;
    if (form > 0) {
      const reached = card.branches
        ? [card.title, currentTitle]
        : line.slice(0, form + 1);
      heroLine = reached.join(" → ");
    } else {
      heroLine = currentTitle;
    }
  }

  // Team roster (caught Pokémon in League, or Quest allies).
  const team = partyTeam(quest).map((m) => m.title);

  // Pokémon League poster (crawl or legacy meter mode).
  if (league || packId === "pokemon") {
    const earnedBadges: PosterBadge[] = party
      ? (record?.stages ?? [])
          .flatMap((st) => st.cards)
          .filter((c) => c.quest === "pokemon")
          .map((c) => ({ name: badgeName(c), art: badgeArt(c.id) }))
      : (record?.earned ?? []).map((c) => ({
          name: badgeName(c),
          art: badgeArt(c.id),
        }));
    const badgeTotal = party ? (record?.badges.of ?? 8) : (record?.goal ?? 8);
    const stats: PosterStat[] = [
      { label: "Badges", value: `${earnedBadges.length} / ${badgeTotal}` },
      ...(party
        ? [{ label: "Team HP", value: `${party.hearts} / ${party.max}` }]
        : []),
      { label: "Cards", value: String(count) },
    ];
    return {
      kind: "league",
      won,
      kicker: (mode ?? "Pokémon League").toUpperCase(),
      title,
      subtitle: verdict,
      date,
      count,
      ballad: [],
      heroLine,
      badges: earnedBadges,
      team,
      packs: [],
      stats,
      filename: won ? "side-quest-hall-of-fame.png" : "side-quest-league.png",
    };
  }

  // The Quest poster (Realms crawl).
  if (party && packId === "dungeon") {
    const trophies = (record?.stages ?? []).filter(
      (st) => st.trophy && st.cards.length > 0,
    ).length;
    const rivalInfo = rivalProfile(quest);
    const rivalWon = (quest?.party?.rival?.won ?? 0) > 0;
    const rival = rivalInfo
      ? `Rival: ${rivalInfo.profile.name}${rivalWon ? " (bested)" : ""}`
      : undefined;
    const stats: PosterStat[] = [
      { label: "Hearts", value: `${party.hearts} / ${party.max}` },
      { label: "Trophies", value: String(trophies) },
      { label: "Cards", value: String(count) },
    ];
    return {
      kind: "quest",
      won,
      kicker: singleBlow
        ? "WITH A SINGLE BLOW"
        : (mode ?? "The Quest").toUpperCase(),
      title,
      subtitle: verdict,
      date,
      count,
      dragonId: dragon?.id,
      ballad,
      heroLine,
      badges: [],
      team,
      rival,
      packs: [],
      stats,
      filename: won ? "side-quest-ballad.png" : "side-quest-quest.png",
    };
  }

  // Plain Party Game poster (Standard / Infinite).
  const stats: PosterStat[] = [
    { label: "Cards Played", value: String(count) },
    {
      label: packTitles.length === 1 ? "Deck" : "Decks Mixed",
      value: String(Math.max(1, packTitles.length)),
    },
  ];
  return {
    kind: "party",
    won: true,
    kicker: "SIDE QUEST COMPLETE",
    title: ["To good", "company."],
    date,
    count,
    ballad: [],
    badges: [],
    team: [],
    packs: packTitles,
    stats,
    filename: "side-quest-night.png",
  };
}
