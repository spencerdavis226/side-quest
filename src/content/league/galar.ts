import { clock, hold } from "../author";
import {
  CHAMPION_NEED,
  champion,
  cupFinalist,
  d20,
  ELITE_NEED,
  GYM_NEED,
  LEGENDARY_NEED,
  leader,
  legendary,
  type Region,
} from "./shared";

// Galar (2026-10-16), gyms in Sword and Shield's order. Where the games
// split by version, Bea (4th), Gordie (6th) and Piers's 7th stand in; Galar
// badges are named for their type. With no Elite Four, Galar sends its
// Champion Cup finalists: Marnie, Hop, Bede and Allister.
export const galar: Region = {
  gyms: [
    leader(
      0,
      "milo",
      "Milo",
      "Grass",
      "Milo's pasture: name 7 farm animals in 10 seconds. Fall short: drink 4.",
      clock(10, "Time! Named 7 farm animals? Safe. Fell short? Drink 4."),
    ),
    leader(
      1,
      "nessa",
      "Nessa",
      "Water",
      "Nessa is a model and you are not. Pout for the camera, then roll d20.",
      d20(
        GYM_NEED[1],
        "Drowned in looks. Drink 4 and keep pouting.",
        "You make the cover. Pick a player: they strike a pose or drink 3.",
        {
          fumble: "Gigantamax Drednaw. Finish your drink.",
        },
      ),
    ),
    leader(
      2,
      "kabu",
      "Kabu",
      "Fire",
      "Kabu jogs every morning. Do ten jumping jacks, then roll d20.",
      d20(
        GYM_NEED[2],
        "Burnt out. Drink 5, then ten more jumping jacks.",
        "You outlast the old man. Give 5.",
        {
          fumble: "Fire Spin. Drink 5, then take a spicy shot.",
        },
      ),
    ),
    leader(
      3,
      "bea",
      "Bea",
      "Fighting",
      "Bea trains hard: hold a plank for 30 seconds. Knees or elbows drop early: drink 6.",
      hold(30, "Time! Held the plank? Safe. Dropped early? Drink 6."),
    ),
    leader(
      4,
      "opal",
      "Opal",
      "Fairy",
      "Opal wants pink: name 6 naturally pink things in 10 seconds. Fall short: drink 5.",
      clock(10, "Time! Named 6 pink things? Safe. Fell short? Drink 5."),
    ),
    leader(
      5,
      "gordie",
      "Gordie",
      "Rock",
      "Gordie's mom is a gym leader too, and he won't shut up. Yell \"MOM!\" then roll d20.",
      d20(
        GYM_NEED[5],
        "Stealth Rock. Drink 5 and yell for your mom again.",
        "Mama's boy goes down. Give 5.",
        {
          crit: "You call his mom. Everyone else drinks 3.",
          fumble: "Gigantamax Coalossal. Finish your drink.",
        },
      ),
    ),
    leader(
      6,
      "piers",
      "Piers",
      "Dark",
      "Piers's encore: hold one sung note for 12 seconds, no breath. Break: drink 6.",
      hold(12, "Time! Held the note all 12 seconds? Safe. Broke early? Drink 6."),
    ),
    leader(
      7,
      "raihan",
      "Raihan",
      "Dragon",
      "Raihan takes a selfie mid-battle. Pose for his phone, then roll d20.",
      d20(
        GYM_NEED[7],
        "Sandstorm. Drink 6, and the table writes your caption.",
        "You trend. Take a selfie with a player; they drink 4.",
        {
          crit: "Most-liked post ever. Everyone else drinks 4.",
          fumble: "Posted and roasted. Finish your drink.",
        },
      ),
    ),
  ],

  eliteFour: [
    cupFinalist(
      "marnie",
      "Marnie",
      "Dark",
      "Count 1 to 21, saying 'Yell' on multiples of 3, in 15 seconds. Slip: drink 5.",
      clock(
        15,
        "Time! Hit 21 with no slips? Safe. Slipped or timed out? Drink 5.",
      ),
    ),
    {
      ...cupFinalist(
        "hop",
        "Hop",
        "Rival",
        "Hop is Leon's little brother and he won't stop saying so. Say \"Mate!\" then roll d20.",
        d20(
          ELITE_NEED,
          "Still not Leon. Drink 5.",
          "He cries to his brother. Give 5.",
          {
            crit: "Unbeatable! Everyone else drinks 3.",
          },
        ),
      ),
      jinx: {
        name: "Mate",
        rule: 'The jinxed player ends every sentence with "mate." Slip: drink 1.',
      },
    },
    cupFinalist(
      "bede",
      "Bede",
      "Fairy",
      "Bede's quiz: name 6 Psychic-type Pokémon in 15 seconds. Fall short: drink 5.",
      clock(15, "Time! Named 6 Psychic-types? Safe. Fell short? Drink 5."),
    ),
    cupFinalist(
      "allister",
      "Allister",
      "Ghost",
      "Allister hides behind a mask. Cover your face with your hands, then roll d20.",
      d20(
        ELITE_NEED,
        "Shadow Ball. Drink 5 with your face still covered.",
        "Peekaboo! The first player to flinch drinks 4.",
        {
          fumble: "Gigantamax Gengar. Finish your drink.",
        },
      ),
    ),
  ],

  champions: [
    champion(
      "leon",
      "Leon",
      "Galar",
      "Leon has never lost a battle, only his way. Everyone strikes the Charizard pose. Roll d20.",
      d20(
        CHAMPION_NEED,
        "G-Max Wildfire. Everyone drinks 4, still holding the pose.",
        "Leon got lost on the way back. Point in a random direction and give 4.",
        {
          crit: "His cape falls off. Give 10.",
          fumble: "Still undefeated. Everyone finishes their drink.",
        },
      ),
    ),
  ],

  legendaries: [
    legendary(
      "zacian",
      "Zacian",
      "Zacian is a dog with a sword in its mouth. Bark, then roll d20.",
      d20(
        LEGENDARY_NEED,
        "Behemoth Blade. Drink 5 and fetch something for the table.",
        "Good dog. Everyone pets you; give 5.",
        {
          crit: "Belly rubs. Give 10.",
        },
      ),
    ),
    legendary(
      "eternatus",
      "Eternatus",
      "Eternatus is a giant space worm. Everyone looks up, then you roll d20.",
      d20(
        LEGENDARY_NEED,
        "Eternabeam. Drink 6 while everyone keeps looking up.",
        "You push back the Darkest Day. The last player still looking up drinks 4.",
        {
          fumble: "The Darkest Day. Finish your drink.",
        },
      ),
    ),
  ],
};
