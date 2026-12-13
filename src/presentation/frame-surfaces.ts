// One continuous painted surface: no independently stretched frame sections.
import continuousFrame from "./art/ornate-teal-frame.webp";
// The Quest: matched carved-oak & hammered-bronze dragon-crest front and back.
import questFront from "./art/quest-front.webp";
// The Ancient Mew pair + Legendary/Champion Relic frame for Pokémon League.
import leagueFront from "./art/league-front.webp";
import leagueRelicFrame from "./art/league-relic-frame.webp";

export const coreFrameSurfaces = [continuousFrame] as const;
export const questSurfaces = [
  questFront,
  "art/card-back-quest.webp",
  "art/table-quest.webp",
] as const;
export const leagueSurfaces = [
  leagueFront,
  leagueRelicFrame,
  "art/card-back-league.webp",
  "art/table-league.webp",
] as const;
/** The quest whose games use the League pair. */
export const LEAGUE_QUEST = "pokemon";
/** The quest whose games use the Realms / Quest pair. */
export const REALMS_QUEST = "dungeon";
