// One continuous painted surface: no independently stretched frame sections.
import continuousFrame from "./art/ornate-teal-frame.webp";
import continuousFrameLandscape from "./art/landscape/ornate-teal-frame.webp";
// The Quest: matched carved-oak & hammered-bronze dragon-crest front and back.
import questFront from "./art/quest-front.webp";
import questFrontLandscape from "./art/landscape/quest-front.webp";
// The Ancient Mew pair + Legendary/Champion Relic frame for Pokémon League.
import leagueFront from "./art/league-front.webp";
import leagueFrontLandscape from "./art/landscape/league-front.webp";
import leagueRelicFrame from "./art/league-relic-frame.webp";
import leagueRelicFrameLandscape from "./art/landscape/league-relic-frame.webp";

/** Matches the CSS landscape tabletop breakpoint (`landscape.css`). */
export const LANDSCAPE_QUERY = "(orientation: landscape) and (min-aspect-ratio: 6 / 5)";

export function isLandscapeViewport(): boolean {
  return typeof matchMedia === "function" && matchMedia(LANDSCAPE_QUERY).matches;
}

/** Maps a public `art/<name>` path to its landscape twin when in landscape mode. */
export function orientedArt(path: string, landscape = isLandscapeViewport()): string {
  if (!landscape) return path;
  if (path.startsWith("art/card-back") || path.startsWith("art/table"))
    return path.replace(/^art\//, "art/landscape/");
  return path;
}

export const coreFrameSurfaces = () =>
  [isLandscapeViewport() ? continuousFrameLandscape : continuousFrame] as const;

export const questSurfaces = () =>
  isLandscapeViewport()
    ? ([
        questFrontLandscape,
        "art/landscape/card-back-quest.webp",
        "art/landscape/table-quest.webp",
      ] as const)
    : ([
        questFront,
        "art/card-back-quest.webp",
        "art/table-quest.webp",
      ] as const);

export const leagueSurfaces = () =>
  isLandscapeViewport()
    ? ([
        leagueFrontLandscape,
        leagueRelicFrameLandscape,
        "art/landscape/card-back-league.webp",
        "art/landscape/table-league.webp",
      ] as const)
    : ([
        leagueFront,
        leagueRelicFrame,
        "art/card-back-league.webp",
        "art/table-league.webp",
      ] as const);

/** The quest whose games use the League pair. */
export const LEAGUE_QUEST = "pokemon";
/** The quest whose games use the Realms / Quest pair. */
export const REALMS_QUEST = "dungeon";
