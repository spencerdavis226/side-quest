import type {
  Loot,
  QuestStage,
  QuestState,
  SessionState,
  Slot,
} from "../game/types";
import {
  DRAUGHT_DRINKS,
  draughtHeal,
  finaleCard,
  finaleStage,
  runNames,
} from "../game/engine";
import {
  dungeonOmenWords,
  leagueOmenWords,
  type OmenWords,
} from "../game/omenText";

// What a crawl is called, per pack: the same engine is a dungeon crawl in
// Dungeon night and a journey in Pokémon League. Display only; the engine
// and saves never see these words.

export type CrawlIconName =
  | Loot
  | "heart"
  | "boss"
  | "satchel"
  | "wiped"
  | "omen"
  | "ambush"
  | "elite"
  | "door"
  | "adventurer"
  | "trinket"
  | "rest"
  | "jinx"
  // Pub Crawl's equipment slots (2026-10-25); a trinket keeps its mark.
  | "weapon"
  | "armor"
  // The Quest 2.0 Phase 4: an ally, a dragon lore rune.
  | "ally"
  | "lore";

/** One row of the how-to-play guide: a mark, a name, one line. */
export interface GuideRow {
  icon: CrawlIconName;
  title: string;
  line: string;
}

/** What an item does, as the theme words it, with the potion's heal for
 * this run filled in (`{heal}`: 2 and the heal bonus). */
export function lootDoes(
  theme: CrawlTheme,
  item: Loot,
  quest: QuestState | undefined,
): string {
  return theme.loot[item].does.replace("{heal}", String(draughtHeal(quest)));
}

export interface CrawlTheme {
  loot: Record<Loot, { name: string; does: string }>;
  /** The card plaques for an item used on the card in play. */
  flee: string;
  reroll: string;
  /** The plaque that passes a lost fight's drinks on (`round`). */
  pass: string;
  /** Drink the draught from the satchel dialog. */
  drink: string;
  /** Use the candy from the satchel dialog. */
  eat: string;
  /** A class's or starter's perk and its levels are written from their
   * numbers in these words (`game/omenText.ts`). */
  omenWords?: OmenWords;
  /** A line the table acts out when the adventurer ranks up, by class
   * card ID (The Quest 2.0, 2026-11-13); shown under the forge. */
  rankLines?: Readonly<Record<string, string>>;
  /** Pub Crawl's equipment (2026-10-25): the slots' names and the spoils
   * sheet's words. */
  equipment?: {
    slots: Record<Slot, string>;
    spoils: string;
    replaces: string;
    keep: string;
    satchel: string;
  };
  /** `public/<folder>/<file>.svg` for a mark; a mark not listed is the
   * crawl's own (`art/crawl/<name>.svg`). */
  icons: { folder: string; files: Partial<Record<CrawlIconName, string>> };
  words: {
    /** "1 heart", "2 hearts". */
    heart: string;
    hearts: string;
    /** Leads the meter's spoken label: "Hearts: 10 of 12". */
    Hearts: string;
    Satchel: string;
    /** The party dialog's title. */
    party: string;
    /** Rooms on a floor: "Room 3 of 7", "3 of 7 rooms". */
    Room: string;
    rooms: string;
    floors: string;
    /** The medallion's spoken label, and a card's hits seal. */
    Boss: string;
    Ambush: string;
    aBoss: string;
    anAmbush: string;
    /** The medallion on the run's first card. */
    omen: string;
    /** What a fork's loud door brings. */
    elite: string;
    /** The setup screen's section and summary. */
    setupTitle: string;
    setupBrief: (hearts: number, floors: number) => string;
    setupHearts: string;
    setupFloors: string;
    /** A row of badges in the party dialog, when the crawl earns them. */
    badges?: string;
    /** The party dialog's line under the badges: what they are for. */
    badgesNote?: string;
    /** The banner when the starter evolves: "What? Charmander is evolving!" */
    evolving?: (from: string) => string;
    /** The run's own omen in the party dialog and the medallion: "Your
     * starter", "Your adventurer". */
    adventurer: string;
    /** On an evolve plaque: who grows, and what it is once it can't. */
    /** Pub Crawl's end screen (2026-10-25): the felled bosses' wall and
     * the run's tab. */
    trophies?: string;
    tab?: string;
    grows: { who: string; verb: string; done: string };
    /** Pub Crawl only (2026-10-17): the boons kept for the run. A theme
     * without them never shows them. */
    trinkets?: string;
    trinketFound?: string;
    jinx?: { name: string; landed: string; lifted: string; lasts: string };
    /** A floor's banner names the boss waiting at the bottom. */
    wanted?: string;
  };
  /** Cards that ask the table to name the badges from memory: while one is
   * face up, the badge case stays shut (owner, 2026-10-24). `why` ends the
   * locked chip's spoken label. */
  badgeLock?: { cards: string[]; why: string };
  /** What the setup screen counts as the run's length (floors, gyms);
   * by default every stage of several rooms. */
  lengthOf?: (stages: (QuestStage & { route?: 0 | 1 })[]) => number;
  /** The seals legend in the guide: −hearts, hits, +item. */
  legend: [string, string, string];
  /** The legend's last two lines, the standing rule on a d20: what a
   * natural 20 doubles, then what a natural 1 doubles. */
  naturals: [string, string];
  /** Pub Crawl's extra seals: a trinket on a win, a jinx on a loss. */
  legendMore?: { trinket?: string; jinx?: string };
  /** The how-to-play guide (2026-10-17): the goal in a line, then one row
   * per mechanic. */
  guide: {
    goal: string;
    rows: (n: { hearts: number }) => GuideRow[];
  };
  /** A crawl's flourishes (display only): the stamp on a boss's felling
   * swing (Pub Crawl 2026-10-31, the League 2026-11-01) and the table's
   * light for each place in the run (`crawlScene`, Pub Crawl only). A
   * theme without them shows none. The natural 20 and 1 burst plays in
   * every mode (`NaturalBurst`). */
  flourish?: {
    /** Never on a badge's boss (a League gym leader): its badge moment
     * says it (2026-11-01). */
    felled: string;
    scene?: (stageLabel: string) => string | undefined;
  };
  /** The end screens: two title lines (the second in italics) and the
   * verdict. */
  wiped: { title: [string, string]; verdict: string };
  won: { title: [string, string]; verdict: string };
}

/** The table's light for a Quest stage, from its label ("The Old Forest",
 * "Old Forest boss", "The City Gate"): each region glows its own colour, so
 * a run reads as a journey. The rivals' Lair's Door is tested before the
 * Dragon's Lair. The King's Road keeps the hearth's own light. */
const SCENES: [RegExp, string][] = [
  // The road choices (The Quest 2.0 Phase 5) are on the open road.
  [/King.s Road|Summons|Road Out|Signpost/, "road"],
  [/Old Forest/, "forest"],
  [/Marsh/, "marsh"],
  [/Goblin Mines/, "mines"],
  [/Haunted Crypt/, "crypt"],
  [/Wizard.s Tower/, "tower"],
  [/Frozen Pass/, "frost"],
  [/Fire Caverns/, "fire"],
  [/Sunken Coast/, "coast"],
  [/City Gate|Crossroads|Lair.s Door|Your Rival|The Duel/, "rival"],
  // A dragon sign (The Quest 2.0 Phase 3) is a glimpse of the lair's light.
  [/Dragon.s Lair|Dragon Sign|An Echo/, "lair"],
  [/Inn\b/, "inn"],
  [
    /Side Quest|Barrow|Bandit Fort|Witch.s Cottage|Drowned Shrine|Sunless Vault/,
    "hidden",
  ],
];
function dungeonScene(label: string) {
  return SCENES.find(([test]) => test.test(label))?.[1];
}

/** Pokémon League progression backdrop (Phase 9): mossy routes, crimson hideouts,
 * and burnished gold championship floors; Gyms keep the classic slate arena. */
function leagueScene(label: string) {
  if (/^Route\b/i.test(label)) return "league-route";
  if (/Hideout|Team /i.test(label)) return "league-hideout";
  if (/Victory Road|Legendary|Elite Four|Champion/i.test(label))
    return "league-champion";
  return undefined;
}

const dungeon: CrawlTheme = {
  loot: {
    // Realms (2026-11-03): the fantasy crawl's kit, same powers.
    draught: {
      name: "Healing Potion",
      does: `Drink ${DRAUGHT_DRINKS}: +{heal} hearts`,
    },
    shield: { name: "Tower Shield", does: "Blocks the next heart loss" },
    die: { name: "Lucky Coin", does: "Roll a lost fight again" },
    smoke: { name: "Smoke Bomb", does: "Escape a fight, never a boss" },
    // Adventurers, merchants and trinkets bring these (2026-10-17).
    revive: {
      name: "Phoenix Feather",
      does: "When the hearts run out: back to half",
    },
    candy: { name: "Tome of Training", does: "Your adventurer ranks up now" },
    round: {
      name: "Hired Sword",
      does: "A lost fight's drinks go to someone else",
    },
    // League only (2026-11-01); Pub Crawl never deals one.
    master: { name: "Master Ball", does: "Always catches" },
    great: { name: "Great Ball", does: "+3 to a catch" },
    ultra: { name: "Ultra Ball", does: "+6 to a catch" },
  },
  flee: "Flee",
  reroll: "Reroll",
  pass: "Pass it",
  eat: "Read",
  drink: "Drink",
  omenWords: dungeonOmenWords,
  rankLines: {
    "dungeon.class-barbarian":
      "Everyone rips off an invisible shirt and roars.",
    "dungeon.class-rogue":
      "Everyone pats down their pockets, then their underwear.",
    "dungeon.class-cleric":
      "Everyone bows their head while the Cleric fakes a prayer.",
    "dungeon.class-wizard":
      "Everyone wiggles their fingers and mumbles a spell.",
    "dungeon.class-bard":
      "Everyone hums a fanfare. The drawer winks at someone.",
    "dungeon.class-paladin": "Everyone salutes, then confesses one sin.",
    "dungeon.class-ranger": "Everyone sniffs their own armpit and howls.",
    "dungeon.class-drunken-monk": "Everyone takes one calm sip, then burps.",
    "dungeon.class-necromancer":
      "Everyone plays dead for three seconds. Stiffly.",
    "dungeon.class-alchemist":
      "Everyone clinks glasses: to science, and to not asking.",
    "dungeon.class-warlock": "Everyone signs an invisible contract in spit.",
    "dungeon.class-knight":
      "Everyone kneels to be knighted. Shoulder, not crotch.",
    "dungeon.class-innkeeper":
      "Everyone taps the table twice and whispers a rumor.",
    "dungeon.class-sellsword":
      "Everyone rubs finger and thumb: coin. Or a nipple.",
    "dungeon.class-druid": "Everyone makes a bird noise, high as hell.",
    "dungeon.class-peasant":
      "Nobody claps. The Peasant claps alone, sticky-handed.",
    "dungeon.class-squire": "Everyone gives the Squire a pity thumbs up.",
    "dungeon.class-dragonslayer": "Everyone bares their teeth at the sky.",
    "dungeon.class-mimic":
      "Everyone opens and shuts their mouth like a lid. Tongue out.",
  },
  equipment: {
    slots: { weapon: "Weapon", armor: "Armor", trinket: "Trinket" },
    spoils: "Spoils",
    replaces: "Replaces",
    keep: "Keep my gear",
    satchel: "Into the satchel",
  },
  icons: { folder: "art/crawl", files: {} },
  words: {
    heart: "heart",
    hearts: "hearts",
    Hearts: "Hearts",
    Satchel: "Satchel",
    party: "The party",
    Room: "Encounter",
    rooms: "encounters",
    floors: "regions",
    Boss: "Boss",
    Ambush: "Ambush",
    aBoss: "A boss",
    anAmbush: "An ambush",
    omen: "The omen",
    elite: "the next fight is an elite: harder, and it drops gear",
    setupTitle: "The quest",
    setupBrief: (hearts, floors) =>
      `${hearts} shared hearts, ${floors} regions, an adventurer who ranks up, gear from bosses, and a dragon at the end`,
    setupHearts: "hearts",
    setupFloors: "regions",
    evolving: (from) => `${from} ranks up!`,
    trophies: "Trophies",
    tab: "The ballad",
    adventurer: "Your adventurer",
    grows: {
      who: "your adventurer",
      verb: "ranks up",
      done: "at the highest rank",
    },
    trinkets: "Kept for the quest",
    trinketFound: "Gear found",
    jinx: {
      name: "Curse",
      landed: "Cursed!",
      lifted: "The curse lifts",
      lasts: "until the region's boss falls",
    },
    wanted: "Wanted",
  },
  flourish: {
    felled: "Felled",
    scene: dungeonScene,
  },
  legend: [
    "Hearts the party loses if the fight is lost",
    "Wins it takes: the next drawer swings again",
    "An item for the satchel, on a win",
  ],
  naturals: [
    "A natural 20 doubles a win: its gives, item, heal and swing",
    "A natural 1 doubles a loss: its drinks and hearts",
  ],
  // Floors are the stages of eight rooms; the hidden room's two guards are
  // not a floor.
  // A depth with a road choice (Phase 5) holds two regions until it is
  // chosen; count one.
  lengthOf: (stages) =>
    stages.filter((st) => st.pick >= 4 && st.route !== 1).length,
  legendMore: {
    trinket: "Gear on a win: it holds the rest of the quest",
    jinx: "A curse on a loss: a table rule until the boss falls",
  },
  guide: {
    goal: "Slay the dragon before the party's hearts run out.",
    rows: ({ hearts }) => [
      {
        icon: "heart",
        title: "Hearts",
        line: `The table shares ${hearts}. A lost fight costs hearts; at zero the party is wiped.`,
      },
      {
        icon: "die",
        title: "Fights",
        line: "Roll the d20 and meet the number to win. No dice: the table judges, then taps Won or Lost.",
      },
      {
        icon: "boss",
        title: "Bosses",
        line: "One ends each of the first two regions. Its pips are the wins it takes; each drawer gets one swing.",
      },
      {
        icon: "boss",
        title: "The dragon",
        line: "Its scales are its health. Each round it makes a move, then the drawer swings. At half health the whole table plays, and it gets angrier.",
      },
      // The Quest 2.0 Phase 4 (2026-11-14).
      {
        icon: "lore",
        title: "Lore",
        line: "Learn about the dragon on the road: up to three runes. Each one rolls one swing at the dragon twice, and the better counts.",
      },
      {
        icon: "ally",
        title: "Allies",
        line: "Up to two travel with you. Send one into a fight of its calling for a bonus; lose and it dies. At zero hearts, one dies in your place.",
      },
      {
        icon: "adventurer",
        title: "Ranks",
        line: "Your adventurer has three ranks to earn: the two region bosses and the side quest's keeper each give one. A Tome of Training gives one too.",
      },
      {
        icon: "rest",
        title: "Inns and side quests",
        line: "After a boss, an inn: rest for 3 hearts, or stock up for drinks. Once, someone begs for help: take the side quest for gear and a rank, or walk on.",
      },
      {
        icon: "satchel",
        title: "Satchel and gear",
        line: "Items show up as buttons on a card when they help. Bosses and elites drop gear: one weapon, one armor, one trinket, and a new piece replaces the old. Tap the hearts to see both.",
      },
      {
        icon: "jinx",
        title: "Curses",
        line: "A lost fight can curse a player with a table rule. It lifts when the region's boss falls.",
      },
    ],
  },
  wiped: {
    title: ["The party", "has fallen."],
    verdict: "Everyone finishes their drink.",
  },
  won: {
    title: ["The dragon", "is slain."],
    verdict:
      "Half the kingdom is yours: make a rule for the rest of the night.",
  },
};

// Pokémon League as a journey: Team HP, the Bag, and a white-out for a
// wipe.
const league: CrawlTheme = {
  loot: {
    draught: {
      name: "Potion",
      does: `Drink ${DRAUGHT_DRINKS}: +{heal} HP`,
    },
    shield: { name: "Protect", does: "Blocks the next HP loss" },
    die: { name: "X Attack", does: "Roll a lost battle again" },
    smoke: {
      name: "Escape Rope",
      does: "Escape a wild or trainer battle, never a gym",
    },
    revive: {
      name: "Revive",
      does: "When Team HP runs out: back to half instead",
    },
    candy: { name: "Rare Candy", does: "Your starter evolves now" },
    round: {
      name: "Baton Pass",
      does: "A lost battle's drinks go to someone else",
    },
    master: {
      name: "Master Ball",
      does: "Throw it at any catch: it always lands a 20",
    },
    great: { name: "Great Ball", does: "Throw it at a catch: +3 to the roll" },
    ultra: { name: "Ultra Ball", does: "Throw it at a catch: +6 to the roll" },
  },
  flee: "Escape",
  reroll: "Reroll",
  pass: "Pass it",
  drink: "Use",
  eat: "Use",
  omenWords: leagueOmenWords,
  icons: {
    folder: "art/league",
    files: {
      heart: "poke-ball",
      draught: "potion",
      shield: "protect",
      die: "x-attack",
      smoke: "escape-rope",
      revive: "revive",
      candy: "rare-candy",
      round: "baton-pass",
      master: "master-ball",
      great: "great-ball",
      ultra: "ultra-ball",
      boss: "badge",
      satchel: "bag",
      wiped: "whited-out",
      omen: "starter",
      adventurer: "starter",
    },
  },
  words: {
    heart: "HP",
    hearts: "HP",
    Hearts: "Team HP",
    Satchel: "Bag",
    party: "The team",
    Room: "Battle",
    rooms: "battles",
    floors: "routes",
    Boss: "Boss battle",
    Ambush: "Rival battle",
    aBoss: "A boss battle",
    anAmbush: "A rival battle",
    omen: "Your starter",
    elite: "the next battle is an elite trainer: harder, and it pays",
    setupTitle: "The journey",
    setupBrief: (hearts, gyms) =>
      `${hearts} team HP, ${gyms} gyms with a route before each, a villain hideout, the League, and a new starter every run`,
    setupHearts: "HP",
    setupFloors: "gyms",
    badges: "Badges",
    badgesNote:
      "One for each gym beaten. All eight open Victory Road and the League.",
    evolving: (from) => `What? ${from} is evolving!`,
    adventurer: "Your starter",
    grows: { who: "your starter", verb: "evolves", done: "fully evolved" },
    // League jinxes (2026-10-17): a few trainers and Legendaries lay one.
    jinx: {
      name: "Jinx",
      landed: "Jinxed!",
      lifted: "The jinx lifts",
      lasts: "until the next boss falls",
    },
  },
  lengthOf: (stages) => stages.filter((st) => /^Gym \d/.test(st.label)).length,
  flourish: {
    felled: "Defeated",
    scene: leagueScene,
  },
  badgeLock: {
    cards: ["pokemon.route-veteran-victory"],
    why: "locked, name them from memory",
  },
  legend: [
    "HP the team loses if the battle is lost",
    "Wins it takes: the next trainer battles again",
    "An item for the bag, on a win",
  ],
  naturals: [
    "A natural 20 doubles a win: its gives, item, heal and hit",
    "A natural 1 doubles a loss: its drinks and HP",
  ],
  legendMore: {
    jinx: "A jinx on a loss: a table rule until the next boss falls",
  },
  guide: {
    goal: "Beat the Champion before the team's HP runs out.",
    rows: ({ hearts }) => [
      {
        icon: "heart",
        title: "Team HP",
        line: `The table shares ${hearts}. A lost battle costs HP; at zero the team whites out.`,
      },
      {
        icon: "die",
        title: "Battles",
        line: "Roll the d20 and meet the number to win. No dice: the table judges, then taps Won or Lost.",
      },
      {
        icon: "omen",
        title: "Types",
        line: "Your starter has a type. Super effective on them: roll double the dice and keep the highest. Super effective on you: keep the lowest. A strike needs no roll: its type decides the line.",
      },
      {
        icon: "boss",
        title: "Gyms and badges",
        line: "A gym ends each route. Its pips are the wins it takes; each trainer gets one turn.",
      },
      {
        icon: "adventurer",
        title: "Evolution",
        line: "Evolve your starter for drinks, or press B for 1 HP. Each form is stronger.",
      },
      {
        icon: "heart",
        title: "Caught Pokémon",
        line: "Beat a wild Pokémon and you can catch it for a drink. It waits in the bag (two at most). Send one into a dice battle its type beats: on a d20 it adds to the roll and cancels your starter's weakness (Normal enters any neutral d20 for one less); on d6/2d6 it grants type advantage. Win and it stays; lose and it faints for good.",
      },
      {
        icon: "satchel",
        title: "Bag",
        line: "Items show up as buttons on a card when they help. Tap the HP to see the bag.",
      },
      {
        icon: "jinx",
        title: "Jinxes",
        line: "A lost battle can jinx a player with a table rule. It lifts when the next boss falls.",
      },
    ],
  },
  wiped: {
    title: ["Whited", "out."],
    verdict: "Everyone finishes their drink.",
  },
  won: {
    title: ["Hall of", "Fame."],
    verdict: "The Champion makes a rule for the rest of the night.",
  },
};

const themes: Record<string, CrawlTheme> = { dungeon, pokemon: league };

/** The crawl's words and marks for a pack; any other crawl pack reads as a
 * dungeon. */
export function crawlTheme(packId: string | undefined): CrawlTheme {
  return (packId && themes[packId]) || dungeon;
}

/** The place a crawl's table is lit for (`Atmosphere`'s scene): the stage
 * now in play, while the run is on. Undefined outside a themed crawl. */
export function crawlScene(s: SessionState | null | undefined) {
  const quest = s?.quest;
  if (!quest?.party || !quest.due || s!.phase === "complete") return undefined;
  if (quest.step >= quest.finale.length) return undefined;
  const scene = crawlTheme(quest.packId).flourish?.scene;
  return scene?.(finaleStage(quest).label);
}

/** The dragon battle in play (The Quest 2.1): its lair's light, the
 * dragon's card, and whether it is enraged; none off a lair fight. */
export function lairScene(s: SessionState | null | undefined) {
  const quest = s?.quest;
  if (!quest?.party?.duel || !quest.due || s!.phase === "complete") return;
  const card = finaleCard(quest, quest.finale[quest.step]);
  if (!card?.lairFight) return;
  const lair = runNames(quest).lair ?? "";
  const scene = /Frozen/.test(lair)
    ? ("frost" as const)
    : /Sunken|Coast/.test(lair)
      ? ("tide" as const)
      : ("fire" as const);
  const duel = quest.party.duel;
  return {
    scene,
    id: card.id,
    enraged: !!(duel.enraged || duel.contest),
  };
}

/** A mark's path under `public/`. */
export function crawlIconPath(theme: CrawlTheme, name: CrawlIconName) {
  const file = theme.icons.files[name];
  return file ? `${theme.icons.folder}/${file}.svg` : `art/crawl/${name}.svg`;
}

/** "1 heart", "3 hearts", "2 HP". */
export function heartCount(theme: CrawlTheme, n: number) {
  return `${n} ${n === 1 ? theme.words.heart : theme.words.hearts}`;
}

/** The Quest's map (The Quest 2.0 Phase 5, 2026-11-14): the regions of
 * the first two depths, left to right, each with its three words; the
 * lair region is read from the run. Display only. */
export const QUEST_MAP: { label: string; words: string }[][] = [
  [
    { label: "The King's Road", words: "People, tolls, merchants" },
    { label: "The Old Forest", words: "Bargains, healing, curses" },
    { label: "The Marsh", words: "Traps, gambles, mud" },
  ],
  [
    { label: "The Haunted Crypt", words: "Curses, relics, the dead" },
    { label: "The Goblin Mines", words: "Greed, gambles, loot" },
    { label: "The Wizard's Tower", words: "Riddles, tricks, tomes" },
  ],
];
/** The lairs' three words, by region label. */
export const LAIR_WORDS: Record<string, string> = {
  "The Sunken Coast": "All hands on deck",
  "The Fire Caverns": "Endurance and heat",
  "The Frozen Pass": "Ice, traps, treasure",
};
/** What each echo remembers (The Quest 2.0 Phase 6, M14): the earlier
 * card's title, shown faintly as the echo turns. Display only. */
export const ECHO_OF: Record<string, string> = {
  "dungeon.echo-hanged-man-returns": "The Gallows Tree",
  "dungeon.echo-his-brother": "The Gallows Tree",
  "dungeon.echo-fair-folk-collect": "The Fairy Court",
  "dungeon.echo-lord-remembers": "The Hunter's Feast",
  "dungeon.echo-hag-is-owed": "The Hag's Bargain",
  "dungeon.echo-ferryman-waits": "The Dead Ferryman",
  "dungeon.echo-goblin-posse": "The Goblin Market",
  "dungeon.echo-gift-from-home": "A Side Quest",
  "dungeon.echo-one-you-left": "A Side Quest",
  "dungeon.echo-grave-by-the-road": "A Fallen Friend",
};
