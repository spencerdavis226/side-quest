import { clock, hold, rollTable } from "../author";
import {
  champion,
  d20,
  eliteFour,
  LEGENDARY_NEED,
  leader,
  legendary,
  type Region,
} from "./shared";

// Johto: written on 2026-10-05 for the badge-meter League (IDs and rules
// unchanged), plus the legendary beasts and Celebi (2026-10-16).
export const johto: Region = {
  gyms: [
    leader(
      0,
      "falkner",
      "Falkner",
      "Zephyr",
      "Falkner's roost: drink 3 standing on one foot. Touch down early: drink 3 more.",
    ),
    leader(
      1,
      "bugsy",
      "Bugsy",
      "Hive",
      "Bugsy's bugs got in your backpack. Roll 3d6 and shake it out.",
      rollTable(3, 6, [
        ...Array.from({ length: 8 }, (_, i) => ({
          min: i + 3,
          max: i + 3,
          instruction: `Bitten. Drink ${Math.ceil((10 - i) / 2)}.`,
        })),
        {
          min: 11,
          max: 18,
          instruction: "You squash them. Give 4.",
          win: true,
        },
      ]),
    ),
    leader(
      2,
      "whitney",
      "Whitney",
      "Plain",
      "Whitney's Miltank used Rollout. It gets worse every hit. Roll d6.",
      rollTable(1, 6, [
        { min: 1, max: 1, instruction: "Rollout hits once. Drink 1." },
        { min: 2, max: 2, instruction: "Rollout hits twice. Drink 3." },
        { min: 3, max: 3, instruction: "Three hits. Drink 6." },
        { min: 4, max: 4, instruction: "Four hits. Drink 10." },
        {
          min: 5,
          max: 6,
          instruction: "Whitney bursts into tears. Give 5.",
          win: true,
        },
      ]),
    ),
    leader(
      3,
      "morty",
      "Morty",
      "Fog",
      "Morty's Gastly stares. Keep both eyes open for 20 seconds. Blink early: drink 4.",
      hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 4."),
    ),
    leader(
      4,
      "chuck",
      "Chuck",
      "Storm",
      "Chuck's dojo: hold a push-up halfway down for 15 seconds. Drop or lock arms: drink 6.",
      hold(15, "Time! Held halfway? Safe. Dropped or locked arms? Drink 6."),
    ),
    leader(
      5,
      "jasmine",
      "Jasmine",
      "Mineral",
      "Hold a full drink straight out at arm's length for 30 seconds. Lower it: finish it.",
      hold(
        30,
        "Time! Held it straight out? Safe. Lowered or bent elbow? Finish it.",
      ),
    ),
    leader(
      6,
      "pryce",
      "Pryce",
      "Glacier",
      "Pryce's freeze: hold a wall-sit with arms straight out for 25 seconds. Drop: drink 5.",
      hold(25, "Time! Held the wall-sit? Safe. Dropped early? Drink 5."),
    ),
    leader(
      7,
      "clair",
      "Clair",
      "Rising",
      "Clair says you're too weak for dragons. Tell her she's right, then roll 2d6.",
      rollTable(2, 6, [
        { min: 2, max: 7, instruction: "Dragon Breath. Drink {total}." },
        {
          min: 8,
          max: 12,
          instruction: "You tame the dragon. Give {total}.",
          win: true,
        },
      ]),
    ),
  ],

  eliteFour: [
    eliteFour(
      "will",
      "Will",
      "Psychic",
      "Will's trance: count up by sevens from 7 to 70 in 15 seconds. Slip: drink 5.",
      clock(
        15,
        "Time! Hit 70 with no slips? Safe. Slipped or timed out? Drink 5.",
      ),
    ),
    eliteFour(
      "karen",
      "Karen",
      "Dark",
      "Karen's test: name 5 Dark-type Pokémon in 15 seconds. Fall short: drink 5.",
      clock(15, "Time! Named 5 Dark-types? Safe. Fell short? Drink 5."),
    ),
  ],

  champions: [
    champion(
      "lance",
      "Champion Lance",
      "Johto",
      "Lance used Hyper Beam on the whole table. Roll d20 and pray.",
      rollTable(1, 20, [
        {
          min: 1,
          max: 5,
          instruction:
            "Hyper Beam sweeps the table. Everyone finishes their drink.",
        },
        {
          min: 6,
          max: 10,
          instruction: "Dragonite's Outrage. Everyone drinks 3 and yells.",
        },
        {
          min: 11,
          max: 20,
          instruction:
            "Dragonite staggers. Make a rule for the rest of the game.",
          win: true,
        },
      ]),
    ),
  ],

  legendaries: [
    legendary(
      "lugia",
      "Lugia",
      "Lugia floods the table. Roll d20; miss, and everyone drinks for that many seconds.",
      d20(
        LEGENDARY_NEED,
        "Aeroblast. Everyone drinks for {total} seconds.",
        "A hit! Everyone else drinks for 10 seconds.",
        { fumble: "It floods the table. Everyone drinks for 15 seconds." },
      ),
    ),
    legendary(
      "ho-oh",
      "Ho-Oh",
      "Ho-Oh used Sacred Fire. Roll d6 to ride it out.",
      rollTable(
        1,
        6,
        [1, 2, 3, 4, 5, 6].map((n) =>
          n >= 4
            ? {
                min: n,
                max: n,
                instruction: `You ride the fire. Give ${(n - 2) * 3}.`,
                win: true,
              }
            : {
                min: n,
                max: n,
                instruction: `Burned. Drink ${(5 - n) * 3}.`,
              },
        ),
      ),
    ),
    legendary(
      "beasts",
      "Raikou, Entei, Suicune",
      "Three dogs that bolt when you look. Point at whoever's likeliest to bolt, then roll d20.",
      d20(
        LEGENDARY_NEED,
        "It ran away. Again. You and your pick drink 3.",
        "Cornered one. Give 4.",
        { fumble: "All three bite. Finish your drink." },
      ),
    ),
    legendary(
      "celebi",
      "Celebi",
      "Celebi travels in time. Relive your most regrettable night out for the table, then roll d20.",
      d20(
        LEGENDARY_NEED,
        "It makes you live it again. Drink 5.",
        "You rewrite history. Pick a player: they tell their worst night out or drink 4.",
        { crit: "That night never happened. Give 8." },
      ),
    ),
  ],
};
