import { clock as battleClock, flip, hold } from "../author";
import {
  gamble,
  ambush,
  clock,
  elite,
  fork,
  GUESSED,
  merchant,
  monster,
  moves,
  pair,
  relic,
  seats,
  shrine,
  trap,
  treasure,
  trial,
  trinket,
  type FloorCards,
  mishap,
} from "./shared";
import { questSecrets } from "./secrets";

// Region 3: the Sunken Coast (Realms, 2026-11-03; was the Drowned
// Taproom, whose card IDs it keeps). A drowned city, sirens, wrecks and a
// barnacled knight. The rivals and the dragon wait after it. Each card
// holds its final text and mechanics (the variety pass and outcome
// rewrites folded in).

export const coast: FloorCards = {
  fights: [
    // The Quest 2.1: a fight settled by one coin.
    monster(
      2,
      "coin-pirates-doubloon",
      "The Pirate's Doubloon",
      "A drowned pirate offers double or nothing on his last doubloon. Flip the coin.",
      "",
      "",
      {
        roll: () =>
          flip(
            "Tails. Nothing, and he keeps your underpants. Drink 5.",
            "Heads. Double! He pays in seaweed. Give 5.",
            true,
          ),
      },
    ),
    // Four seats, four dice.
    {
      ...mishap(
        2,
        "Monster",
        "thirsty-kraken",
        "The Thirsty Kraken",
        "The kraken sips from four glasses at once. Roll four dice.",
      ),
      dice: seats("Four glasses, four sips."),
    },
    monster(
      2,
      "singing-rock",
      "The Singing Rock",
      "A siren on a rock sings 'one more drink', and it's beautiful. Cover your ears, then roll d20.",
      "You swim to her. Finish half your drink.",
      "You stuff your ears with seaweed. Give 5.",
    ),
    // A secret on a clock.
    {
      ...mishap(
        2,
        "Monster",
        "old-sailor",
        "The Old Sailor",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Tell his story; drawer guesses.",
      ),
      secret: questSecrets.oldSailor[0]!,
      secretPool: questSecrets.oldSailor,
      timer: clock(GUESSED),
    },
    monster(
      2,
      "foam-giant",
      "The Foam Giant",
      "A wave of sea foam the size of a ship rises out of the bay. Roll d20.",
      "It washes over you. Drink 5, and wear the mustache.",
      "You blow the top off it. Give 5.",
    ),
    mishap(
      2,
      "Monster",
      "piranha-pool",
      "The Piranha Pool",
      "Piranhas in the tide pool. On three, point at who'd skinny-dip anyway. Most fingers: drink 3.",
    ),
    trial(
      2,
      "merfolk-herald",
      "The Merfolk Herald",
      "The merfolk quiz you: name 7 sea creatures in 12 seconds. Fall short: drink 4.",
      {
        timer: battleClock(
          12,
          "Time! Named 7 sea creatures? Safe. Fell short? Drink 4.",
        ),
      },
    ),
    monster(
      2,
      "ex-letter-eel",
      "The Ex-Letter Eel",
      "An eel whispers: write your ex a letter. Sit on your hands, then roll d20.",
      "You write it. Drink 4, then tell the table what it said.",
      "You bite the eel first. Give 5.",
      { crit: "You send the eel instead. It never writes back. Give 10." },
    ),
    trial(
      2,
      "mimic-barrel",
      "The Mimic Barrel",
      "The mimic demands booze: name 6 beer brands in 10 seconds. Fall short: drink 5.",
      {
        loot: "draught",
        timer: battleClock(
          10,
          "Time! Named 6 beer brands? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    monster(
      2,
      "pirate-ghost",
      "The Pirate Ghost",
      "A drowned pirate wants his rum back. Say 'arr' like you mean it, then roll d20.",
      "He takes it in blood. Drink 5.",
      "You hand him a bottle of grog. He's confused, then grateful. Give 5.",
      {
        jinx: {
          name: "Pirate Tongue",
          rule: "The cursed player ends every sentence with 'arr'. Forgets: drink 1.",
        },
      },
    ),
    trial(
      2,
      "drowned-choir",
      "The Drowned Choir",
      "Hold one continuous note for 15 seconds, no breath. Break early: drink 5.",
      {
        timer: hold(15, "Time! Held all 15 seconds? Safe. Broke early? Drink 5."),
      },
    ),
    trial(
      2,
      "rising-tide",
      "Rising Tide",
      "The tide's at your chin. Hold your breath for 30 seconds. Breathe early: drink 5.",
      {
        timer: hold(30, "Time! Held all 30 seconds? Safe. Breathed early? Drink 5."),
      },
    ),
    trial(
      2,
      "ships-cook",
      "The Ship's Cook",
      "Feed the crew: name 7 real cheeses in 12 seconds. Fall short: drink 5.",
      {
        timer: battleClock(
          12,
          "Time! Named 7 cheeses? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    trial(
      2,
      "sea-shanty",
      "Sea Shanty",
      "Say 6 real words that rhyme with 'ship' in 12 seconds. Fall short: drink 5.",
      {
        timer: battleClock(
          12,
          "Time! Hit 6 real rhymes? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    trap(
      2,
      "rip-current",
      "Rip Current",
      "The shallows turn into a river. Swim with your arms, then roll d20.",
      "Swept away. Drink 4.",
      "You ride it out. Give 3 to whoever's drowning in their drink.",
    ),
    trap(
      2,
      "barnacle-rock",
      "Barnacle Rock",
      "You sat on a rock. Now you can't stand up. Roll d20.",
      "Fused to it. Drink 4, and stay seated until your next turn.",
      "You rip free, mostly. Give 3.",
    ),
    trap(
      2,
      "undertow",
      "The Undertow",
      "You wade in for a shell, and the sea pulls you under. Roll d20.",
      "Swallowed. Drink 4, holding your breath first.",
      "You kick off a rock. Give 3.",
    ),
    mishap(
      2,
      "Trap",
      "whirlpool",
      "The Whirlpool",
      "A whirlpool opens in the bay. Last to spin once in their seat drinks 3.",
    ),
    ambush(
      2,
      "shock-eels",
      "The Shock Eels",
      "Two eels circle your boots, sparking. They are not here to talk. Roll d20.",
      "Zapped twice, in the nipples. Drink 4.",
      "You tie them in a knot. Give 4.",
    ),
    ambush(
      2,
      "merfolk-wedding",
      "The Merfolk Wedding",
      "A merfolk wedding, out of wine. Nobody knows how they'll consummate. Toast, then roll d20.",
      "They take yours. Drink 4.",
      "You find them wine. They cry. Give 4.",
    ),
    mishap(
      2,
      "Monster",
      "kelp-guard",
      "The Kelp Guard",
      "Living kelp asks who looks least like a fish. On three, everyone points. Most fingers: drink 3.",
    ),
    // 2d6, and doubles are a better win.
    monster(
      2,
      "barnacled-knight",
      "The Barnacled Knight",
      "A knight so covered in barnacles he's mostly reef. He wants to arm-wrestle. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "Reefed. Drink 5.",
          "You scrape him off the rock. Arm-wrestle anyone; the loser drinks 5.",
          "He's actually lovely. Everyone else drinks 5 to the knight.",
        ),
      },
    ),
    monster(
      2,
      "jellyfish-bloom",
      "Jellyfish Bloom",
      "A bloom of glowing jellyfish drifts past. Grab one. Roll d6.",
      "",
      "",
      {
        roll: moves(
          [
            "Stung. Drink 5.",
            "Stung twice. Drink 5.",
            "That one was angry. Drink 5.",
          ],
          [
            "It tastes like lime. Give 4.",
            "It glows in your hand. Give 4.",
            "You catch the whole bloom. Everyone else drinks 2.",
          ],
        ),
      },
    ),
    trial(
      2,
      "bail-out",
      "Bail Out",
      "The hull's leaking. Do 15 jumping jacks in 15 seconds. Fall short: drink 5.",
      {
        timer: battleClock(
          15,
          "Time! Hit 15 jumping jacks? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    trap(
      2,
      "floating-wreckage",
      "Floating Wreckage",
      "Wreckage in the shallows, and a barrel is drifting at your knees. Roll d20.",
      "It takes your legs out. Drink 4.",
      "You ride it like a surfboard. Pick someone to stand; they drink 3.",
    ),
    ambush(
      2,
      "lost-fishermen",
      "The Lost Fishermen",
      "Six fishermen, lost at sea since Tuesday, still casting. Cast an imaginary line, then roll d20.",
      "Hooked by the ear. Drink 4.",
      "You point them at the horizon. Give 4.",
    ),
  ],
  finds: [
    relic(
      2,
      "wrecks-chest",
      "The Wreck's Chest",
      "A chest in a shipwreck, chained shut, still dry inside. Pry it open, or leave it.",
      13,
      "Eels. In your pants. Drink 5.",
      "Bone dry, and worth it. Give 5, pirate voice.",
      ["Leave it", "Pry it open"],
      { loot: "shield" },
    ),
    relic(
      2,
      "captains-box",
      "The Captain's Box",
      "The captain's box floats past, lid shut. It's making a noise like a laugh. Open it, or don't.",
      13,
      "It bites your fingers. Drink 5.",
      "Gold, and a lucky coin. Tip someone a sip; they drink 5.",
      ["Don't", "Open it"],
      { loot: "die" },
    ),
    treasure(
      2,
      "message-in-a-bottle",
      "Message in a Bottle",
      "A note inside says SEND NUDES. Read it aloud in a pirate voice.",
      "draught",
    ),
    treasure(
      2,
      "ships-shield",
      "A Ship's Shield",
      "A round shield off a wreck's rail, still painted. Hold it up: everyone says 'ahoy'.",
      "shield",
    ),
    shrine(
      2,
      "sea-cave",
      "The Sea Cave",
      "A dry sea cave and an old sailor's fiddle. Everyone sings a chorus, any chorus.",
    ),
    shrine(
      2,
      "last-dry-rock",
      "The Last Dry Rock",
      "One rock the tide never reached. Sit. Breathe. Everyone toasts dry balls.",
    ),
    merchant(
      2,
      "pearl-diver",
      "The Pearl Diver",
      "A diver in a rusted helmet trades whatever he finds at the bottom of the bay.",
      [
        { label: "Dive · drink 5", loot: "shield" },
        { label: "Hold your breath", cost: 1, loot: "die" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      2,
      "ferryman",
      "The Ferryman",
      "A hooded figure in a rowboat takes you across, for a price, and sells extras.",
      [
        { label: "Fare · drink 5", loot: "revive" },
        { label: "Pay in blood", cost: 1, loot: "smoke" },
        { label: "Walk on" },
      ],
    ),
    fork(
      2,
      "dare-coast",
      "The Sailors' Dare",
      "The sailors bet you won't swim out naked to the wreck at high tide. They're already counting.",
      ["Not tonight", "Swim for it"],
    ),
    fork(
      2,
      "wreck",
      "The Wreck",
      "The cliff path, or through the wreck's hull, with bubbles coming up out of it.",
      ["Cliff path", "Through the wreck"],
    ),
    gamble(
      2,
      "deep-dive",
      "The Deep Dive",
      "Dive for the wreck's treasure. Win, then cash out or dive deeper, harder. Roll d20.",
      "Out of air. Drink 5.",
      "A gold coin. Give 4.",
      ["die", "shield", "revive"],
    ),
    gamble(
      2,
      "mimic-clam",
      "Mimic Clam",
      "A giant clam that opens wider every time, until it bites. Cash out or reach in. Roll d20.",
      "It snaps shut. Drink 5.",
      "A pearl. Give 4.",
      ["draught", "shield", "candy"],
    ),
  ],
  elites: [
    elite(
      2,
      "sea-hag",
      "The Sea Hag",
      "She's been owed since the flood, and she's collecting from you. Roll d20.",
      "Collected. Drink 6.",
      "She pays you in pearls. Hand out 6 like they're pearls.",
      [
        trinket("Sea Hag's Pearl", { heal: 1, hearts: 1 }),
        trinket("Hag's Due", { roll: { boss: 1 }, loot: ["die"] }),
      ],
    ),
    elite(
      2,
      "shark-knight",
      "The Shark Knight",
      "A shark in armor, sharpening his sword on his teeth, is cutting someone down. Roll d20.",
      "It's you. Drink 6.",
      "You punch it on the nose. Give 6 to whoever should be cut off.",
      [
        trinket("Shark Tooth", { roll: { boss: 2 } }),
        trinket("Sharkskin Vest", { hearts: 2 }),
      ],
    ),
    elite(
      2,
      "deep-one",
      "The Deep One",
      "Something under the bay has drunk every wreck's wine for a century. Roll d20.",
      "It drinks you a bit. Drink 6.",
      "You pour it a cup. It sinks back, happy. Give 6.",
      [
        trinket("The Deep Cup", { heal: 1, hurt: { ambush: -1 } }),
        trinket("Deep One's Eye", { crit: 19 }),
      ],
    ),
    elite(
      2,
      "lighthouse-keeper",
      "The Lighthouse Keeper",
      "He hasn't seen a soul in forty years, and he's not letting you leave. Roll d20.",
      "He tells you about the forty years. Drink 6 while someone tells you about theirs.",
      "You fix his light, and he lets you go. Give 6.",
      [
        trinket("Lighthouse Lamp", { roll: { boss: 2 } }),
        trinket("Oilskin Coat", { hearts: 2 }),
      ],
    ),
  ],
  bosses: [],
};
