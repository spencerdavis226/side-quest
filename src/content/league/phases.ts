import type { CardDefinition, Phase, TimerDefinition } from "../../game/types";
import { clock, hold } from "../author";
import { naturalDice } from "../naturals";
import { moves, pair, vs, type Roll } from "./journey";
import { HIDEOUT_BOSS_NEED, RIVAL_NEED } from "./journey";
import { CHAMPION_NEED, GYM_NEED, LEGENDARY_NEED } from "./shared";

// Boss phases in the League (2026-10-25): a Legendary's second beat is the
// catch, a Champion sends out its ace (one beat since 2026-10-31), and the
// rival and every villain boss have a second act. The card's own roll opens
// the fight; each hit landed moves it to the next beat, and the felling
// swing plays the last. A beat is a duel (a table contest, Won or Lost) or
// another roll at the fight's odds, with the crawls' naturals.

type Beat = (need: number) => Phase;
const duel =
  (rules: string, timer?: TimerDefinition): Beat =>
  () => ({ rules, ...(timer ? { timer } : {}) });
const roll =
  (rules: string, fight: Roll): Beat =>
  (need) => ({ rules, dice: naturalDice(fight(need)) });

/** A gym's ace rolls at its tier's odds, whatever its opener rolls. */
const atTier =
  (tier: number, beat: Beat): Beat =>
  () =>
    beat(GYM_NEED[tier]);

const beats: Readonly<Record<string, Beat[]>> = {
  // Legendaries: the catch (every last beat since 2026-11-02).
  "legendary-articuno": [
    duel(
      "It's weakened. Name 4 Ice-type Pokémon in 12 seconds to catch it. Fall short: drink 4.",
      clock(12, "Time! Named 4 Ice-types? Caught. Fell short? Drink 4."),
    ),
  ],
  "legendary-zapdos": [
    roll(
      "It's grounded and twitching. Throw a Poké Ball: roll d20.",
      vs(
        "It shocks the ball open. Drink 4.",
        "Click. Zapdos is caught. Give 6.",
      ),
    ),
  ],
  "legendary-moltres": [
    duel(
      "Catch it before it burns out: name 7 Fire-type Pokémon in 20 seconds. Fall short: drink 4.",
      clock(20, "Time! Named 7 Fire-types? Caught. Fell short? Drink 4."),
    ),
  ],
  "legendary-mewtwo": [
    duel(
      "Mewtwo locks eyes. Don't blink for 20 seconds to hold the ball. Blink early: drink 4.",
      hold(20, "Time! Zero blinks? Caught. Blinked early? Drink 4."),
    ),
  ],
  "legendary-mew": [
    roll(
      "It's giggling inside a Poké Ball. Roll 2d6.",
      pair(
        "It pops out laughing. Drink 4.",
        "Click. Mew is yours. Give 6.",
        "It hops into the ball on its own. Everyone else drinks 3.",
      ),
    ),
  ],
  "legendary-lugia": [
    duel(
      "Catch it under the waves: hold your breath for 20 seconds. Breathe early: drink 4.",
      hold(20, "Time! Held all 20 seconds? Caught. Breathed early? Drink 4."),
    ),
  ],
  "legendary-ho-oh": [
    roll(
      "Throw a ball into the rainbow. Roll d20.",
      vs(
        "It flies into the sunset. Drink 4.",
        "Caught. The ball glows. Give 6.",
      ),
    ),
  ],
  "legendary-beasts": [
    duel(
      "Suicune stops to drink. Eyes shut, spell 'Suicune' backwards, no restarts. Miss: drink 4.",
    ),
  ],
  "legendary-celebi": [
    duel(
      "Throw back in time: say the alphabet from Z back to P in 10 seconds. Slip: drink 4.",
      clock(10, "Time! Hit P cleanly? Caught. Slipped or timed out? Drink 4."),
    ),
  ],
  "legendary-eon-duo": [
    roll(
      "They're tangled together. One ball for both: roll 2d6.",
      pair("They split. You and your partner drink 2.", "Two for one. Give 6."),
    ),
  ],
  "legendary-deoxys": [
    duel(
      "Deoxys shifts forme. Stand on one foot, eyes shut, for 15 seconds. Drop: drink 4.",
      hold(15, "Time! Held steady? Caught. Touched down or peeked? Drink 4."),
    ),
  ],
  "legendary-groudon": [
    roll(
      "The ground's cracked open. Drop a ball down the crack: roll d20.",
      vs("Lava. Drink 4.", "Click, from deep down. Give 6."),
    ),
  ],
  "legendary-kyogre": [
    duel(
      "Drain the sea: chug continuously for 5 seconds on the clock. Stop early: drink 4.",
      hold(5, "Time! Chugged all 5 seconds? Caught. Stopped early? Drink 4."),
    ),
  ],
  "legendary-rayquaza": [
    duel(
      "Balance your drink on your head, hands off, for 10 seconds. Drop or spill: drink 4.",
      hold(10, "Time! Balanced all 10 seconds? Caught. Dropped? Drink 4."),
    ),
  ],
  "legendary-regi-trio": [
    duel(
      "Registeel wakes. Eyes shut, spell 'Registeel' backwards in 10 seconds. Miss: drink 4.",
      clock(
        10,
        "Time! Spelled it backwards? Caught. Missed or timed out? Drink 4.",
      ),
    ),
  ],
  "legendary-dialga": [
    duel(
      "Stop time: hold your drink straight out at arm's length for 20 seconds. Drop: drink 4.",
      hold(20, "Time! Held it steady? Caught. Lowered early? Drink 4."),
    ),
  ],
  "legendary-palkia": [
    roll(
      "Space folds around the ball. Roll d20.",
      vs(
        "It lands in another dimension. Drink 4.",
        "Caught, somewhere. Give 6.",
      ),
    ),
  ],
  "legendary-giratina": [
    duel(
      "Eyes shut, spell your own first and last name backwards cleanly. Miss a letter: drink 4.",
    ),
  ],
  "legendary-darkrai": [
    duel(
      "Say a real word for each letter of DREAM in order in 10 seconds. Slip: drink 4.",
      clock(
        10,
        "Time! Finished D-R-E-A-M? Caught. Slipped or timed out? Drink 4.",
      ),
    ),
  ],
  "legendary-arceus": [
    roll(
      "God is in the ball. Roll 2d6.",
      pair(
        "God is not in the ball. Drink 4.",
        "Click. You own God now. Give 6.",
        "It was always yours. Everyone else drinks 3.",
      ),
    ),
  ],
  "legendary-reshiram": [
    duel(
      "Touch four walls and sit back down in 12 seconds to catch Reshiram. Late: drink 4.",
      clock(12, "Time! Touched 4 walls and sat? Caught. Late? Drink 4."),
    ),
  ],
  "legendary-zekrom": [
    duel(
      "Say a real word for each letter of SPARK in order in 10 seconds. Slip: drink 4.",
      clock(
        10,
        "Time! Finished S-P-A-R-K? Caught. Slipped or timed out? Drink 4.",
      ),
    ),
  ],
  "legendary-xerneas": [
    roll(
      "It's blooming. Throw a ball into the antlers: roll d20.",
      vs(
        "It bounces off a branch. Drink 4.",
        "Caught in a burst of flowers. Give 6.",
      ),
    ),
  ],
  "legendary-yveltal": [
    duel(
      "Yveltal drains you: hold a plank for 25 seconds to catch it. Knees drop: drink 4.",
      hold(25, "Time! Held the plank? Caught. Dropped early? Drink 4."),
    ),
  ],
  "legendary-tapu-koko": [
    duel(
      "Tapu Koko's trial: do 12 push-ups in 20 seconds to catch it. Fall short: drink 4.",
      clock(20, "Time! Hit 12 push-ups? Caught. Fell short? Drink 4."),
    ),
  ],
  "legendary-necrozma": [
    duel(
      "Spin 3 times, shut your eyes, and touch your nose with your left pinky. Miss: drink 4.",
    ),
  ],
  "legendary-zacian": [
    duel(
      "Zacian's blade: name 6 medieval weapons in 12 seconds to catch it. Fall short: drink 4.",
      clock(12, "Time! Named 6 weapons? Caught. Fell short? Drink 4."),
    ),
  ],
  "legendary-eternatus": [
    roll(
      "It's dimming. Throw the ball at the core: roll d20.",
      vs("The Darkest Day goes on. Drink 4.", "Caught, somehow. Give 6."),
    ),
  ],
  "legendary-koraidon": [
    duel(
      "Koraidon revs up: hold a wall-sit for 25 seconds, thighs parallel. Drop: drink 4.",
      hold(25, "Time! Held the wall-sit? Caught. Stood early? Drink 4."),
    ),
  ],
  "legendary-miraidon": [
    roll(
      "Throw a ball from the future. Roll 2d6.",
      pair(
        "It hasn't been invented yet. Drink 4.",
        "Click. Caught last week. Give 6.",
        "You caught it tomorrow. Everyone else drinks 3.",
      ),
    ),
  ],
  // Champions: the ace (the switch beat was cut 2026-10-31, one hit less).
  "league-champion-blue": [
    roll(
      "His last Pokémon beats your starter. Of course it does. Roll d20.",
      vs(
        "Smell ya later. Everyone drinks 4.",
        "Blue's out. Everyone else drinks 4.",
      ),
    ),
  ],
  "league-champion-red": [
    roll(
      "Pikachu, at level 88. Roll d20 in silence.",
      vs("Thunder. Everyone drinks 4.", "Red nods once. Give 6."),
    ),
  ],
  "league-champion-lance": [
    roll(
      "Dragonite, with a cape. Roll d20.",
      vs("Outrage. Everyone drinks 4.", "Dragonite bows. Give 6."),
    ),
  ],
  "league-champion-steven": [
    roll(
      "Metagross Mega Evolves. Roll d20.",
      vs("Meteor Mash. Everyone drinks 4.", "It cracks like a geode. Give 6."),
    ),
  ],
  "league-champion-wallace": [
    roll(
      "Milotic, glittering. Roll d20.",
      vs("Too beautiful to hit. Everyone drinks 4.", "Ruffled. Give 6."),
    ),
  ],
  "league-champion-cynthia": [
    roll(
      "Garchomp, again. Roll d20.",
      vs(
        "Earthquake. Everyone drinks 4.",
        "Garchomp falls. Cynthia smiles. Give 6.",
      ),
    ),
  ],
  "league-champion-alder": [
    roll(
      "Volcarona, and it's very warm in here. Roll d20.",
      vs("Fiery Dance. Everyone drinks 4.", "It cools off. Give 6."),
    ),
  ],
  "league-champion-iris": [
    roll(
      "Haxorus, and she's already crying. Roll d20.",
      vs(
        "Dragon Dance. Everyone drinks 4.",
        "You beat a kid. Give 6, ashamed.",
      ),
    ),
  ],
  "league-champion-diantha": [
    roll(
      "Her final scene. Roll d20.",
      vs(
        "She steals the scene. Everyone drinks 4.",
        "Cut! That's a wrap. Give 6.",
      ),
    ),
  ],
  "league-champion-kukui": [
    roll(
      "Incineroar, shirtless too. Roll d20.",
      vs("Darkest Lariat. Everyone drinks 4.", "Woo! Give 6."),
    ),
  ],
  "league-champion-leon": [
    roll(
      "Charizard Gigantamaxes. Roll d20.",
      vs(
        "G-Max Wildfire. Everyone drinks 4.",
        "The champion time is over. Give 6.",
      ),
    ),
  ],
  "league-champion-geeta": [
    roll(
      "Glimmora Terastallizes. Roll d20.",
      vs("Tera Blast. Everyone drinks 4.", "Meeting adjourned. Give 6."),
    ),
  ],
  "league-champion-nemona": [
    roll(
      "Pawmot, and she's never been happier. Roll d20.",
      vs(
        "Again! Everyone drinks 4.",
        "She finally loses. She loves it. Give 6.",
      ),
    ),
  ],
  // The villains' bosses.
  "boss-giovanni": [
    duel(
      "Giovanni stares you down. Keep both eyes open for 20 seconds. Blink early: drink 4.",
      hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 4."),
    ),
  ],
  "boss-maxie": [
    roll(
      "Groudon's awake again, and angrier. Roll d20.",
      vs("Precipice Blades. Drink 5.", "Maxie's glasses crack. Give 4."),
    ),
  ],
  "boss-archie": [
    duel(
      "Archie's tide: name 6 real seas or oceans in 12 seconds. Fall short: drink 4.",
      clock(12, "Time! Named 6 seas or oceans? Safe. Fell short? Drink 4."),
    ),
  ],
  "boss-cyrus": [
    duel(
      "Cyrus's cosmos: name all 8 planets in order from the Sun in 12 seconds. Slip: drink 4.",
      clock(
        12,
        "Time! Named all 8 in order? Safe. Slipped or timed out? Drink 4.",
      ),
    ),
  ],
  "boss-ghetsis": [
    duel(
      "Ghetsis's test: say the alphabet from Z to A in 20 seconds. Slip: drink 4.",
      clock(
        20,
        "Time! Hit A with no slips? Safe. Slipped or timed out? Drink 4.",
      ),
    ),
  ],
  "boss-lysandre": [
    duel(
      "Lysandre's eye: name 6 real gemstones in 12 seconds. Fall short: drink 4.",
      clock(12, "Time! Named 6 gemstones? Safe. Fell short? Drink 4."),
    ),
  ],
  "boss-guzma": [
    duel(
      "Guzma's brawl: do 12 push-ups in 20 seconds. Fall short: drink 4.",
      clock(20, "Time! Hit 12 push-ups? Safe. Fell short? Drink 4."),
    ),
  ],
  "boss-rose": [
    roll(
      "Eternatus drains the power grid. Roll 2d6 to keep the lights on.",
      pair("Blackout. Drink 5.", "The lights stay on. Give 4."),
    ),
  ],
  "boss-cassiopeia": [
    duel(
      "Cassiopeia's code: name 5 Eevee evolutions in 10 seconds. Fall short: drink 4.",
      clock(10, "Time! Named 5 Eeveelutions? Safe. Fell short? Drink 4."),
    ),
  ],
  // Gyms 5 to 8 (2026-10-25): the leader opens, then sends out their ace.
  "gym-koga": [
    atTier(
      4,
      roll(
        "Koga sends out Weezing, and the room fills with smoke. Roll d20.",
        vs("Toxic. Drink 4.", "Weezing faints. Give 4."),
      ),
    ),
  ],
  "gym-chuck": [
    atTier(
      4,
      roll(
        "Chuck sends out Poliwrath, flexing. Roll d20.",
        vs("Dynamic Punch. Drink 4.", "Poliwrath faints. Give 4."),
      ),
    ),
  ],
  "gym-norman": [
    atTier(
      4,
      roll(
        "Norman sends out Slaking. It's lying down. Roll d20.",
        vs("Giga Impact. Drink 4.", "Slaking was asleep anyway. Give 4."),
      ),
    ),
  ],
  "gym-fantina": [
    atTier(
      4,
      roll(
        "Fantina sends out Mismagius, giggling. Roll d20.",
        vs("Shadow Ball. Drink 4.", "Mismagius vanishes. Give 4."),
      ),
    ),
  ],
  "gym-clay": [
    atTier(
      4,
      duel(
        "Excadrill enters. Name 6 real metals or ores in 12 seconds. Fall short: drink 4.",
        clock(12, "Time! Named 6 metals or ores? Safe. Fell short? Drink 4."),
      ),
    ),
  ],
  "gym-clemont": [
    atTier(
      4,
      duel(
        "Heliolisk enters. Name 6 elements on the periodic table in 12 seconds. Miss: drink 4.",
        clock(12, "Time! Named 6 elements? Safe. Fell short? Drink 4."),
      ),
    ),
  ],
  "gym-mallow": [
    atTier(
      4,
      roll(
        "Mallow sends out Tsareena, kicking. Roll d20.",
        vs("Trop Kick. Drink 4.", "Tsareena trips. Give 4."),
      ),
    ),
  ],
  "gym-opal": [
    atTier(
      4,
      roll(
        "Opal sends out Alcremie and asks your favorite color. Say pink, then roll d20.",
        vs("Wrong color. Drink 4.", "Pink. She approves. Give 4."),
      ),
    ),
  ],
  "gym-larry": [
    atTier(
      4,
      duel(
        "Staraptor enters. Name 6 fast-food chains in 10 seconds. Fall short: drink 4.",
        clock(10, "Time! Named 6 chains? Safe. Fell short? Drink 4."),
      ),
    ),
  ],
  "gym-sabrina": [
    atTier(
      5,
      roll(
        "Sabrina sends out Alakazam, and it already knows your roll. Roll d20.",
        vs("It knew. Drink 4.", "It didn't see that coming. Give 4."),
      ),
    ),
  ],
  "gym-jasmine": [
    atTier(
      5,
      roll(
        "Jasmine sends out Steelix, shyly. Roll d20.",
        vs("Iron Tail. Drink 4.", "Steelix rusts. Give 4."),
      ),
    ),
  ],
  "gym-winona": [
    atTier(
      5,
      roll(
        "Winona sends out Altaria, humming. Roll d20.",
        vs("Sky Attack. Drink 4.", "Altaria floats off. Give 4."),
      ),
    ),
  ],
  "gym-byron": [
    atTier(
      5,
      duel(
        "Bastiodon enters. Eyes shut, spell 'Bastiodon' backwards, no restarts. Miss: drink 4.",
      ),
    ),
  ],
  "gym-skyla": [
    atTier(
      5,
      duel(
        "Swanna enters. Stand on one foot, eyes shut, for 12 seconds. Touch down: drink 4.",
        hold(
          12,
          "Time! Balanced all 12 seconds? Safe. Touched down or peeked? Drink 4.",
        ),
      ),
    ),
  ],
  "gym-valerie": [
    atTier(
      5,
      roll(
        "Valerie sends out Sylveon, ribbons everywhere. Roll d20.",
        vs("Moonblast. Drink 4.", "Sylveon gets tangled. Give 4."),
      ),
    ),
  ],
  "gym-olivia": [
    atTier(
      5,
      duel(
        "Lycanroc howls. Hold one continuous note for 12 seconds, no breath. Break: drink 4.",
        hold(12, "Time! Held all 12 seconds? Safe. Broke early? Drink 4."),
      ),
    ),
  ],
  "gym-gordie": [
    atTier(
      5,
      duel(
        "Coalossal enters. Name 5 real rock types or minerals in 12 seconds. Miss: drink 4.",
        clock(12, "Time! Named 5 rocks or minerals? Safe. Fell short? Drink 4."),
      ),
    ),
  ],
  "gym-ryme": [
    atTier(
      5,
      roll(
        "Ryme sends out Toxtricity, and the bass drops. Roll d20.",
        vs("Overdrive. Drink 4.", "The mic cuts out. Give 4."),
      ),
    ),
  ],
  "gym-blaine": [
    atTier(
      6,
      roll(
        "Blaine sends out Arcanine, and it's hot in here. Roll d20.",
        vs("Fire Blast. Drink 4.", "Arcanine wants pets. Give 4."),
      ),
    ),
  ],
  "gym-pryce": [
    atTier(
      6,
      roll(
        "Pryce sends out Mamoswine. Roll d20.",
        vs("Avalanche. Drink 4.", "Mamoswine slips. Give 4."),
      ),
    ),
  ],
  "gym-tate-liza": [
    atTier(
      6,
      duel(
        "Lunatone and Solrock spin. Count up by 6s from 6 to 60 in 15 seconds. Slip: drink 4.",
        clock(15, "Time! Hit 60 cleanly? Safe. Slipped or timed out? Drink 4."),
      ),
    ),
  ],
  "gym-candice": [
    atTier(
      6,
      roll(
        "Candice sends out Froslass, and your drink frosts over. Roll d20.",
        vs("Blizzard. Drink 4.", "Froslass melts. Give 4."),
      ),
    ),
  ],
  "gym-brycen": [
    atTier(
      6,
      roll(
        "Brycen sends out Beartic, in costume. Roll d20.",
        vs("Icicle Crash. Drink 4.", "Cut! Beartic misses its mark. Give 4."),
      ),
    ),
  ],
  "gym-olympia": [
    atTier(
      6,
      duel(
        "Meowstic enters. Eyes shut, spell 'Meowstic' backwards, no restarts. Miss: drink 4.",
      ),
    ),
  ],
  "gym-nanu": [
    atTier(
      6,
      roll(
        "Nanu sends out Persian, yawning. Roll d20.",
        vs("Night Slash. Drink 4.", "Persian wanders off. Give 4."),
      ),
    ),
  ],
  "gym-piers": [
    atTier(
      6,
      roll(
        "Piers sends out Obstagoon, tongue out. Roll d20.",
        vs("Obstruct. Drink 4.", "Encore! Give 4."),
      ),
    ),
  ],
  "gym-tulip": [
    atTier(
      6,
      duel(
        "Florges enters. Name 6 real flowers in 10 seconds. Fall short: drink 4.",
        clock(10, "Time! Named 6 flowers? Safe. Fell short? Drink 4."),
      ),
    ),
  ],
  "gym-giovanni": [
    atTier(
      7,
      duel(
        "Nidoking enters. Eyes shut, spell 'Nidoking' backwards, no restarts. Miss: drink 5.",
      ),
    ),
  ],
  "gym-clair": [
    atTier(
      7,
      duel(
        "Kingdra enters. Say 5 words that rhyme with 'scale' in 10 seconds. Miss: drink 5.",
        clock(10, "Time! Hit 5 real rhymes? Safe. Fell short? Drink 5."),
      ),
    ),
  ],
  "gym-wallace": [
    atTier(
      7,
      roll(
        "Wallace sends out Milotic, shimmering. Roll d20.",
        vs("Too beautiful. Drink 5.", "Milotic bows. Give 5."),
      ),
    ),
  ],
  "gym-volkner": [
    atTier(
      7,
      duel(
        "Electivire enters. Name 6 things that plug into a wall in 10 seconds. Miss: drink 5.",
        clock(10, "Time! Named 6 plug-in items? Safe. Fell short? Drink 5."),
      ),
    ),
  ],
  "gym-drayden": [
    atTier(
      7,
      duel(
        "Haxorus enters. Count down from 64 by fours to 20 in 15 seconds. Slip: drink 5.",
        clock(
          15,
          "Time! Reached 20 cleanly? Safe. Slipped or timed out? Drink 5.",
        ),
      ),
    ),
  ],
  "gym-wulfric": [
    atTier(
      7,
      roll(
        "Wulfric sends out Avalugg, and it's an iceberg. Roll d20.",
        vs("Avalanche. Drink 5.", "Avalugg cracks. Give 5."),
      ),
    ),
  ],
  "gym-hapu": [
    atTier(
      7,
      duel(
        "Mudsdale enters. Do 15 high-knees in 12 seconds. Fall short: drink 5.",
        clock(12, "Time! Hit 15 high-knees? Safe. Fell short? Drink 5."),
      ),
    ),
  ],
  "gym-raihan": [
    atTier(
      7,
      duel(
        "Duraludon enters. Take a group selfie with everyone in frame in 10s. Miss: drink 5.",
        clock(10, "Time! Everyone in the photo? Safe. Missing someone? Drink 5."),
      ),
    ),
  ],
  "gym-grusha": [
    atTier(
      7,
      roll(
        "Grusha sends out Altaria, cold as ever. Roll d20.",
        vs("Ice Beam. Drink 5.", "Altaria sneezes. Give 5."),
      ),
    ),
  ],
  // The rival on Victory Road.
  "rival-blue": [
    duel(
      "Blue's test: name 6 Kanto Pokémon in 10 seconds. Fall short: drink 3.",
      clock(10, "Time! Named 6 Kanto Pokémon? Safe. Fell short? Drink 3."),
    ),
  ],
  "rival-silver": [
    roll(
      "He's cheating now. Roll d6.",
      moves(
        ["He steals your drink. Drink 4.", "He steals your seat. Drink 3."],
        [
          "You catch him. Give 3.",
          "You call his mom. Give 3.",
          "He cries. Give 4.",
          "He apologizes. Everyone else drinks 2.",
        ],
      ),
    ),
  ],
  "rival-wally": [
    duel(
      "Wally's Gardevoir: eyes shut, spell 'Gardevoir' backwards, no restarts. Miss: drink 3.",
    ),
  ],
  "rival-barry": [
    duel(
      "Barry's fine: do 15 jumping jacks in 15 seconds. Fall short: drink 3.",
      clock(15, "Time! Hit 15 jumping jacks? Safe. Fell short? Drink 3."),
    ),
  ],
  "rival-hop": [
    duel(
      "Hop's curry: name 5 real curry ingredients in 10 seconds. Fall short: drink 3.",
      clock(10, "Time! Named 5 ingredients? Safe. Fell short? Drink 3."),
    ),
  ],
  "rival-nemona": [
    duel(
      "Nemona wants more: do 12 lunges in 20 seconds. Fall short: drink 3.",
      clock(20, "Time! Hit 12 lunges? Safe. Fell short? Drink 3."),
    ),
  ],
};

/** The d20 a fight's opener needs, or its stage's when it opens on other
 * dice; its later rolls take the same odds. */
const needOf = (card: CardDefinition) => {
  const win = card.dice?.outcomes?.find((o) => o.win && o.min > 1);
  if (card.dice?.count === 1 && card.dice.sides === 20 && win) return win.min;
  const id = card.id.replace("pokemon.", "");
  if (id.startsWith("legendary-")) return LEGENDARY_NEED;
  if (id.startsWith("league-champion-")) return CHAMPION_NEED;
  if (id.startsWith("boss-")) return HIDEOUT_BOSS_NEED;
  if (id.startsWith("rival-")) return RIVAL_NEED;
  // A gym's ace takes its tier's odds (`atTier`).
  if (id.startsWith("gym-")) return 0;
  throw new Error(`No odds for phases: ${card.id}`);
};

export function applyLeaguePhases(cards: CardDefinition[]) {
  for (const [id, list] of Object.entries(beats)) {
    const card = cards.find((c) => c.id === `pokemon.${id}`);
    if (!card?.hits) throw new Error(`No boss for phases: pokemon.${id}`);
    const need = needOf(card);
    card.phases = list.map((beat) => beat(need));
  }
}
