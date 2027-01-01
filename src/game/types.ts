export const VERSION = 1 as const;
export type Category = "sip" | "group" | "category" | "challenge" | "rule";
export interface DiceOutcome {
  min: number;
  max: number;
  /** Repeat step so a table can cover every other total (odds, evens). */
  step?: number;
  instruction: string;
  /** A battle card's winning outcome (see `CardDefinition.battle`). */
  win?: true;
  /** The Quest 2.0 Phase 6 (2026-11-14): a hidden result. Rolling this
   * outcome (a single face, or doubles) brings this too, though the card's
   * rules never say so. */
  reward?: HiddenReward;
}
/** What a hidden result brings (The Quest 2.0 Phase 6). */
export interface HiddenReward {
  loot?: Loot;
  heal?: number;
  lore?: true;
  /** The card's `ally` joins. */
  ally?: true;
}
export interface DiceDefinition {
  version: 1;
  count: number;
  /** 2 is a coin (The Quest 2.1): one only, 2 reads heads and 1 tails. */
  sides: 2 | 6 | 20;
  instruction?: string;
  /** Replaces the normal instruction when every die shows the same face. */
  doubles?: string;
  /** A hidden result on doubles (The Quest 2.0 Phase 6). */
  doublesReward?: HiddenReward;
  /** A battle card's doubles are a win. */
  doublesWin?: true;
  outcomes?: DiceOutcome[];
  /** The roll is one of two options. `skip` labels the option that puts the
   * card aside without rolling; `roll` labels the option that rolls. */
  choice?: { skip: string; roll: string };
}
export interface DiceRoll {
  values: number[];
  total: number;
  instruction: string;
  returned: boolean;
  /** A crawl's single d20 battle (2026-10-17): the omen's bonus added to the
   * face before the outcome is read (0 when there is none). Its presence
   * marks a roll whose `natural` was decided when it was rolled; older saves
   * omit both and read naturals from the face. */
  bonus?: number;
  /** The roll counts as a natural 20 or 1: its face, or a face inside the
   * omen's widened range (`OmenEffect.crit`, `fumble`). */
  natural?: 20 | 1;
  /** A 20 was rolled and rerolled away (`OmenEffect.reroll20`). */
  flinched?: true;
  /** Pokémon League (2026-10-25): the fight was rolled twice for a type
   * matchup and the better (`advantage`) or worse (`disadvantage`) attempt
   * kept. `values` are the kept faces; `dropped` the other attempt's. */
  edge?: Edge;
  dropped?: number[];
}
/** A strike's three lines, one for each way the matchup can go. */
export interface Strike {
  even: string;
  advantage: string;
  disadvantage: string;
}

export interface CardDefinition {
  version: 1;
  id: string;
  title: string;
  rules: string;
  category: Category;
  artwork: string;
  dice?: DiceDefinition;
  /** The id of the pack whose quest meter this card advances when it is put
   * aside (a gym battle earns a badge). */
  quest?: string;
  /** A short gold ribbon on the card face, e.g. "Gym Leader · Boulder Badge". */
  ribbon?: string;
  /** The ribbon's finish; gold when absent. The League gives each finale
   * stage its own: pearl Legendaries, violet Elite Four, crimson Champions. */
  ribbonTone?: RibbonTone;
  /** Text one player reads alone: it shows only while they hold the card's
   * Hold to read plaque and hides on release (a Paranoia question, a secret
   * mission, a word for the table to act out). The rules say who reads it. */
  secret?: string;
  /** Other secrets this card may hold (Who's That Pokémon?). `currentCard`
   * picks one per game from the shuffled order, so nothing is saved and a
   * reload shows the same answer; `secret` is the fallback where no game is
   * in play (previews, old saves). */
  secretPool?: string[];
  /** A timed card: a plaque starts it and the card can't be put aside until
   * time is up, when `end` replaces the rules. */
  timer?: TimerDefinition;
  /** A fight the table can lose (gym leaders, Champions). A dice battle is won
   * by its `win` outcomes; any other is settled with Won and Lost plaques. In
   * a quest only a win counts: a lost gym leader goes back into the deck, and
   * a lost finale card is replaced by another from its stage. */
  battle?: true;
  /** Pokémon League (2026-10-25): a fight with no roll and no plaque. The
   * type matchup picks the line the card reads and what it costs when it is
   * put aside: the starter's edge wins (a reward and no `damage`), a
   * disadvantage loses (`damage`), and anything else, or an untyped
   * card, is even and costs only what the line says. */
  strike?: Strike;
  /** Pub Crawl: hearts the party loses when this battle (or a strike on a
   * bad matchup) is lost. */
  damage?: number;
  /** A boss: the battle has to be won this many times. Each swing is one
   * deal, and the boss is dealt again, win or lose, until it falls. */
  hits?: number;
  /** Realms (2026-11-03): felling this boss levels the adventurer up, as
   * a landing's level up did. A boss only (`hits`). */
  levelUp?: true;
  /** Pub Crawl: what the card brings the party when it is put aside (a
   * battle only on a win): an item for the satchel, or hearts back. */
  reward?: {
    loot?: Loot;
    heal?: number;
    /** The Quest 2.0 Phase 4: one dragon lore (`party.lore`, at most 3).
     * On a boss, at its fall. */
    lore?: true;
    /** The Quest 2.0 Phase 6: the card's `ally` joins (on a win). */
    ally?: true;
  };
  /** Pub Crawl: what kind of room the card is, so an omen can single out
   * traps or monsters. A boss is told apart from an ambush (both have
   * `hits`) only by this; saves from before it have no ambushes. */
  encounter?: Encounter;
  /** Pub Crawl: a merchant's wares or a fork's doors. The card is put aside
   * only by taking one of these (two or three) plaques. */
  offers?: Offer[];
  /** Pub Crawl: tonight's omen, dealt first. Its effect holds for the run
   * once the card is put aside. */
  omen?: OmenEffect;
  /** Pokémon League: a starter omen's later forms, in order. An offer with
   * `evolve` moves the run to the next form, whose effect replaces the one
   * before it (`party.form`). */
  evolves?: Evolution[];
  /** The `evolves` forms are alternatives, not a line: the first evolution
   * picks one of them (Eevee: Vaporeon, Jolteon or Flareon), and that is
   * its last. */
  branches?: true;
  /** A crawl omen's dice colours while it holds (`DicePalette`). */
  palette?: DicePalette;
  /** Pub Crawl (2026-10-17): an effect the party keeps for the rest of the
   * run once this card is put aside (a battle only on a win, a boss or an
   * ambush only when it falls): tonight's omen, or a trinket a boss or an
   * elite drops. Boons stack with each other and with the adventurer's
   * omen (`party.boons`). */
  boon?: Boon;
  /** Pub Crawl (2026-10-17): the trinkets a boss or an elite offers when it
   * falls (two). The table picks one on the winning roll, and that pick
   * puts the card aside (`takeSpoils`); it is kept as `<card id>#<index>`
   * in `party.boons`. Never beside `boon`. */
  spoils?: Boon[];
  /** Pub Crawl (2026-10-25): an adventurer's starting equipment, worn from
   * the moment the class is put aside, until a piece for its slot replaces
   * it. Kept in `party.boons` as "<card id>#k". */
  kit?: Boon;
  /** Pub Crawl (2026-10-17): push your luck. Each won roll banks the next
   * prize and offers Cash out or Again; each Again rolls 2 lower; a loss
   * forfeits everything banked. A single-d20 battle only. */
  press?: { prizes: Loot[] };
  /** Pokémon League (2026-10-25): the Pokémon type a fight is against, or a
   * starter's type. A dice fight against a type the starter beats is rolled
   * with advantage, one that beats it with disadvantage; a strike reads
   * its line for the matchup (`matchup.ts`). */
  type?: PokemonType;
  /** Pub Crawl (2026-10-17): a spoken rule the table keeps until the
   * floor's boss falls, laid when the card is put aside (a battle only when
   * lost). The app shows it and lifts it; nobody has to remember. */
  jinx?: Jinx;
  /** A crawl boss's later beats (2026-10-25): the card's own rules and dice
   * open the fight, and each hit landed moves it to the next phase, read in
   * place of the card's rules and dice (Won/Lost plaques when a phase has
   * none). The felling swing always plays the last. At most `hits - 1`;
   * outside a crawl the card plays as written. */
  phases?: Phase[];
  /** The Quest 2.0 (2026-11-13): the dragon battle. A boss whose `hits`
   * are its health and whose re-deals are rounds: each round the dragon
   * makes a move (`party.duel`), then the drawer swings with the card's d20.
   * The first round at half health or below is the enrage contest (Won and
   * Lost plaques); after it the enraged moves are used. In the plain modes,
   * and in saves without `party.duel`, the card reads as written. */
  lairFight?: {
    calm: DragonMove[];
    enraged: DragonMove[];
    /** The whole table's contest; a loss costs `damage` hearts. */
    enrage: {
      rules: string;
      damage: number;
      /** The Quest 2.1: the contest ends on a coin flip (heads, a scale
       * breaks; tails, `damage` hearts) in place of Won and Lost plaques.
       * Snapshots from before have none and keep the plaques. */
      flip?: true;
    };
    /** Weak scale, fear, true name (lore arrives in Phase 4). */
    lore: [string, string, string];
  };
  /** Pokémon League (2026-10-25): a wild Pokémon the table can catch once
   * it is beaten (a won roll, or a strike won on the matchup). It joins
   * the team (`party.team`). Never on a trainer. */
  catchable?: true;
  /** Pokémon League (2026-10-27): the ball is thrown. A d20 of `catchRate`
   * or more catches the Pokémon (a natural 20 always, a natural 1 never);
   * `catchLines` are read on the card once it is thrown. Cards from before
   * have neither and are caught for a drink, with no throw. */
  catchRate?: number;
  catchLines?: { caught: string; fled: string };
  /** Pokémon League (2026-11-01): a won battle (a boss's fall) adds this
   * card's Pokémon to the team with no throw: an egg that hatches, a
   * Legendary caught on its last beat. `name` and `type` default to the
   * card's title and type; `rate` stands in for a catch number, which sets
   * the send-in bonus (`assistBonus`). */
  joins?: { name?: string; type?: PokemonType; rate: number };
  /** The Quest 2.0 Phase 4 (2026-11-14): an ally this card brings, joining
   * the party (`party.team`) at a boss's fall or through a plaque with
   * `recruit`. Sent into a single-d20 fight of its `calling` (`any` for
   * every kind), it adds `bonus` to the roll; lost with it, it dies for the
   * run. When the hearts would run out, a living ally dies instead (the
   * last stand). `ritual` is a spoken rule kept while it lives. */
  ally?: {
    name: string;
    calling: (Encounter | "any")[];
    bonus: number;
    ritual?: string;
    /** The rival, joined (2026-11-15): lose a fight she is sent into and
     * she leaves with the whole satchel (it goes back on the rival's
     * ledger) in place of dying, and she never makes the last stand. */
    turncoat?: true;
    /** Rivals Phase 4 (Sensei, saved): he dies after one swing at the
     * dragon, sent in or not. */
    once?: true;
    /** The rival, joined (Rivals Phase 2): one more to the bonus for each
     * meeting the party lost to them, up to 2. */
    grudge?: true;
    /** Rivals Phase 3 (Chuck): the bonus is `bonus` on heads and 0 on
     * tails of the coin flipped when he joined (`rival.joinFace`). */
    coin?: true;
    /** Rivals Phase 3 (Chuck): at this many hearts or fewer he leaves the
     * team to watch the dragon instead (`rival.news.left`). */
    leavesAt?: number;
  };
  /** The rival (2026-11-15): a card of the run's rival. See `RivalCard`. */
  rival?: RivalCard;
  /** The Quest 2.0 Phase 6: a deed set when this battle is put aside, by
   * how it went (`party.deeds`). */
  deed?: { won?: string; lost?: string };
  /** The Quest 2.0 Phase 7: never dealt unless the Chronicle has earned
   * this unlock (`createSession`'s `unlocked`). */
  unlock?: string;
  /** Last Call (2026-11-23): a Standard game's closing card. It is in no
   * pack's deck, only in a pack's `lastCall` pool; `createSession` deals
   * one as a finite plain game's last draw (`placeLastCall`). */
  lastCall?: true;
  /** Callbacks (2026-11-24): a card that plants another. Whenever the deck
   * is dealt (a new game, a reshuffle, a replay), `plantSequels` puts the
   * sequel `after` draws behind this card: `[min, max]`, one picked at
   * random. The sequel carries `planted: true` and is in its pack's
   * `planted` list, never in a deck. */
  sequel?: { cardId: string; after: [number, number] };
  /** Callbacks: a card dealt only as another card's sequel. */
  planted?: true;
  /** Sub-decks (2026-12-05, owner: "make sub decks in main decks"): the
   * kind of card this is within its pack (`paranoia`, `house`...). The even
   * deal gives each sub-deck of a pack the same share of that pack's draws.
   * Optional: a pack with none is one sub-deck, as old snapshots are. */
  deck?: string;
  /** Dealer's Choice (2026-11-24): push your luck in the plain modes. The
   * drinks on the line at each pull, rising. A won roll with a pull left
   * offers Cash out (give the pot) or Ride on (roll again for the next
   * pot); a lost one busts (drink the pot). The pulls taken are
   * `SessionState.press`. Needs dice with winning and losing outcomes. */
  pot?: number[];
}
/** The rival (2026-11-15, owner: "a specific random rival every time ...
 * that same rival follows you throughout the whole quest"). One of a run's
 * rivals is introduced by a card with a `profile`; from then on that
 * rival's other cards are the only ones dealt, and they turn up uninvited
 * on other cards (`party.rival.cut`) or in place of a room (an ambush). */
export interface RivalCard {
  /** Which rival: a short key ("chad"). */
  who: string;
  /** The introduction: putting this card aside names the run's rival. */
  profile?: RivalProfile;
  /** Satchel items the rival takes, newest first: when the card is put
   * aside (the introduction), or when its battle is lost. */
  takes?: number;
  /** Items the rival hands back, oldest first, when the battle is won (a
   * fight of several swings: when it falls); `all` is everything. */
  returns?: number | "all";
  /** Rivals Phase 2: this card's `jinx` is the one the rival lays when
   * they curse a card (`cut: "curse"`). */
  curse?: true;
}
export interface RivalProfile {
  name: string;
  /** A spoken rule the table keeps whenever the rival shows up. */
  ritual: string;
  /** What they say, in their own voice (Rivals Phase 1, 2026-11-15). A
   * profile from before it has `meddle` and `snipe` only. */
  lines?: RivalLines;
  /** Before `lines`: read when the rival meddles in a fight (the d20 is
   * rolled twice and the worse kept) and when they snipe what a card
   * gives. Old snapshots only. */
  meddle?: string;
  snipe?: string;
  /** How often each uninvited appearance comes, as weights (0 to 9). */
  style: Partial<Record<RivalVerb, number>>;
  /** The ballad's third line, by how it ended (at most 44 characters):
   * joined, beaten, still ahead; and (Rivals Phase 4) pinned at the door
   * and saved, or left to the dragon. */
  verse: {
    joined?: string;
    beaten: string;
    ahead: string;
    saved?: string;
    left?: string;
  };
  /** Rivals Phase 4: the chance they turn on the party once joined (`base`
   * plus `perWin` for each meeting the party won), decided at join, and
   * what they do: walk off with the satchel, or sing the dragon's song
   * (that round's swing 2 harder). */
  betray?: { base: number; perWin: number; does: "satchel" | "song" };
  /** Rivals Phase 4 (Sir Chad): on the team when the dragon falls, they
   * take the credit: the ballad's last line (`{dragon}` filled; `short`
   * when that runs past 44 characters). */
  credit?: { line: string; short: string };
  /** Rivals Phase 4 (Dame Queefington): she writes the ballad. Four lines
   * and an ending by outcome, flattering when she joined or her duel was
   * won, vicious otherwise (each at most 44 characters). */
  ballad?: {
    kind: { lines: string[]; won: string; lost: string };
    vicious: { lines: string[]; won: string; lost: string };
    sign: string;
  };
}
/** A rival's way of turning up uninvited (`stalk`). Phase 1 deals the
 * first three; the rest are planned in `docs/RIVALS_PLAN.md`. */
export type RivalVerb =
  | "ambush"
  | "meddle"
  | "snipe"
  | "redo"
  | "swipe"
  | "handoff"
  | "poach"
  | "squat"
  | "invoice"
  | "curse";
/** How the rival cuts in on the card in play (an ambush replaces it
 * instead). */
export type RivalCut = Exclude<RivalVerb, "ambush">;
/** A rival's lines (at most 80 characters each); `{item}` names the
 * satchel items in play. */
export type RivalLines = Partial<Record<RivalVerb, string>> & {
  /** News: they took something ("Sir Chad pockets your {item}."). */
  took: string;
  /** News: they handed something back. */
  back: string;
  /** After the party loses a meeting with them. */
  lostTo: string;
  /** After the party wins one. */
  beaten: string;
  /** Rivals Phase 4: as they turn on the party, and as they go into the
   * lair first. */
  turned?: string;
  first?: string;
};
/** A dragon's move for one round of its battle (`lairFight`). */
export interface DragonMove {
  /** Shown on the ribbon; at most 18 characters. */
  name: string;
  /** What the table does this round, read in place of the card's rules. */
  rules: string;
  /** Hearts it costs, after the swing (a Tower Shield takes it whole). */
  damage?: 1 | 2;
  /** Added to this round's swing's need: 2 harder, or -2 easier. */
  harder?: -2 | 2;
}
/** One beat of a boss fight after its first (`CardDefinition.phases`). */
export interface Phase {
  rules: string;
  dice?: DiceDefinition;
  timer?: TimerDefinition;
}
/** A lasting effect and its name, as the party dialog shows it. `rules` is
 * written from `effect` (`describeOmen`). */
export interface Boon {
  name: string;
  rules: string;
  effect: OmenEffect;
  /** Pub Crawl equipment (2026-10-25): the slot a trinket takes. The party
   * wears one piece per slot; a new one replaces the old. Absent on
   * tonight's omen and on older saves' trinkets, which stack as before. */
  slot?: Slot;
}
/** Pub Crawl's equipment slots (2026-10-25): weapons bend the dice, armor
 * keeps hearts, a trinket does anything else. */
export const SLOTS = ["weapon", "armor", "trinket"] as const;
export type Slot = (typeof SLOTS)[number];
/** A table rule with a name: "Goblin Tongue", "Speak of yourself in the
 * third person. Slip: drink 1." */
export interface Jinx {
  name: string;
  rule: string;
}
/** One later form of a starter: its name, what it does (shown in the team
 * dialog) and the omen effect it holds while it is the current form. */
export interface Evolution {
  title: string;
  rules: string;
  omen: OmenEffect;
  palette?: DicePalette;
  /** The form's type, when it differs from the starter's (Eevee's). */
  type?: PokemonType;
}
/** A crawl omen's (or a starter form's) dice colours: `primary` is the
 * enamel, `secondary` the metal and trim (2026-10-17). Display only. */
export interface DicePalette {
  primary: string;
  secondary: string;
}
/** The eighteen Pokémon types, and the Striaton trio's badge, which plays
 * as whichever of fire, water and grass beats the starter (`matchup.ts`). */
export const POKEMON_TYPES = [
  "normal",
  "fire",
  "water",
  "grass",
  "electric",
  "ice",
  "fighting",
  "poison",
  "ground",
  "flying",
  "psychic",
  "bug",
  "rock",
  "ghost",
  "dragon",
  "dark",
  "steel",
  "fairy",
  "trio",
] as const;
export type PokemonType = (typeof POKEMON_TYPES)[number];
/** How a type matchup bends a roll. */
export type Edge = "advantage" | "disadvantage";
export const ENCOUNTERS = [
  "monster",
  "elite",
  "ambush",
  "trap",
  "trial",
  "relic",
  "treasure",
  "shrine",
  "boss",
  "merchant",
  "fork",
  "omen",
  // A rest between floors: level up or catch your breath (2026-10-17).
  "rest",
] as const;
export type Encounter = (typeof ENCOUNTERS)[number];
/** One plaque on a merchant or a fork. `cost` is hearts paid outright (no
 * shield blocks a price, and it cannot be paid with the last heart); `loot`
 * and `heal` are what it brings; `elite` swaps the next room on this floor
 * for one of the floor's elites. */
export interface Offer {
  label: string;
  cost?: number;
  loot?: Loot;
  heal?: number;
  elite?: true;
  /** The starter evolves into its next form; never taken once it is fully
   * evolved. */
  evolve?: true;
  /** Realms (2026-11-03): taking it drops this many stages after the
   * card's own from the run (declining a side quest skips its dungeon). */
  skip?: number;
  /** Pokémon League (2026-10-25): the card's Pokémon joins the team. */
  catch?: true;
  /** The Quest 2.0 Phase 3 (2026-11-14): gear sold or given by this
   * plaque, kept as "<card id>#o<index>". */
  boon?: Boon;
  /** The Quest 2.0 Phase 4: one dragon lore (`party.lore`, at most 3). */
  lore?: true;
  /** The card's `ally` joins the party. */
  recruit?: true;
  /** The Quest 2.0 Phase 6: a deed the run remembers (`party.deeds`). */
  deed?: string;
  /** The rival hands back everything they hold (2026-11-15). */
  restore?: true;
  /** Rivals Phase 3: Chuck's door. The card's ally joins and a coin is
   * flipped for how good he is (`party.rival.joinFace`, 2 heads). */
  coinJoin?: true;
  /** Rivals Phase 3: Gary's door. The drawer drinks one for every item
   * the rival holds (at least 1, at most 6, spoken) and everything comes
   * back. */
  settle?: true;
  /** The Quest 2.0 Phase 5: the road chosen (0 or 1) on a `choose` slot's
   * card; the other road's stages leave the run. */
  route?: 0 | 1;
  /** The Quest 2.1: on a road card, a coin picks the road (heads the
   * first, tails the second; `party.coin`). */
  flip?: true;
  /** The card's `jinx` lands only when this plaque is taken (never when
   * the card is put aside another way). */
  jinx?: true;
}
/** What an omen changes for the run. `hearts` moves the party's maximum and
 * current hearts; `loot` goes into the satchel; `satchel` is its size;
 * `hurt` adds hearts to every loss on that kind of room; `heal` adds to
 * every heal a card brings; `bossHits` adds swings to every boss. */
export interface OmenEffect {
  hearts?: number;
  loot?: Loot[];
  satchel?: number;
  hurt?: Partial<Record<Encounter, number>>;
  heal?: number;
  bossHits?: number;
  /** Added to every single-d20 battle roll (`all`) or to one kind's
   * (2026-10-17). A bonus never makes a natural: the face (and `crit`,
   * `fumble`) decides those. */
  roll?: Partial<Record<Encounter | "all", number>>;
  /** The lowest face that counts as a natural 20 (19: on 19 or 20). */
  crit?: number;
  /** The highest face that counts as a natural 1 (2: on 1 or 2). */
  fumble?: number;
  /** A natural 20 is rolled again until it isn't one (Bidoof). */
  reroll20?: true;
  /** An item back in the bag each time a gym (a badge boss) falls. */
  restock?: Loot;
  /** Rivals Phase 3 (Gary's Whistle): once a region, the rival's cut on
   * the card in play can be cancelled (`hush`). */
  hush?: true;
}
/** Pub Crawl items, carried in the party's satchel (at most three).
 * `draught`: drink 4 to heal two hearts (one when only one is missing). `shield`: the next
 * heart loss is blocked, on its own. `die`: roll a lost fight again.
 * `smoke`: escape a room fight before it starts (never a boss). `revive`
 * (2026-10-17): when the hearts run out, the party is back at half its
 * maximum instead, on its own. `candy` (2026-10-17): the starter evolves
 * now (never a branching one, which picks its form on an evolution card).
 * `round` (2026-10-17): on a lost roll, the drawer hands that fight's drinks
 * to someone else; the party still loses the hearts. `master`
 * (2026-11-01, League only): a catch thrown with it is a 20, so it always
 * catches; spent from the bag by its own plaque at a catch. */
export const LOOT = [
  "draught",
  "shield",
  "die",
  "smoke",
  "revive",
  "candy",
  // A lost fight's drinks go to someone else (2026-10-17).
  "round",
  // The League's Master Ball (2026-11-01): thrown in place of a ball, it
  // always lands a 20. Pub Crawl never deals one.
  "master",
  // The League's Great and Ultra Balls (2026-11-01): +3 and +6 to a throw.
  "great",
  "ultra",
] as const;
export type Loot = (typeof LOOT)[number];
/** `fuse`: a hidden length between `min` and `max` seconds, picked when it is
 * lit, so nobody knows who will hold the phone at the boom. `countdown`: the
 * seconds are shown counting down. Display only: a reload unlights it. */
export type TimerDefinition =
  | { version: 1; kind: "fuse"; min: number; max: number; end: string }
  | {
      version: 1;
      kind: "countdown";
      seconds: number;
      end: string;
      /** For timed battle challenges: when true ("hold for 30 seconds"),
       * Won unlocks only once the clock finishes; when omitted ("name 8 in
       * 10 seconds"), Won is also available while the clock is running. */
      hold?: true;
    };
export const RIBBON_TONES = ["pearl", "violet", "crimson"] as const;
export type RibbonTone = (typeof RIBBON_TONES)[number];
/** One stage of a quest's finale: `pick` cards drawn at random from
 * `cardIds` when the game starts (e.g. the Elite Four: 4 of 9). */
export interface QuestStage {
  label: string;
  /** The banner line that sweeps across the table as the stage begins, e.g.
   * "A Legendary appears". Display only; never saved. */
  intro?: string;
  pick: number;
  cardIds: string[];
  /** Pub Crawl: the floor's elites, dealt only through a fork's loud door
   * (never picked, never in `cardIds`). */
  elite?: string[];
  /** The rivals' confrontations (2026-11-15), every rival's: never picked;
   * one of the run's rival's replaces a room when they ambush the party. */
  ambush?: string[];
  /** The Quest 2.0 Phase 3 (2026-11-14): a card dealt at a fixed place
   * among the picks (a region's landmark, fifth). `at` counts from 0; one
   * card of each pool is picked when the game starts. */
  inserts?: { at: number; cardIds: string[] }[];
  /** The Quest 2.0 Phase 6: cards outside the pool; with chance `odds`, one
   * replaces a pick when the game starts. */
  rare?: {
    cardIds: string[];
    odds: number;
    /** Phase 7: the odds on Heroic (`GameConfig.heroic`), when different. */
    heroic?: number;
  };
  /** Resolved when the stage is reached: the first card dealt is one of a
   * group whose deeds the party holds (picked at random among them), its
   * battle `harder` by that much. None held: the pick made at game start,
   * or, with `optional`, the stage leaves the run. */
  variants?: {
    deeds: string[];
    cardIds: string[];
    harder?: number;
    /** The Quest 2.1: used only when no other variant's deeds are held. */
    fallback?: true;
  }[];
  optional?: true;
}
/** A run's place in the finale: one stage, or `oneOf` a set of routes (each
 * a list of stages, such as a floor and its boss), one picked per game. */
export type QuestSlot =
  | QuestStage
  | { oneOf: QuestStage[][] }
  /** The Quest 2.0 Phase 5 (2026-11-14): the table chooses the road. At game
   * start one of the routes is left out (at random) and `card[i]`, the
   * choice for the other two, is dealt; its plaques (`Offer.route`) keep one
   * route and drop the other. */
  | { choose: { card: QuestStage[]; routes: QuestStage[][] } };
/** A pack's game mode: a table-wide meter that, on reaching its goal, deals
 * the finale stages one card at a time between deck cards, and the game ends
 * when the last is put aside. Finale cards are authored with the pack's cards
 * but are in no deck list, so they never enter the shuffle. */
export interface PackQuest {
  /** The mode's name on the setup screen, e.g. "Pokémon League". */
  mode: string;
  /** One short line under the mode's name. */
  summary: string;
  /** The meter's label, e.g. "Badges". */
  label: string;
  goal: number;
  /** The quest's cards are spread through this many draws, so the finale is
   * dealt by then. */
  length: number;
  /** Cards that only play in this mode (not in `cardIds`). */
  cardIds: string[];
  finale: QuestSlot[];
  /** The mode's own mark on the setup screen and meter (single-colour SVG),
   * when it differs from the pack's. */
  mark?: string;
  /** A crawl: the run is the finale stages alone, dealt from the first card
   * (`goal` is 0 and the deck is never dealt), and the table shares
   * `hearts`. Losing them all ends the game. Stage cards may also be in the
   * pack's deck, which plays them as ordinary cards in the plain modes.
   * Retired systems (2026-10-31: powers, knacks, floor rules, the Cup, the
   * Quaff, curses, the Tera Orb) are dropped from saves by `retireSystems`
   * in `persistence.ts`. */
  party?: {
    hearts: number;
    /** The Quest 2.1: the Lucky Coin is flipped when it is used (heads,
     * the reroll is made twice and the better kept). */
    coin?: true;
  };
}
/** A quest's progress in one game. `stages` snapshots each stage's pool and
 * `finale` holds the cards picked at the start, in the order they are dealt.
 * `due` means the goal is met: `finale[step]` is the card in play (or the
 * next one drawn). */
export interface QuestState {
  packId: string;
  label: string;
  goal: number;
  length: number;
  count: number;
  due: boolean;
  stages: {
    label: string;
    pick: number;
    cards: CardDefinition[];
    /** A crawl floor's elites (`QuestStage.elite`); older saves omit it. */
    elite?: CardDefinition[];
    /** The rivals' confrontations (`QuestStage.ambush`). */
    ambush?: CardDefinition[];
    /** Cards dealt at a fixed place (`QuestStage.inserts`); older saves
     * omit it. */
    inserts?: { at: number; cards: CardDefinition[] }[];
    /** The Quest 2.0 Phase 5: which of a road choice's two routes this
     * stage belongs to, until the choice is made. */
    route?: 0 | 1;
    /** Its place in the run as dealt at game start, so stages a choice or
     * a Walk on removed can be put back in order for a replay. */
    at?: number;
    /** Phase 6: the rares, the variants, `optional`, and the extra need
     * the variant dealt brings. */
    rare?: { odds: number; cards: CardDefinition[] };
    variants?: {
      deeds: string[];
      cards: CardDefinition[];
      harder?: number;
      fallback?: true;
    }[];
    optional?: true;
    harder?: number;
  }[];
  /** Stages a road choice or a Walk on removed from the run (Phase 5), kept
   * for a replay. */
  dropped?: QuestState["stages"];
  /** The Quest 2.0 Phase 7: Heroic mode (`GameConfig.heroic`), read by the
   * engine without the config. */
  heroic?: true;
  /** The Quest 2.1: this run's Lucky Coin is flipped (`PackQuest.party.coin`). */
  coin?: true;
  finale: string[];
  step: number;
  /** Battles lost so far. Each was a draw that took no deck position or
   * finale step; older saves omit it. */
  lost?: number;
  /** A crawl's party; absent in other quests. */
  party?: PartyState;
}
export interface PartyState {
  hearts: number;
  max: number;
  /** The satchel, oldest first. */
  loot: Loot[];
  /** Swings landed on the boss in play. */
  hits: number;
  /** Boss swings that landed without felling it: each dealt the boss again
   * without a finale step, like a lost battle. */
  rounds: number;
  /** The hearts ran out; the game ended in defeat. */
  wiped: boolean;
  /** The id of tonight's omen card once it is put aside; older saves and
   * runs without an omen omit it. */
  omen?: string;
  /** How many times tonight's omen has evolved (`evolves`); absent is 0. */
  form?: number;
  /** The cards whose `boon` the party keeps, in the order they came; older
   * saves omit it. */
  boons?: string[];
  /** The card whose `jinx` holds until the floor's boss falls. */
  jinx?: string;
  /** Pulls already won on the push-your-luck card in play (`press`); the
   * roll on the card now is the next. Absent is 0. */
  press?: number;
  /** The draw (`SessionState.discarded`) whose lost drinks were passed on
   * with a `round`, so it is passed once. */
  passed?: number;
  /** The beat of the boss just put aside (`phases`), when it has phases,
   * so Previous Card shows the beat that was played. */
  beat?: number;
  /** Pokémon League (2026-10-25): the Pokémon caught for the team, by card
   * ID, oldest first (at most `TEAM_SIZE`). The Quest's allies (2026-11-14)
   * are kept here too, by the ID of the card that brought them. */
  team?: string[];
  /** The Quest 2.0 Phase 4: dragon lore found, 1 to 3. Each is an edge on
   * one swing at the dragon (its first swings, rolled twice, the better
   * kept). */
  lore?: number;
  /** The Quest 2.0 Phase 6: deeds the run remembers, in the order set. */
  deeds?: string[];
  /** Cards whose hidden result was rolled this run (for the Chronicle). */
  found?: string[];
  /** The ball thrown at the Pokémon on the card in play (2026-10-27): its
   * card ID and the d20 face, kept until the card is put aside so a reload
   * never throws again. */
  throw?: {
    id: string;
    face: number;
    master?: true;
    /** A Great or Ultra Ball (2026-11-01): its bonus lowers the need. */
    ball?: "great" | "ultra";
  };
  /** The caught Pokémon sent into the d20 battle face up (2026-10-31,
   * owner: "power groups", a Nuzlocke): its card ID, still on the team. Its
   * bonus (`assistBonus`) joins the roll; cleared when the card is put
   * aside. */
  assist?: string;
  /** The caught Pokémon that fainted on the card just put aside (lost with
   * it sent in): off the team for good. News until the next put-aside. */
  fainted?: string;
  /** The dragon battle in play (`lairFight`, The Quest 2.0): this round's
   * move (an index into the calm or the enraged list), whether this round
   * is the enrage contest, whether the dragon is enraged, the swings made
   * so far, and the round just put aside for Previous Card. When the
   * dragon falls or the party wipes, `prev` is that last round. */
  /** The run's rival (2026-11-15), once introduced: who, what they hold
   * (oldest first), the confrontations won and lost, how they cut in on
   * the card in play (`meddle`: its d20 is rolled twice and the worse
   * kept; `snipe`: the item it gives goes to them), how many of each
   * uninvited appearance there have been, the draw they last showed up
   * on, and what changed hands on the card just put aside (news). */
  rival?: {
    who: string;
    took: Loot[];
    won: number;
    lost: number;
    cut?: RivalCut;
    /** Uninvited appearances of each kind, and the cuts the party paid
     * off (`paid`, Rivals Phase 2). */
    cuts?: Partial<Record<RivalVerb | "paid", number>>;
    seen?: number;
    /** What changed hands on the card just put aside: taken onto their
     * ledger, handed back, given away for good (a hand-off, or what they
     * fled with), and an ally they poached (its card ID). */
    news?: {
      took?: Loot[];
      back?: Loot[];
      gone?: Loot[];
      poached?: string;
      /** Rivals Phase 3: the joined rival who left the team (card ID). */
      left?: string;
      /** Rivals Phase 4: they turned on the party, or went in first. */
      turned?: true;
      first?: true;
    };
    /** Rivals Phase 3: Chuck's coin at the door (2 heads, 1 tails). */
    joinFace?: 1 | 2;
    /** Rivals Phase 3: Gary's Whistle blown since the last region boss. */
    hushed?: true;
    /** Rivals Phase 4: the dragon swing (0, 1 or 2) a joined rival turns
     * on, decided when they joined; and that they turned. */
    turnsAt?: number;
    turned?: true;
    /** Rivals Phase 4: swings the party lost in their duel (two, and they
     * go into the lair first). */
    duelLost?: number;
    /** Rivals Phase 2: the Do-Over spent on the card in play (the roll
     * after it stands). */
    redone?: true;
    /** Do-Overs made, all run. */
    redos?: number;
    /** Allies they poached, by card ID. */
    poached?: string[];
    /** The duel's tricks already played: their Lucky Coin's Do-Over, their
     * potion's heal, and whether the first swing has been swung (their
     * Smoke Bomb works only on it). */
    arsenal?: { coin?: true; draught?: true; swung?: true };
  };
  /** The Quest 2.1: a coin just flipped off a card (2 heads, 1 tails): a
   * Lucky Coin (`luck`: heads gives this card's reroll the edge) or a road
   * card's "Flip for it" (`road`: news until the next put-aside). */
  coin?: { face: 1 | 2; for: "luck" | "road" | "join" };
  duel?: {
    move: number;
    swings: number;
    contest?: true;
    enraged?: true;
    /** The Quest 2.1: a won contest that would have broken the last scale
     * left it instead; this round's swing is rolled twice, the better
     * kept. */
    staggered?: true;
    /** Rivals Phase 4: a joined Dame Queefington turned and sang the
     * dragon's song this round: its swing is 2 harder. */
    sung?: true;
    prev?: { move: number; enraged?: true } | "contest";
  };
}
export interface PackDefinition {
  version: 1;
  id: string;
  title: string;
  description: string;
  cardIds: string[];
  artwork?: string;
  /** One single-colour silhouette; the app tints it wherever it appears. */
  logo?: string;
  quest?: PackQuest;
  /** Last Call (2026-11-23): cards a Standard game may end on. A finite
   * plain game draws one from every selected pack's pool as its last card.
   * Each card carries `lastCall: true` and is in no deck. */
  lastCall?: string[];
  /** Callbacks (2026-11-24): the pack's sequel cards, dealt only after the
   * card that plants them (`CardDefinition.sequel`). In no deck. */
  planted?: string[];
}
/** Lightweight quest metadata kept in the initial bundle (Setup, HUD,
 * StageBanner) while full `PackDefinition` card-ID tables load lazily. */
export interface PackQuestSummary {
  mode: string;
  summary: string;
  mark?: string;
  label: string;
  goal: number;
  length: number;
  cardCount: number;
  party?: PackQuest["party"];
  stageIntros?: Record<string, string>;
  routeLength: number;
}
/** Lightweight pack metadata kept in the initial bundle (`pack-summaries.generated.ts`). */
export interface PackSummary {
  version: 1;
  id: string;
  title: string;
  description: string;
  artwork?: string;
  logo?: string;
  cardCount: number;
  /** Additional card-ID prefixes belonging to this pack besides `${id}.`. */
  prefixes?: string[];
  quest?: PackQuestSummary;
}
export interface GameConfig {
  version: 1;
  packIds: string[];
  limit: number | null;
  /** A quest mode: the id of the selected pack whose quest runs the game.
   * The game has no card limit; it ends on the quest's finale. */
  quest?: string;
  /** The Quest 2.0 Phase 7: Heroic mode (a quest only): 2 fewer hearts, a
   * dragon with one more scale, region fights a point harder, and the
   * dragon enraged from its first round. */
  heroic?: true;
}
export interface SessionState {
  version: 2;
  roll: DiceRoll | null;
  previousRoll: DiceRoll | null;
  config: GameConfig;
  cards: CardDefinition[];
  order: string[];
  position: number;
  cycle: number;
  discarded: number;
  phase: "hidden" | "revealed" | "complete";
  previousId: string | null;
  /** Present only in a quest mode; older saves omit it. */
  quest?: QuestState;
  /** Dealer's Choice (2026-11-24): pulls already won and ridden on, on the
   * pot card in play (`CardDefinition.pot`). Plain modes only; cleared
   * when the card is put aside. Older saves omit it. */
  press?: number;
}
