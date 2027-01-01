import { clock, hold } from "../author";
import {
  CHAMPION_NEED,
  champion,
  d20,
  ELITE_NEED,
  eliteFour,
  GYM_NEED,
  LEGENDARY_NEED,
  leader,
  legendary,
  type Region,
} from "./shared";

// Paldea (2026-10-16), gyms in Scarlet and Violet's suggested order; Paldea
// badges are named for their type. Its Elite Four is joined by the Blueberry
// Academy Elite Four (The Indigo Disk). Larry runs a gym and sits on the
// Elite Four, so he gets one card for each, and he is tired of both.
export const paldea: Region = {
  gyms: [
    leader(
      0,
      "katy",
      "Katy",
      "Bug",
      "Katy's bugs got in the cake batter. Take a big bite of nothing, then roll d20.",
      d20(
        GYM_NEED[0],
        "Sticky Web. Drink 4 with your elbows stuck to the table.",
        "Sugar crash for Katy. Give 3.",
        {
          fumble: "You found a leg. Finish your drink.",
        },
      ),
    ),
    leader(
      1,
      "brassius",
      "Brassius",
      "Grass",
      "Hold a V-sit with both feet off the floor for 20 seconds. Feet touch down: drink 4.",
      hold(20, "Time! Feet stayed up? Safe. Touched down early? Drink 4."),
    ),
    leader(
      2,
      "iono",
      "Iono",
      "Electric",
      "Iono is streaming this. Say hi to chat in your best influencer voice, then roll d20.",
      d20(
        GYM_NEED[2],
        "Chat hates you. Drink 4, then roast yourself like a hater would.",
        "You're trending. Shout out a player by name; they drink 3.",
        {
          crit: "Top donor. Give 8.",
          fumble: "Banned from chat. Finish your drink.",
        },
      ),
    ),
    leader(
      3,
      "kofu",
      "Kofu",
      "Water",
      "Kofu's market: name 7 real fish or shellfish in 12 seconds. Fall short: drink 5.",
      clock(12, "Time! Named 7 fish or shellfish? Safe. Fell short? Drink 5."),
    ),
    leader(
      4,
      "larry",
      "Larry",
      "Normal",
      "Larry is a tired salaryman. Do your saddest desk-job sigh, then roll d20.",
      d20(
        GYM_NEED[4],
        "Overtime. Drink 5 and sigh again.",
        "You clock out early. Give 5.",
        {
          crit: "Promoted. Give a shot.",
          fumble: "Performance review. Finish your drink.",
        },
      ),
    ),
    leader(
      5,
      "ryme",
      "Ryme",
      "Ghost",
      "Ryme's beat: say 6 words that rhyme with 'ghost' in 12 seconds. Miss: drink 6.",
      clock(12, "Time! Hit 6 real rhymes? Safe. Fell short? Drink 6."),
    ),
    leader(
      6,
      "tulip",
      "Tulip",
      "Psychic",
      "Tulip does your makeup. Your left neighbor mimes it, narrating every stroke. Roll d20.",
      d20(
        GYM_NEED[6],
        "Hideous. Drink 6.",
        "Gorgeous. You and your makeup artist give 3 each.",
        {
          crit: "Supermodel. Everyone else drinks 4.",
          fumble: "Clown face. Finish your drink.",
        },
      ),
    ),
    leader(
      7,
      "grusha",
      "Grusha",
      "Ice",
      "Grusha's edge: hold a side plank for 20 seconds. Hip touches down early: drink 7.",
      hold(20, "Time! Held the side plank? Safe. Hip dropped early? Drink 7."),
    ),
  ],

  eliteFour: [
    eliteFour(
      "rika",
      "Rika",
      "Ground",
      "Recite the months backwards, December to January, in 15 seconds. Slip: drink 5.",
      clock(
        15,
        "Time! Hit January with no slips? Safe. Slipped or timed out? Drink 5.",
      ),
    ),
    eliteFour(
      "poppy",
      "Poppy",
      "Steel",
      "Poppy is eight and has a hammer. Let your left neighbor bonk your head, then roll d20.",
      d20(
        ELITE_NEED,
        "Gigaton Hammer. Drink 5, and your left neighbor bonks you again.",
        "You take her toy. Bonk a player once; they drink 3.",
        {
          fumble: "Bonked silly. Finish your drink.",
        },
      ),
    ),
    eliteFour(
      "larry",
      "Larry Again",
      "Flying",
      "It's Larry again. He's on unpaid overtime. Sigh with him, then roll d20.",
      d20(
        ELITE_NEED,
        "Unpaid overtime. Drink 6 and sigh again, sadder.",
        "Larry gets to go home. Give 5.",
        {
          crit: "Larry smiles. Everyone else drinks 4.",
        },
      ),
    ),
    eliteFour(
      "hassel",
      "Hassel",
      "Dragon",
      "Hassel's lesson: name 5 Dragon-type Pokémon in 15 seconds. Fall short: drink 5.",
      clock(15, "Time! Named 5 Dragon-types? Safe. Fell short? Drink 5."),
    ),
    eliteFour(
      "crispin",
      "Crispin",
      "Fire",
      "Crispin is on nine energy drinks. Talk at double speed for 10 seconds, then roll d20.",
      d20(
        ELITE_NEED,
        "Burnout. Drink 5, then talk at half speed until your next turn.",
        "He crashes. Whoever looks most tired drinks 3.",
        {
          fumble: "Heart palpitations. Finish your drink.",
        },
      ),
    ),
    eliteFour(
      "amarys",
      "Amarys",
      "Steel",
      "Amarys's math: recite powers of 2 from 2 to 512 in 15 seconds. Slip: drink 5.",
      clock(
        15,
        "Time! Reached 512 cleanly? Safe. Slipped or timed out? Drink 5.",
      ),
    ),
    eliteFour(
      "lacey",
      "Lacey",
      "Fairy",
      "Lacey's quiz: count down from 30 by threes to 0 in 15 seconds. Slip once: drink 5.",
      clock(
        15,
        "Time! Hit 0 with no slips? Safe. Slipped or timed out? Drink 5.",
      ),
    ),
    eliteFour(
      "drayton",
      "Drayton",
      "Dragon",
      "Drayton couldn't be bothered to read this card. Neither could you. Roll d20.",
      d20(
        ELITE_NEED,
        "He beats you without trying. Drink 6.",
        "You tried harder. Give 5, with minimal effort.",
      ),
    ),
  ],

  champions: [
    champion(
      "geeta",
      "Geeta",
      "Paldea",
      'Geeta booked your fight in a meeting. The whole table says "per my last email." Roll d20.',
      d20(
        CHAMPION_NEED,
        "Tera Blast. Everyone drinks 4 and replies all.",
        "The meeting ends early. Give 4 and leave the room for 5 seconds.",
        {
          crit: "You take over the meeting. Give 10.",
          fumble: "Mandatory overtime. Everyone finishes their drink.",
        },
      ),
    ),
    champion(
      "nemona",
      "Champion Nemona",
      "Paldea",
      "Nemona wants to battle you again. And again. And again. The whole table fights. Roll d20.",
      d20(
        CHAMPION_NEED,
        'Rematch! Everyone drinks 3 and says "one more!"',
        "She loves it. Give 4, and hug your left neighbor for her.",
        {
          crit: "She needs a water break. Give 10.",
          fumble: "One more battle! Everyone finishes their drink.",
        },
      ),
    ),
  ],

  legendaries: [
    legendary(
      "koraidon",
      "Koraidon",
      "Koraidon is your motorcycle. Make engine noises and lean into a turn, then roll d20.",
      d20(
        LEGENDARY_NEED,
        "Wipeout. Drink 5 standing, like you just fell off.",
        "Wheelie. Pick a passenger; you both give 3.",
        {
          fumble: "Road rash. Finish your drink.",
        },
      ),
    ),
    legendary(
      "miraidon",
      "Miraidon",
      "Miraidon is a robot dragon bike from the future. Predict tomorrow's hangover, then roll d20.",
      d20(
        LEGENDARY_NEED,
        "Electro Drift. Drink 5; your hangover prediction just got worse.",
        "The future's bright. Predict a player's hangover; they drink 3.",
      ),
    ),
  ],
};
