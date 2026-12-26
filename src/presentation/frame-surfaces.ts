// One continuous painted surface: no independently stretched frame sections.
import continuousFrame from "./art/ornate-teal-frame.webp";
import continuousFrameLandscape from "./art/landscape/ornate-teal-frame.webp";
// Night Theme matched card fronts (portrait + 3:2 landscape twins).
import speakeasyFront from "./art/speakeasy-front.webp";
import speakeasyFrontLandscape from "./art/landscape/speakeasy-front.webp";
import vipFront from "./art/vip-front.webp";
import vipFrontLandscape from "./art/landscape/vip-front.webp";
import cabinFront from "./art/cabin-front.webp";
import cabinFrontLandscape from "./art/landscape/cabin-front.webp";
import observatoryFront from "./art/observatory-front.webp";
import observatoryFrontLandscape from "./art/landscape/observatory-front.webp";
// Seasonal Theme matched card fronts (portrait + 3:2 landscape twins).
import springFront from "./art/spring-front.webp";
import springFrontLandscape from "./art/landscape/spring-front.webp";
import summerFront from "./art/summer-front.webp";
import summerFrontLandscape from "./art/landscape/summer-front.webp";
import autumnFront from "./art/autumn-front.webp";
import autumnFrontLandscape from "./art/landscape/autumn-front.webp";
import winterFront from "./art/winter-front.webp";
import winterFrontLandscape from "./art/landscape/winter-front.webp";
// The Quest: matched carved-oak & bronze dragon-crest fronts (standard + Heroic).
import questFront from "./art/quest-front.webp";
import questFrontLandscape from "./art/landscape/quest-front.webp";
import questHeroicFront from "./art/quest-heroic-front.webp";
import questHeroicFrontLandscape from "./art/landscape/quest-heroic-front.webp";
import arcaneSanctumFront from "./art/arcane-sanctum-front.webp";
import arcaneSanctumFrontLandscape from "./art/landscape/arcane-sanctum-front.webp";
import gildedCrusadeFront from "./art/gilded-crusade-front.webp";
import gildedCrusadeFrontLandscape from "./art/landscape/gilded-crusade-front.webp";
// The Ancient Mew pair + Legendary/Champion Relic frame for Pokémon League.
import leagueFront from "./art/league-front.webp";
import leagueFrontLandscape from "./art/landscape/league-front.webp";
import leagueRelicFrame from "./art/league-relic-frame.webp";
import leagueRelicFrameLandscape from "./art/landscape/league-relic-frame.webp";
import championshipGoldFront from "./art/championship-gold-front.webp";
import championshipGoldFrontLandscape from "./art/landscape/championship-gold-front.webp";
import shadowSyndicateFront from "./art/shadow-syndicate-front.webp";
import shadowSyndicateFrontLandscape from "./art/landscape/shadow-syndicate-front.webp";
import type { NightThemeId } from "./night-themes";
import {
  getLeagueTheme,
  getQuestTheme,
  type LeagueThemeId,
  type QuestThemeId,
} from "./mode-themes";

/** Matches the CSS landscape tabletop breakpoint (`landscape.css`). */
export const LANDSCAPE_QUERY =
  "(orientation: landscape) and (min-aspect-ratio: 6 / 5)";

export function isLandscapeViewport(): boolean {
  return (
    typeof matchMedia === "function" && matchMedia(LANDSCAPE_QUERY).matches
  );
}

/** Maps a public `art/<name>` path to its landscape twin when in landscape mode. */
export function orientedArt(
  path: string,
  landscape = isLandscapeViewport(),
): string {
  if (!landscape) return path;
  if (
    path.startsWith("art/card-back") ||
    path.startsWith("art/tables/") ||
    path.startsWith("art/table")
  )
    return path.replace(/^art\//, "art/landscape/");
  return path;
}

const NIGHT_FRONTS: Readonly<Record<NightThemeId, readonly [string, string]>> = {
  tavern: [continuousFrame, continuousFrameLandscape],
  speakeasy: [speakeasyFront, speakeasyFrontLandscape],
  vip: [vipFront, vipFrontLandscape],
  cabin: [cabinFront, cabinFrontLandscape],
  observatory: [observatoryFront, observatoryFrontLandscape],
  spring: [springFront, springFrontLandscape],
  summer: [summerFront, summerFrontLandscape],
  autumn: [autumnFront, autumnFrontLandscape],
  winter: [winterFront, winterFrontLandscape],
};

const QUEST_FRONTS: Readonly<Record<QuestThemeId, readonly [string, string]>> = {
  dragonhold: [questFront, questFrontLandscape],
  "arcane-sanctum": [arcaneSanctumFront, arcaneSanctumFrontLandscape],
  "gilded-crusade": [gildedCrusadeFront, gildedCrusadeFrontLandscape],
};

const LEAGUE_FRONTS: Readonly<
  Record<LeagueThemeId, readonly [string, string]>
> = {
  "ancient-temple": [leagueFront, leagueFrontLandscape],
  "championship-gold": [championshipGoldFront, championshipGoldFrontLandscape],
  "shadow-syndicate": [shadowSyndicateFront, shadowSyndicateFrontLandscape],
};

export const coreFrameSurfaces = () =>
  [isLandscapeViewport() ? continuousFrameLandscape : continuousFrame] as const;

/** Matching painted card front for a Night Theme (portrait or landscape). */
export function nightThemeFrontSurface(
  id: NightThemeId,
  landscape = isLandscapeViewport(),
): string {
  const pair = NIGHT_FRONTS[id] ?? NIGHT_FRONTS.tavern;
  return pair[landscape ? 1 : 0];
}

export const questSurfaces = (id: QuestThemeId = "dragonhold") => {
  const landscape = isLandscapeViewport();
  const spec = getQuestTheme(id);
  const front = (QUEST_FRONTS[id] ?? QUEST_FRONTS.dragonhold)[
    landscape ? 1 : 0
  ];
  return [
    front,
    orientedArt(spec.cardBack, landscape),
    orientedArt(spec.tableArt, landscape),
  ] as const;
};

export const questHeroicSurfaces = () => {
  const landscape = isLandscapeViewport();
  return [
    landscape ? questHeroicFrontLandscape : questHeroicFront,
    orientedArt("art/card-back-quest-heroic.webp", landscape),
  ] as const;
};

export const leagueSurfaces = (id: LeagueThemeId = "ancient-temple") => {
  const landscape = isLandscapeViewport();
  const spec = getLeagueTheme(id);
  const front = (LEAGUE_FRONTS[id] ?? LEAGUE_FRONTS["ancient-temple"])[
    landscape ? 1 : 0
  ];
  return [
    front,
    landscape ? leagueRelicFrameLandscape : leagueRelicFrame,
    orientedArt(spec.cardBack, landscape),
    orientedArt(spec.tableArt, landscape),
  ] as const;
};

/** The quest whose games use the League pair. */
export const LEAGUE_QUEST = "pokemon";
/** The quest whose games use the Realms / Quest pair. */
export const REALMS_QUEST = "dungeon";
