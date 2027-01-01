import type { CardDefinition, Phase, TimerDefinition } from "../../game/types";
import { clock, hold } from "../author";
import { d20, moves, pair, type Roll } from "./shared";

// Boss phases (2026-10-25): a boss's later beats, so a fight dealt again is
// a different fight. Each card's own d20 opens it; each hit landed moves it
// to the next beat here, and the felling swing plays the last. A beat is a
// duel (a table contest, settled with Won and Lost) or another roll at the
// boss's own odds. Floor bosses, the hidden room's keepers and closing time
// have two beats; Last Call has three. Applied by card ID before the
// naturals pass, so every d20 here doubles on a 20 and a 1.

type Beat = (need: number) => Phase;
/** A solo binary contest: settled with Won or Lost (optionally timed). */
const duel =
  (rules: string, timer?: TimerDefinition): Beat =>
  () => ({ rules, ...(timer ? { timer } : {}) });
/** Another roll at the boss's odds. */
const roll =
  (rules: string, fight: Roll): Beat =>
  (need) => ({ rules, dice: fight(need) });
const d20At =
  (lose: string, win: string, extra?: { crit?: string; fumble?: string }) =>
  (need: number) =>
    d20(need, lose, win, extra);

const beats: Readonly<Record<string, Beat[]>> = {
  // The King's Road (was the Cellar).
  "bridge-troll": [
    duel(
      "He climbs back up, loincloth gone. Drink 3 on one foot, eyes shut. Touch down: drink 3.",
    ),
  ],
  "robber-baron": [
    duel(
      "His tax audit: count up by sevens from 7 to 70 in 15 seconds. Slip: drink 3.",
      clock(15, "Time! Hit 70 cleanly? Safe. Slipped or timed out? Drink 3."),
    ),
  ],
  ogre: [
    roll(
      "He swings a tree at you. It might be his dick. Roll 2d6.",
      pair(
        "The tree connects. Drink 4.",
        "You duck it. Give 4.",
        "He hits himself with it. Give 6.",
      ),
    ),
  ],
  "great-boar": [
    roll(
      "It turns and charges again, tusks first. Roll d6.",
      moves(
        ["Trampled. Drink 4.", "Tusked. Drink 3."],
        [
          "You dodge. Give 3.",
          "You grab a tusk and hang on. Give 3.",
          "It runs into a tree. Give 4.",
          "You ride it. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  "headless-rider": [
    duel(
      "He rides back. Eyes shut, spell 'headless' backwards, no restarts. Misspell: drink 3.",
    ),
  ],
  // The Old Forest (was the Wine Cellar).
  "wolf-king": [
    duel(
      "He locks onto your eyes. Don't blink for 20 seconds. Blink early: drink 3.",
      hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 3."),
    ),
  ],
  "faerie-queen": [
    duel(
      "Say 5 real words that rhyme with 'crown' in 10 seconds. Fall short: drink 3.",
      clock(10, "Time! Hit 5 real rhymes? Safe. Fell short? Drink 3."),
    ),
  ],
  "old-bear": [
    roll(
      "He sniffs your crotch for honey. Roll 2d6 to prove you have none.",
      pair("He finds some. Don't ask where. Drink 4.", "Empty-handed. Give 4."),
    ),
  ],
  "green-knight": [
    duel(
      "Take his blow: hold a wall-sit, thighs parallel, for 25 seconds. Drop: drink 3.",
      hold(25, "Time! Held the wall-sit? Safe. Dropped early? Drink 3."),
    ),
  ],
  "hungry-wood": [
    roll(
      "The roots grab for you. Roll d6.",
      moves(
        ["They drag you under. Drink 4.", "They grab your foot. Drink 3."],
        [
          "You jump them. Give 3.",
          "You stamp on one. Give 3.",
          "They tangle each other up. Give 4.",
          "You ride a root out. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  // The Marsh (was the Brewery).
  "bog-hydra": [
    duel(
      "Out-bellow the heads: hold one note for 12 seconds, no breath. Break: drink 3.",
      hold(12, "Time! Held all 12 seconds? Safe. Broke early? Drink 3."),
    ),
  ],
  "frog-king": [
    duel(
      "Hop for his court: do 15 squats in 20 seconds. Fall short: drink 3.",
      clock(20, "Time! Hit 15 squats? Safe. Fell short? Drink 3."),
    ),
  ],
  "drowned-lich": [
    duel(
      "Say the alphabet backwards from Z to P in 10 seconds. Slip: drink 3.",
      clock(10, "Time! Hit P cleanly? Safe. Slipped or timed out? Drink 3."),
    ),
  ],
  "marsh-serpent": [
    roll(
      "It thrashes, coils everywhere. Roll 2d6 to break free.",
      pair(
        "Squeezed. Drink 4.",
        "You slip loose. Give 4.",
        "You tie it to a tree. Give 6.",
      ),
    ),
  ],
  "baron-of-the-bog": [
    roll(
      "He offers you a job at the manor. Roll d6 to negotiate.",
      moves(
        ["Stable hand: you shovel shit. Drink 4.", "Paid in turnips. Drink 3."],
        [
          "A room and a horse. Give 3.",
          "A title. Give 3.",
          "You buy the manor. Give 4.",
          "You flood it. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  // The Haunted Crypt (was the Catacombs).
  "bone-golem": [
    roll(
      "It pulls itself back together, mostly. Roll d20.",
      d20At(
        "It groans and falls on you. Drink 5.",
        "The last bone comes loose. Give 4.",
      ),
    ),
  ],
  "crypt-guardian": [
    duel(
      "Hold the crypt gate: hold a plank for 25 seconds. Drop early: drink 4.",
      hold(25, "Time! Held the plank? Safe. Dropped early? Drink 4."),
    ),
  ],
  "dancing-dead": [
    duel(
      "He plays faster: name 6 real dance styles in 10 seconds. Fall short: drink 4.",
      clock(10, "Time! Named 6 dance styles? Safe. Fell short? Drink 4."),
    ),
  ],
  "lich-lord": [
    roll(
      "He pours his soul into a second cup. Roll d6.",
      moves(
        [
          "You drink the wrong one. Drink 5.",
          "You drink both. Drink 4.",
          "He drinks yours. Drink 3.",
        ],
        [
          "You smash one. Give 3.",
          "You smash both. Give 4.",
          "You make him drink his own soul. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  "crypt-keeper": [
    duel(
      "Name 6 US states starting with M in 15 seconds. Fall short: drink 4.",
      clock(15, "Time! Named 6 M-states? Safe. Fell short? Drink 4."),
    ),
  ],
  // The Goblin Mines (was the Sewers).
  "goblin-king": [
    roll(
      "His goblins rush back in. Roll 2d6.",
      pair("They pile on you. Drink 5.", "You scatter them. Give 4."),
    ),
  ],
  "ogre-foreman": [
    duel(
      "Miner's stance: stand on one foot, arms straight out, for 15s. Drop: drink 4.",
      hold(15, "Time! Held steady? Safe. Touched down or dropped arms? Drink 4."),
    ),
  ],
  "mine-lord": [
    duel(
      "Pay tribute: name 6 real gemstones in 12 seconds. Fall short: drink 4.",
      clock(12, "Time! Named 6 gemstones? Safe. Fell short? Drink 4."),
    ),
  ],
  "mother-of-goblins": [
    duel(
      "Say 'she sells seashells by the seashore' three times clean. Trip up: drink 4.",
    ),
  ],
  "rock-worm": [
    roll(
      "It comes up through the floor behind you. Roll d6.",
      moves(
        [
          "It swallows your arm. Drink 5.",
          "It swallows your drink. Drink 4.",
          "It hisses. Drink 3.",
        ],
        [
          "You block the hole. Give 3.",
          "You spear it. Give 4.",
          "You tie it to a beam. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  // The Wizard's Tower (was the Walk-in Freezer).
  "tower-itself": [
    duel(
      "Spin 3 times, close eyes, and touch your nose with both index fingers. Miss: drink 4.",
    ),
  ],
  "mad-alchemist": [
    roll(
      "He serves the house special. Roll 2d6.",
      pair(
        "It explodes. Drink 5.",
        "You sip it slowly, like an adult. Give 5.",
        "You hand it back, and it explodes on him. Give 7.",
      ),
    ),
  ],
  archmage: [
    duel(
      "He casts a holding spell. Don't blink for 20 seconds. Blink early: drink 4.",
      hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 4."),
    ),
  ],
  "puppet-master": [
    duel(
      "His parlor game: name 6 board games in 10 seconds. Fall short: drink 4.",
      clock(10, "Time! Named 6 board games? Safe. Fell short? Drink 4."),
    ),
  ],
  "frozen-apprentice": [
    duel(
      "Test his math: recite powers of 2 from 2 to 512 in 15 seconds. Slip: drink 4.",
      clock(15, "Time! Hit 512 cleanly? Safe. Slipped or timed out? Drink 4."),
    ),
  ],
  // The side quests' keepers (Realms, 2026-11-03).
  "granny-hex": [
    duel(
      "Stock her cauldron: name 6 real herbs or spices in 12 seconds. Fall short: drink 4.",
      clock(12, "Time! Named 6 herbs or spices? Safe. Fell short? Drink 4."),
    ),
  ],
  "one-eyed-mag": [
    duel(
      "Eyes shut, spell 'plunder' backwards with no restarts. Misspell: drink 4.",
    ),
  ],
  "barrow-king": [
    duel(
      "Name his realm: name 6 European countries in 12 seconds. Fall short: drink 4.",
      clock(12, "Time! Named 6 countries? Safe. Fell short? Drink 4."),
    ),
  ],
  "sea-witch": [
    duel(
      "She drags you under: hold your breath for 25 seconds. Breathe early: drink 4.",
      hold(25, "Time! Held all 25 seconds? Safe. Breathed early? Drink 4."),
    ),
  ],
  "deep-worm": [
    duel(
      "Pry open its jaws: do 15 push-ups in 25 seconds. Fall short: drink 4.",
      clock(25, "Time! Hit 15 push-ups? Safe. Fell short? Drink 4."),
    ),
  ],
};

/** The d20 a boss's opener needs: its later rolls take the same odds. */
const needOf = (card: CardDefinition) => {
  const win = card.dice?.outcomes?.find((o) => o.win);
  if (card.dice?.count === 1 && card.dice.sides === 20 && win) return win.min;
  throw new Error(`A phased boss opens on a d20: ${card.id}`);
};

export function applyPhases(cards: CardDefinition[]) {
  for (const [id, list] of Object.entries(beats)) {
    const card = cards.find((c) => c.id === `dungeon.${id}`);
    if (!card?.hits) throw new Error(`No boss for phases: dungeon.${id}`);
    const need = needOf(card);
    card.phases = list.map((beat) => beat(need));
  }
  return cards;
}
