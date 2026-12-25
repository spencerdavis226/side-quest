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
import type { LeagueThemeId, QuestThemeId } from "./mode-themes";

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

export const coreFrameSurfaces = () =>
  [isLandscapeViewport() ? continuousFrameLandscape : continuousFrame] as const;

/** Matching painted card front for a Night Theme (portrait or landscape). */
export function nightThemeFrontSurface(
  id: NightThemeId,
  landscape = isLandscapeViewport(),
): string {
  switch (id) {
    case "speakeasy":
      return landscape ? speakeasyFrontLandscape : speakeasyFront;
    case "vip":
      return landscape ? vipFrontLandscape : vipFront;
    case "cabin":
      return landscape ? cabinFrontLandscape : cabinFront;
    case "observatory":
      return landscape ? observatoryFrontLandscape : observatoryFront;
    case "spring":
      return landscape ? springFrontLandscape : springFront;
    case "summer":
      return landscape ? summerFrontLandscape : summerFront;
    case "autumn":
      return landscape ? autumnFrontLandscape : autumnFront;
    case "winter":
      return landscape ? winterFrontLandscape : winterFront;
    default:
      return landscape ? continuousFrameLandscape : continuousFrame;
  }
}

export const questSurfaces = (id: QuestThemeId = "dragonhold") => {
  const landscape = isLandscapeViewport();
  if (id === "arcane-sanctum") {
    return landscape
      ? ([
          arcaneSanctumFrontLandscape,
          "art/landscape/card-back-arcane-sanctum.webp",
          "art/landscape/table-arcane-sanctum.webp",
        ] as const)
      : ([
          arcaneSanctumFront,
          "art/card-back-arcane-sanctum.webp",
          "art/table-arcane-sanctum.webp",
        ] as const);
  }
  if (id === "gilded-crusade") {
    return landscape
      ? ([
          gildedCrusadeFrontLandscape,
          "art/landscape/card-back-gilded-crusade.webp",
          "art/landscape/table-gilded-crusade.webp",
        ] as const)
      : ([
          gildedCrusadeFront,
          "art/card-back-gilded-crusade.webp",
          "art/table-gilded-crusade.webp",
        ] as const);
  }
  return landscape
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
};

export const questHeroicSurfaces = () =>
  isLandscapeViewport()
    ? ([
        questHeroicFrontLandscape,
        "art/landscape/card-back-quest-heroic.webp",
      ] as const)
    : ([questHeroicFront, "art/card-back-quest-heroic.webp"] as const);

export const leagueSurfaces = (id: LeagueThemeId = "ancient-temple") => {
  const landscape = isLandscapeViewport();
  if (id === "championship-gold") {
    return landscape
      ? ([
          championshipGoldFrontLandscape,
          leagueRelicFrameLandscape,
          "art/landscape/card-back-championship-gold.webp",
          "art/landscape/table-championship-gold.webp",
        ] as const)
      : ([
          championshipGoldFront,
          leagueRelicFrame,
          "art/card-back-championship-gold.webp",
          "art/table-championship-gold.webp",
        ] as const);
  }
  if (id === "shadow-syndicate") {
    return landscape
      ? ([
          shadowSyndicateFrontLandscape,
          leagueRelicFrameLandscape,
          "art/landscape/card-back-shadow-syndicate.webp",
          "art/landscape/table-shadow-syndicate.webp",
        ] as const)
      : ([
          shadowSyndicateFront,
          leagueRelicFrame,
          "art/card-back-shadow-syndicate.webp",
          "art/table-shadow-syndicate.webp",
        ] as const);
  }
  return landscape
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
};

/** The quest whose games use the League pair. */
export const LEAGUE_QUEST = "pokemon";
/** The quest whose games use the Realms / Quest pair. */
export const REALMS_QUEST = "dungeon";
