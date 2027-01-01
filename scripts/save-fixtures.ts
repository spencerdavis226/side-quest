// Freeze real saved games as test fixtures (`tests/fixtures/saves/`).
//
// Each fixture is a session exactly as the app saves it, captured from a
// seeded game played through the real engine: the first state that matches
// its situation (a roll in flight, a starter evolved, a boss mid-fight, a
// wiped party...). `tests/save-fixtures-*.test.ts` requires every fixture ever
// written to keep loading, so a change to save checks or card rules that
// would turn a game in progress into "This save lost its place" fails the
// tests instead of reaching a phone.
//
// Files are named `<date>-<situation>.json` and never rewritten: this script
// skips a name that already exists. Run it (`npm run fixtures:saves`) when a
// change touches what a save holds or how it is checked, and commit the new
// files beside the old ones.
import { existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { cards, packs } from "../src/content/catalog";
import {
  canSendIn,
  partyTeam,
  advance,
  awaitingCatch,
  ballad,
  awaitingChoice,
  cardMatchup,
  createSession,
  currentCard,
  isBossCard,
  awaitingSpoils,
  partyBoons,
  replaces,
  rivalProfile,
  thrownBall,
  awaitingRedo,
  awaitingInvoice,
  awaitingPress,
} from "../src/game/engine";
import { nextMove, seeded } from "./table-play";
import { parseSession } from "../src/app/persistence";
import type { GameConfig, SessionState } from "../src/game/types";

const DIR = "tests/fixtures/saves";
const date = process.argv[2] ?? new Date().toISOString().slice(0, 10);
// `npm run fixtures:saves <date> <name>` writes only the situation <name>.
const only = process.argv[3];

/** Every state a seeded game passes through, as the app would save it. */
function* play(config: GameConfig, seed: number) {
  const random = seeded(seed);
  // Rivals Phase 6: a run started with the Chronicle's memory of every
  // rival (they come back for more).
  let s = createSession(
    config,
    cards,
    packs,
    random,
    new Set(),
    config === remembered ? REMEMBERED : {},
  );
  yield s;
  for (let guard = 0; guard < 3000 && s.phase !== "complete"; guard++) {
    s = nextMove(s, random);
    yield s;
  }
}

const config = (
  packIds: string[],
  limit: number | null,
  quest?: string,
): GameConfig => ({ version: 1, packIds, limit, ...(quest ? { quest } : {}) });
const standard = config(["core"], 50);
/** Standard with the 2026-11-23 packs: Last Call from three pools. */
const standardMix = config(["core", "vip", "never"], 50);
const plain = config(["core", "vip", "likely"], null);
/** 2026-11-24: callbacks and pots in a Standard game. */
const callbacks = config(["core", "outbreak"], 50);
const pots = config(["dealer", "minds"], 50);
const secrets = config(["core", "secrets"], null);
const league = config(["pokemon"], null, "pokemon");
const crawl = config(["dungeon"], null, "dungeon");
/** The Quest, as a table whose Chronicle has met every rival. */
const remembered = config(["dungeon"], null, "dungeon");
const REMEMBERED = {
  met: ["chad", "fingerbang", "sensei", "chuck", "gary", "queef", "nocap"],
};

/** A situation, read from a state and the one before it. */
type Find = (s: SessionState, prev?: SessionState) => boolean;
const party = (s: SessionState) => s.quest!.party!;
const situations: [string, GameConfig, Find][] = [
  ["standard-mid", standard, (s) => s.discarded >= 12 && s.phase === "hidden"],
  ["standard-roll-in-flight", standard, (s) => !!s.roll && !s.roll.returned],
  [
    "standard-roll-on-card",
    standard,
    (s) => !!s.roll?.returned && s.discarded >= 5,
  ],
  ["standard-complete", standard, (s) => s.phase === "complete"],
  // Last Call (2026-11-23): the closer face up, then the game it ended.
  [
    "standard-last-call",
    standardMix,
    (s) => s.phase === "revealed" && !!currentCard(s).lastCall,
  ],
  ["standard-last-call-complete", standardMix, (s) => s.phase === "complete"],
  [
    "standard-last-call-coin",
    standardMix,
    (s) =>
      !!s.roll?.returned &&
      currentCard(s).dice?.sides === 2 &&
      !!currentCard(s).lastCall,
  ],
  // Callbacks (2026-11-24): a sequel face up, and a reshuffled deck that
  // planted them again.
  [
    "standard-callback-dealt",
    callbacks,
    (s) => s.phase === "revealed" && !!currentCard(s).planted,
  ],
  [
    "infinite-callbacks-second-round",
    config(["outbreak"], null),
    (s) => s.cycle >= 1 && s.phase === "hidden",
  ],
  // Dealer's Choice (2026-11-24): a pot won and waiting, then ridden on.
  ["standard-pot-waiting", pots, (s) => awaitingPress(s)],
  ["standard-pot-riding", pots, (s) => (s.press ?? 0) >= 1 && !s.roll],
  [
    "infinite-second-round",
    plain,
    (s) => s.cycle >= 1 && s.phase === "revealed",
  ],
  ["infinite-choice-waiting", plain, (s) => awaitingChoice(s)],
  // Sub-decks (2026-12-05): a Standard game whose cards carry `deck`,
  // part way through.
  [
    "standard-sub-decks-mid",
    config(["core", "secrets"], 50),
    (s) => s.discarded >= 10 && s.phase === "hidden",
  ],
  [
    "secrets-timed-card",
    secrets,
    (s) => s.phase === "revealed" && !!currentCard(s).timer,
  ],
  [
    "secrets-secret-card",
    secrets,
    (s) => s.phase === "revealed" && !!currentCard(s).secret,
  ],
  [
    "league-starter-chosen",
    league,
    (s) => !!party(s).omen && s.phase === "hidden",
  ],
  ["league-evolved", league, (s) => (party(s).form ?? 0) >= 1],
  [
    "league-gym-mid-fight",
    league,
    (s) => party(s).hits > 0 && isBossCard(currentCard(s)),
  ],
  [
    "league-bag-of-two",
    league,
    (s) => party(s).loot.length >= 2 && s.phase === "hidden",
  ],
  [
    "league-hall-of-fame",
    league,
    (s) => s.phase === "complete" && !party(s).wiped,
  ],
  // Type matchups (2026-10-25): a fight rolled twice, both ways.
  [
    "league-roll-with-advantage",
    league,
    (s) => s.roll?.edge === "advantage" && !s.roll.returned,
  ],
  [
    "league-roll-with-disadvantage",
    league,
    (s) => s.roll?.edge === "disadvantage" && s.roll.returned,
  ],
  // Strikes (2026-10-25): a fight with no roll, face up, each way the
  // matchup can go.
  ...(["advantage", "disadvantage", "even"] as const).map(
    (edge): [string, GameConfig, Find] => [
      `league-strike-${edge}`,
      league,
      (s) =>
        s.phase === "revealed" &&
        !!currentCard(s).strike &&
        (cardMatchup(s.quest, currentCard(s))?.edge ?? "even") === edge,
    ],
  ),
  [
    "crawl-boons-and-jinx",
    crawl,
    (s) => (party(s).boons?.length ?? 0) >= 2 && !!party(s).jinx,
  ],
  // Systems new runs no longer reach keep their earlier fixtures, which
  // must keep loading: the Quaff and curses (2026-10-25); powers, knacks,
  // floor rules, the Cup, the Tera Orb and forked levels (2026-10-31).
  ["crawl-pressing-luck", crawl, (s) => (party(s).press ?? 0) >= 1],
  [
    "crawl-boss-mid-fight",
    crawl,
    (s) => party(s).hits > 0 && isBossCard(currentCard(s)),
  ],

  // A class at its last level (one line since 2026-10-31). The
  // Quarter-Zips on the stairs keep their 2026-10-25 fixture; the rival
  // (2026-11-15) replaced them.
  ["crawl-last-level", crawl, (s) => (party(s).form ?? 0) >= 2],
  // Equipment (2026-10-25): gear worn in two slots, and spoils waiting that
  // would replace a piece.
  [
    "crawl-gear-worn",
    crawl,
    (s) =>
      s.phase === "hidden" &&
      new Set(partyBoons(s.quest).flatMap((b) => b.boon.slot ?? [])).size >= 2,
  ],
  // A class's starting gear, worn (2026-10-25).
  [
    "crawl-starting-gear",
    crawl,
    (s) =>
      s.phase === "hidden" &&
      (party(s).boons ?? []).some((k) => k.endsWith("#k")),
  ],
  [
    "crawl-spoils-would-replace",
    crawl,
    (s) =>
      awaitingSpoils(s) &&
      currentCard(s).spoils!.some((b) => replaces(s.quest, b).length > 0),
  ],
  // The 2026-10-25 overhaul: a boss on a later beat, as a duel, and as the
  // beat Previous Card shows; the League's catch and a Champion's ace.
  [
    "league-timed-battle",
    league,
    (s) =>
      s.phase === "revealed" &&
      !!currentCard(s).battle &&
      !currentCard(s).dice &&
      !!currentCard(s).timer,
  ],
  [
    "crawl-timed-trial",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      !!currentCard(s).battle &&
      !currentCard(s).dice &&
      !!currentCard(s).timer,
  ],
  [
    "crawl-boss-duel-beat",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      party(s).hits > 0 &&
      !!currentCard(s).phases &&
      !currentCard(s).dice,
  ],
  [
    "crawl-boss-beat-behind",
    crawl,
    (s) => party(s).beat !== undefined && s.phase === "hidden",
  ],
  // Realms (2026-11-03): ranks from bosses, the summons, the side quest.
  ["realms-third-rank", crawl, (s) => (party(s).form ?? 0) >= 3],
  [
    "realms-summons-face-up",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).id.startsWith("dungeon.summons-"),
  ],
  [
    "realms-side-quest-walked-on",
    crawl,
    (s) => {
      const stages = s.quest!.stages;
      const at = stages.findIndex((st) => st.label === "A Side Quest");
      return (
        at >= 0 &&
        s.quest!.step > at &&
        !stages[at + 1].cards.some((c) => / · Guard$/.test(c.ribbon ?? ""))
      );
    },
  ],
  // The dragon battle (The Quest 2.0 Phase 2, 2026-11-13): a round's move,
  // the enrage contest, an enraged round's roll on the card, and the kill.
  [
    "realms-lair-first-round",
    crawl,
    (s) =>
      s.phase === "hidden" &&
      party(s).duel?.swings === 0 &&
      !party(s).duel?.contest,
  ],
  [
    "realms-lair-contest",
    crawl,
    (s) => s.phase === "revealed" && !!party(s).duel?.contest,
  ],
  [
    "realms-lair-enraged-roll-on-card",
    crawl,
    (s) =>
      s.phase === "revealed" && !!party(s).duel?.enraged && !!s.roll?.returned,
  ],
  [
    "realms-lair-won",
    crawl,
    (s) => s.phase === "complete" && !!party(s).duel && !party(s).wiped,
  ],
  // Landmarks and plaques that do more (The Quest 2.0 Phase 3,
  // 2026-11-14): a landmark face up, gear kept from a plaque ("#o<index>"),
  // a curse laid by one, and a run ended with its ballad, won and wiped.
  [
    "realms-landmark-face-up",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).id.startsWith("dungeon.landmark-"),
  ],
  [
    "realms-plaque-gear",
    crawl,
    (s) => !!party(s).boons?.some((k) => k.includes("#o")),
  ],
  [
    "realms-plaque-curse",
    crawl,
    (s) => !!party(s).jinx?.startsWith("dungeon.landmark-"),
  ],
  [
    "realms-ballad-won",
    crawl,
    (s) => s.phase === "complete" && !party(s).wiped && ballad(s).length > 0,
  ],
  [
    "realms-ballad-wiped-at-lair",
    crawl,
    (s) =>
      party(s).wiped &&
      !!s.quest!.stages.some((st) =>
        st.cards.some((c) => c.id === s.previousId && c.lairFight),
      ),
  ],
  // Lore and allies (The Quest 2.0 Phase 4, 2026-11-14): an ally held, one
  // sent in face up, one fallen in a fight, a last stand, and a swing at the
  // dragon rolled twice for its lore.
  [
    "realms-ally-held",
    crawl,
    (s) => s.phase === "hidden" && partyTeam(s.quest).some((m) => !!m.ally),
  ],
  [
    "realms-ally-sent-in",
    crawl,
    (s) => !!party(s).assist && s.phase === "revealed",
  ],
  [
    "realms-ally-fell",
    crawl,
    (s, prev) =>
      !!party(s).fainted && !!prev && party(prev).assist === party(s).fainted,
  ],
  [
    "realms-last-stand",
    crawl,
    (s, prev) =>
      !!party(s).fainted &&
      !!prev &&
      party(prev).assist !== party(s).fainted &&
      party(s).hearts === 1,
  ],
  [
    "realms-lore-edge",
    crawl,
    (s) =>
      (party(s).lore ?? 0) > 0 &&
      s.roll?.edge === "advantage" &&
      !!currentCard(s).lairFight,
  ],
  // The road (The Quest 2.0 Phase 5): a road choice face up with both
  // roads in the run, and a run after the choice (the other road dropped).
  [
    "realms-road-choice-waiting",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      !!currentCard(s).offers?.some((o) => o.route !== undefined),
  ],
  [
    "realms-road-chosen",
    crawl,
    (s) => s.phase === "hidden" && (s.quest!.dropped?.length ?? 0) >= 2,
  ],
  // Rare things (The Quest 2.0 Phase 6): a rare face up, a hidden result
  // found, a deed held, an echo dealt, and the Lair's Door made harder by
  // the Company's record.
  [
    "realms-rare-in-play",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      s.quest!.stages.some((st) =>
        st.rare?.cards.some((c) => c.id === currentCard(s).id),
      ),
  ],
  [
    "realms-hidden-result",
    crawl,
    (s) => (party(s).found?.length ?? 0) > 0 && s.phase === "hidden",
  ],
  [
    "realms-deed-held",
    crawl,
    (s) => (party(s).deeds?.length ?? 0) >= 2 && s.phase === "hidden",
  ],
  [
    "realms-echo-dealt",
    crawl,
    (s) => s.phase === "revealed" && currentCard(s).ribbon === "An Echo",
  ],
  // Heroic mode (The Quest 2.0 Phase 7): a run past its first region.
  [
    "realms-heroic-mid",
    { ...crawl, heroic: true },
    (s) =>
      s.phase === "revealed" &&
      s.quest!.step > 16 &&
      party(s).hearts < party(s).max,
  ],
  // The Quest 2.1: the enrage contest on a coin (flipped, on the card), a
  // Lucky Coin just
  // flipped, a road taken by the coin, a dragon six scales down, a Realms
  // fight settled by a coin, and a plain game's coin card.
  [
    "realms-contest-coin",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      !!party(s).duel?.contest &&
      currentCard(s).dice?.sides === 2 &&
      !!s.roll?.returned,
  ],
  [
    "realms-lucky-coin-flip",
    crawl,
    (s) => party(s).coin?.for === "luck" && !s.roll,
  ],
  [
    "realms-lucky-coin-rerolled",
    crawl,
    (s) => party(s).coin?.for === "luck" && !!s.roll?.returned,
  ],
  ["realms-road-flipped", crawl, (s) => party(s).coin?.for === "road"],
  [
    "realms-dragon-six-down",
    crawl,
    (s) => s.phase === "revealed" && !!party(s).duel && party(s).hits >= 6,
  ],
  [
    "realms-coin-fight",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).dice?.sides === 2 &&
      !party(s).duel &&
      !!s.roll?.returned,
  ],
  [
    "core-coin-flipped",
    standard,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).dice?.sides === 2 &&
      !!s.roll?.returned,
  ],
  [
    "league-catch-beat",
    league,
    (s) =>
      s.phase === "revealed" &&
      party(s).hits > 0 &&
      currentCard(s).id.startsWith("pokemon.legendary-"),
  ],
  [
    "league-champion-ace",
    league,
    (s) =>
      party(s).hits >= 2 &&
      currentCard(s).id.startsWith("pokemon.league-champion-"),
  ],
  // The League's team and gym aces (2026-10-25).
  ["league-catch-waiting", league, (s) => awaitingCatch(s)],
  [
    "league-team-caught",
    league,
    (s) => (party(s).team?.length ?? 0) >= 2 && s.phase === "hidden",
  ],
  // The ball thrown at a Pokémon (2026-10-27): the result is on the card
  // until it is put aside, caught or fled.
  [
    "league-ball-caught",
    league,
    (s) => !!party(s).throw && thrownBall(s)?.caught === true,
  ],
  [
    "league-ball-fled",
    league,
    (s) => !!party(s).throw && thrownBall(s)?.caught === false,
  ],
  // A caught Pokémon waiting to be used on a battle its type beats
  // (2026-10-26; `league-teammate-sent` can no longer be saved).
  [
    "league-caught-usable",
    league,
    (s) => partyTeam(s.quest).some((m) => canSendIn(s, m.id)),
  ],
  // A caught Pokémon sent into a d20 fight, before the roll, and one that
  // fainted when its fight was lost (2026-10-31, a Nuzlocke).
  ["league-teammate-assist", league, (s) => !!party(s).assist && !s.roll],
  ["league-teammate-fainted", league, (s) => !!party(s).fainted],
  [
    "league-gym-ace",
    league,
    (s) =>
      s.phase === "revealed" &&
      party(s).hits > 0 &&
      currentCard(s).id.startsWith("pokemon.gym-"),
  ],
  // The Master Ball, the Togepi egg and caught Legendaries (2026-11-01).
  [
    "league-master-in-bag",
    league,
    (s) => party(s).loot.includes("master") && s.phase === "hidden",
  ],
  ["league-master-thrown", league, (s) => !!party(s).throw?.master],
  ["league-great-ball-thrown", league, (s) => !!party(s).throw?.ball],
  [
    "league-togepi-hatched",
    league,
    (s) => !!party(s).team?.includes("pokemon.route-mystery-egg"),
  ],
  [
    "league-legendary-caught",
    league,
    (s) => !!party(s).team?.some((id) => id.startsWith("pokemon.legendary-")),
  ],
  // The rival (2026-11-15): just met with something taken, cutting in on
  // a fight and on a find, standing in a room's place, an item handed
  // back, at the door, taken in, walked out with the satchel, and the duel
  // mid-fight and won.
  [
    "realms-rival-met",
    crawl,
    (s) => !!party(s).rival?.news?.took && party(s).rival!.won === 0,
  ],
  [
    "realms-rival-meddling",
    crawl,
    (s) => party(s).rival?.cut === "meddle" && s.phase === "revealed",
  ],
  [
    "realms-rival-meddled-roll",
    crawl,
    (s) => party(s).rival?.cut === "meddle" && !!s.roll?.returned,
  ],
  [
    "realms-rival-sniping",
    crawl,
    (s) => party(s).rival?.cut === "snipe" && s.phase === "hidden",
  ],
  [
    "realms-rival-ambush",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      !!currentCard(s).rival &&
      (party(s).rival?.cuts?.ambush ?? 0) > 0 &&
      !currentCard(s).hits &&
      !!currentCard(s).battle,
  ],
  ["realms-rival-handed-back", crawl, (s) => !!party(s).rival?.news?.back],
  [
    "realms-rival-at-the-door",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      !!currentCard(s).rival &&
      !!currentCard(s).offers,
  ],
  [
    "realms-rival-joined",
    crawl,
    (s) =>
      !!party(s).team?.some((id) => /rival-.*-door$/.test(id)) &&
      s.phase === "revealed",
  ],
  [
    "realms-rival-duel",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      /rival-.*-duel$/.test(currentCard(s).id) &&
      party(s).hits > 0,
  ],
  [
    "realms-rival-beaten",
    crawl,
    (s) =>
      !!party(s).deeds?.includes("rival-beaten") &&
      party(s).hits === 0 &&
      s.phase === "hidden",
  ],
  // Rivals Phase 1 (2026-11-15): a profile with its own lines, just after a
  // lost meeting that cost an item.
  [
    "realms-rival-voiced",
    crawl,
    (s) =>
      !!rivalProfile(s.quest)?.profile.lines &&
      !!party(s).rival?.news?.took &&
      party(s).rival!.lost > 0,
  ],
  // Rivals Phase 2 (2026-11-15): a Do-Over waiting and spent, a cut paid
  // off, a swipe just landed, a poach on the card, and the duel with a
  // trick of theirs played. A squat, an invoice and a curse come with the
  // rivals who use them (Phase 3).
  ["realms-rival-redo-waiting", crawl, (s) => awaitingRedo(s)],
  ["realms-rival-redone", crawl, (s) => !!party(s).rival?.redone],
  [
    "realms-rival-paid-off",
    crawl,
    (s) => (party(s).rival?.cuts?.paid ?? 0) > 0 && s.phase === "revealed",
  ],
  [
    "realms-rival-swipe",
    crawl,
    (s, prev) =>
      !!prev &&
      party(prev).rival?.cut === "swipe" &&
      !!party(s).rival?.news?.took,
  ],
  [
    "realms-rival-poach-waiting",
    crawl,
    (s) => party(s).rival?.cut === "poach" && s.phase === "revealed",
  ],
  [
    "realms-rival-duel-arsenal",
    crawl,
    (s) =>
      s.phase !== "complete" &&
      !!party(s).rival?.arsenal &&
      /rival-.*-duel$/.test(currentCard(s).id),
  ],
  // Rivals Phase 3 (2026-11-15): Chuck joined on heads and on tails,
  // Gary settled and his audit under way, Dame Queefington's curse laid,
  // and the three cuts Phase 2 could not reach (a squat, an invoice
  // waiting, a curse laid as the card went).
  [
    "realms-rival-chuck-joined-heads",
    crawl,
    (s) => party(s).rival?.joinFace === 2 && s.phase === "hidden",
  ],
  [
    "realms-rival-chuck-joined-tails",
    crawl,
    (s) => party(s).rival?.joinFace === 1 && s.phase === "hidden",
  ],
  [
    "realms-rival-gary-settled",
    crawl,
    (s) => !!party(s).deeds?.includes("rival-settled") && s.phase === "hidden",
  ],
  [
    "realms-rival-gary-audit",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).id === "dungeon.rival-gary-duel" &&
      party(s).hits > 0,
  ],
  [
    "realms-rival-queef-jinx",
    crawl,
    (s) =>
      !!party(s).jinx?.startsWith("dungeon.rival-queef-") &&
      s.phase === "hidden",
  ],
  // Lord Nocap the Mid (2026-11-16): his curse laid, a Do-Over waiting,
  // and the collab joined at the door.
  [
    "realms-rival-nocap-jinx",
    crawl,
    (s) =>
      !!party(s).jinx?.startsWith("dungeon.rival-nocap-") &&
      s.phase === "hidden",
  ],
  [
    "realms-rival-nocap-redo",
    crawl,
    (s) => party(s).rival?.who === "nocap" && awaitingRedo(s),
  ],
  [
    "realms-rival-nocap-collab",
    crawl,
    (s) =>
      party(s).rival?.who === "nocap" &&
      !!party(s).team?.includes("dungeon.rival-nocap-door") &&
      s.phase === "hidden",
  ],
  [
    "realms-rival-squat",
    crawl,
    (s) => party(s).rival?.cut === "squat" && s.phase === "revealed",
  ],
  ["realms-rival-invoice-waiting", crawl, (s) => awaitingInvoice(s)],
  [
    "realms-rival-curse-laid",
    crawl,
    (s, prev) =>
      !!prev &&
      party(prev).rival?.cut === "curse" &&
      prev.discarded !== s.discarded &&
      !!party(s).jinx,
  ],
  // Rivals Phase 4 (2026-11-15): a betrayal decided and played, Sir
  // Chad's credit, Sensei pinned and saved, Dame Queefington's ballad, and
  // a rival gone into the lair first.
  [
    "realms-rival-turns-at-saved",
    crawl,
    (s) =>
      party(s).rival?.turnsAt !== undefined &&
      !party(s).rival?.turned &&
      s.phase === "hidden",
  ],
  ["realms-rival-turned", crawl, (s) => !!party(s).rival?.news?.turned],
  [
    "realms-rival-chad-credit",
    crawl,
    (s) =>
      s.phase === "complete" &&
      !party(s).wiped &&
      party(s).rival?.who === "chad" &&
      !!party(s).team?.includes("dungeon.rival-chad-door"),
  ],
  [
    "realms-rival-sensei-pinned",
    crawl,
    (s) =>
      s.phase === "revealed" &&
      currentCard(s).id === "dungeon.rival-sensei-pinned",
  ],
  [
    "realms-rival-sensei-saved",
    crawl,
    (s) => !!party(s).team?.includes("dungeon.rival-sensei-pinned"),
  ],
  [
    "realms-rival-ballad-queef",
    crawl,
    (s) => s.phase === "complete" && party(s).rival?.who === "queef",
  ],
  [
    "realms-rival-went-in-first",
    crawl,
    (s) => !!party(s).rival?.news?.first && s.phase === "hidden",
  ],
  // Rivals Phase 6 (2026-11-15): a rival met before, back for more.
  [
    "realms-rival-back",
    remembered,
    (s) =>
      s.phase === "hidden" &&
      !!party(s).deeds?.some((d) => d.startsWith("nemesis-")) &&
      !!party(s).rival,
  ],
  ["crawl-wiped", crawl, (s) => party(s).wiped],
  ["crawl-survived", crawl, (s) => s.phase === "complete" && !party(s).wiped],
];

function find(config: GameConfig, match: Find) {
  for (let seed = 1; seed <= 400; seed++) {
    let prev: SessionState | undefined;
    for (const s of play(config, seed)) {
      if (match(s, prev)) return s;
      prev = s;
    }
  }
  throw Error("No seeded game reached this situation");
}

/** A version-1 save from before dice: Core's plain cards, mid-game. */
function legacy() {
  const core = packs.find((p) => p.id === "core")!;
  const plainCards = cards.filter(
    (c) => core.cardIds.includes(c.id) && !c.dice,
  );
  let s = createSession(
    config(["core"], 40),
    plainCards,
    [{ ...core, cardIds: plainCards.map((c) => c.id) }],
    seeded(7),
  );
  for (let i = 0; i < 15; i++) s = advance(s, seeded(i + 1));
  const { roll: _roll, previousRoll: _previous, ...rest } = s;
  return { ...rest, version: 1 };
}

/** A save from before 2026-10-24, when House and Cabin weekend were packs of
 * their own: its config names them, and no pack of that name exists now. */
function retiredPacks() {
  const s = find(standard, (s) => s.discarded >= 12 && s.phase === "hidden");
  return { ...s, config: { ...s.config, packIds: ["house", "cabin"] } };
}

mkdirSync(DIR, { recursive: true });
const write = (name: string, session: unknown) => {
  if (only && name !== only) return;
  const file = join(DIR, `${date}-${name}.json`);
  if (existsSync(file)) return console.log(`kept   ${file}`);
  // Only a save the app loads today is worth freezing.
  parseSession(JSON.stringify(session));
  writeFileSync(file, JSON.stringify(session) + "\n");
  console.log(`wrote  ${file}`);
};
for (const [name, cfg, match] of situations)
  if (!only || name === only) write(name, find(cfg, match));
write("retired-house-and-cabin-packs", retiredPacks());
write("legacy-v1", legacy());
