import { clock, flip, hold } from "../author";
import {
  gamble,
  ambush,
  boss,
  d20,
  elite,
  fork,
  fuse,
  merchant,
  monster,
  moves,
  pair,
  relic,
  seats,
  shrine,
  SIDE_BETS,
  trap,
  treasure,
  trial,
  trinket,
  BOSS_NEED,
  type FloorCards,
  mishap,
} from "./shared";

// Region 2, the other way (Realms, 2026-11-03; was the Sewers, whose card
// IDs it keeps): the Goblin Mines. Tunnels, carts, blasting powder, and a
// goblin king on a throne of stolen pans. Each card holds its final text
// and mechanics (the variety pass and outcome rewrites folded in).

export const mines: FloorCards = {
  fights: [
    // The Quest 2.1: a fight settled by one coin.
    monster(
      4,
      "coin-goblins-wager",
      "The Goblin's Wager",
      "A goblin bets his pants against yours on one flip. Shake on it, then flip the coin.",
      "",
      "",
      {
        roll: () =>
          flip(
            "Tails. He takes your pants, and they suit him. Drink 4.",
            "Heads. You win pants that smell of goblin. Give 4.",
            true,
          ),
      },
    ),
    monster(
      4,
      "goblin-sappers",
      "Goblin Sappers",
      "Three goblins with a barrel of blasting powder and one match. Roll d20.",
      "Boom. Drink 4, and do the explosion with your hands.",
      "You blow out the match. Give 4.",
    ),
    mishap(
      4,
      "Monster",
      "mimic-cart",
      "The Mimic Cart",
      "On three, point at who'd climb into a mine cart that licks its lips. Most fingers: drink 3.",
    ),
    monster(
      4,
      "goblin-miner",
      "The Goblin Miner",
      "A goblin in a lamp-helmet who loves it down here. Loves it. Roll d20.",
      "He headbutts you in the nuts, helmet and all. Drink 4.",
      "You blow out his lamp. He leaves something smoky behind. Give 3.",
      { loot: "smoke" },
    ),
    mishap(
      4,
      "Monster",
      "rock-troll",
      "The Rock Troll",
      "A rock troll wants a flex-off. Everyone flexes; the table picks the weakest flex. They drink 3.",
    ),
    trial(
      4,
      "hungry-goblin",
      "The Hungry Goblin",
      "Feed the goblin: recite everyone's drink in seat order in 15s. Miss one: drink 4.",
      {
        timer: clock(
          15,
          "Time! Named everyone's drink? Safe. Missed one? Drink 4.",
        ),
      },
    ),
    monster(
      4,
      "goblin-alchemist",
      "The Goblin Alchemist",
      "She brews in the miners' piss bucket and offers you a sip. Hold your nose, then roll d20.",
      "You sip. Drink 3 and say it tasted fine.",
      "You pour it back. Give 4.",
      {
        fumble: "You sip, and ask for seconds. Drink 6 and say it was lovely.",
      },
    ),
    monster(
      4,
      "ooze-pup",
      "Ooze Pup",
      "A baby ooze of mine slime and something worse. It thinks you're its mother. Roll d20.",
      "It clings. Drink 3.",
      "You scrape it off. Give 4, and make the noise.",
    ),
    // Four seats, four dice.
    {
      ...mishap(
        4,
        "Monster",
        "four-armed-ogre",
        "The Four-Armed Ogre",
        "The four-armed ogre arm-wrestles the table, clockwise. Roll four dice.",
      ),
      dice: seats("Four arms pinned."),
    },
    monster(
      4,
      "old-dwarf",
      "The Old Dwarf",
      "A dwarf who trained four heroes and got nothing for it. He wants a fight. Roll d6.",
      "",
      "",
      {
        roll: moves(
          ["Hammered. Drink 4.", "He lectures you on gratitude. Drink 4."],
          [
            "You bow first. He respects it. Give 3.",
            "You flip him over his anvil. Give 4.",
            "You thank him. He cries. Give 4.",
            "You do a perfect axe spin. Everyone else drinks 2.",
          ],
        ),
      },
    ),
    trial(
      4,
      "echo-cave",
      "The Echo Cave",
      "The cave mocks you. Say 'unique New York' five times clean. Trip up: drink 4.",
      {
        jinx: {
          name: "Bat Signal",
          rule: "Whenever the cursed player points at the ceiling, the last to copy drinks 1.",
        },
      },
    ),
    trial(
      4,
      "troll-stench",
      "Troll Stench",
      "Outrun the troll's fart: do 12 push-ups in 20 seconds. Fall short: drink 4.",
      { timer: clock(20, "Time! Hit 12 push-ups? Safe. Fell short? Drink 4.") },
    ),
    trial(
      4,
      "crawlspace",
      "The Crawlspace",
      "Tunnel squeeze: hold a V-sit, feet off the floor, for 20 seconds. Drop: drink 4.",
      {
        timer: hold(20, "Time! Feet stayed up? Safe. Touched down early? Drink 4."),
      },
    ),
    trial(
      4,
      "spell-the-mine",
      "Spell the Mine",
      "Say a real word for each letter of GOBLIN in order in 10 seconds. Slip: drink 4.",
      {
        timer: clock(
          10,
          "Time! Finished G-O-B-L-I-N? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    trial(
      4,
      "mine-cart-race",
      "Mine Cart Race",
      "Count the ore carts: count down from 40 by fours to 0 in 15s. Slip: drink 4.",
      {
        timer: clock(
          15,
          "Time! Hit 0 cleanly? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    // A hidden fuse.
    {
      ...mishap(
        4,
        "Trap",
        "powder-keg",
        "The Powder Keg",
        "Light the fuse. Pass the phone clockwise, naming a gemstone. The keg blows on whoever holds it.",
      ),
      timer: fuse("Boom. Whoever is holding the phone drinks 3."),
    },
    trap(
      4,
      "loose-rail",
      "The Loose Rail",
      "The rail under your foot isn't attached to anything. Roll d20.",
      "One leg down a shaft. Drink 3 on one leg.",
      "You hop off. Give 2.",
    ),
    trap(
      4,
      "fire-damp",
      "Fire Damp",
      "Somebody farted, then lit a torch. Down here. Roll d20.",
      "Whoomph. Drink 3, and pat out your hair.",
      "You dive into a puddle. Give 2 to whoever you blame.",
    ),
    trap(
      4,
      "ore-chute",
      "The Ore Chute",
      "The floor tilts into an ore chute. Lean back in your chair, then roll d20.",
      "Down the chute, face first. Drink 3.",
      "You surf it. Give 2 to the worst surfer here.",
    ),
    ambush(
      4,
      "kobold-conga",
      "The Kobold Conga",
      "The kobolds are doing a conga line, and now you're in it. Roll d20.",
      "You conga'd. Drink 3, and lead a conga to the door.",
      "You break the line. Give 3.",
    ),
    ambush(
      4,
      "goblin-gang",
      "The Goblin Gang",
      "Three goblins in stolen armor, one with a very small dagger. Snap your fingers, then roll d20.",
      "They take your purse. Drink 3.",
      "You out-cool them. Give 3.",
    ),
    // A secret on a clock.
    // 2d6, and doubles are a better win.
    monster(
      4,
      "goblin-boss",
      "The Goblin Boss",
      "A goblin in a big hat says that's a nice drink. Shame if something happened to it. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "Something happens to it. Drink 4.",
          "You make him an offer. Pick someone to kiss your ring or drink 4.",
          "He makes you the boss. Everyone else kisses your ring or drinks 4.",
        ),
      },
    ),
    // Four seats, four dice.
    {
      ...mishap(
        4,
        "Monster",
        "tunnel-spider",
        "The Tunnel Spider",
        "Eight legs out of eight tunnels, reaching for drinks. Roll four dice.",
      ),
      dice: seats("It steals from four glasses."),
    },
    trial(
      4,
      "hold-your-breath",
      "Hold Your Breath",
      "Choke down the fumes: hold your breath for 25 seconds. Breathe early: drink 4.",
      {
        timer: hold(25, "Time! Held all 25 seconds? Safe. Breathed early? Drink 4."),
      },
    ),
    trap(
      4,
      "falling-rocks",
      "Falling Rocks",
      "A rock is working itself loose from the ceiling right above you. Roll d20.",
      "It lands on your foot. Drink 3.",
      "You catch it like a ball. Toss the rock to someone; they drink 3.",
    ),
    ambush(
      4,
      "virgin-adventurers",
      "Virgin Adventurers",
      "Four virgin adventurers are sure you're the monster at the end of their quest. Roll d20.",
      "A wooden sword to the face. Drink 3, then growl.",
      "You surrender, and they leave happy. Give 3.",
    ),
  ],
  finds: [
    relic(
      4,
      "glint-in-the-rock",
      "A Glint in the Rock",
      "Something gold in a crack in the wall. Reach in, or don't.",
      12,
      "Something reaches back. Drink 4.",
      "A ring, and a sealed potion. Propose to someone; they drink 4.",
      ["Don't", "Reach in"],
      { loot: "draught" },
    ),
    relic(
      4,
      "lost-strongbox",
      "The Lost Strongbox",
      "A strongbox bobbing in a flooded shaft. It could be anything. Fish it out, or let it go.",
      12,
      "It's a turd. A big one. Drink 4.",
      "Gold, and a smoke bomb. Make it rain on someone; they drink 4.",
      ["Let it go", "Fish it out"],
      {
        loot: "smoke",
        jinx: {
          name: "Cave Hands",
          rule: "The cursed player drinks with no hands. Caught using one: drink 1.",
        },
      },
    ),
    treasure(
      4,
      "dead-miners-purse",
      "A Dead Miner's Purse",
      "A dead miner's purse, somehow dry: and a sellsword's contract. The drawer signs it in the air.",
      "round",
    ),
    treasure(
      4,
      "tool-shed",
      "The Tool Shed",
      "A miner's helmet on a hook, and a flask of something brown. Put the helmet on: tap your head twice.",
      "shield",
    ),
    treasure(
      4,
      "dwarfs-stash",
      "The Dwarf's Stash",
      "Behind a loose stone, a dwarf's stash and one lucky coin. Knock twice on the table to thank him.",
      "die",
    ),
    shrine(
      4,
      "air-shaft",
      "The Air Shaft",
      "A shaft overhead and real moonlight. Everyone looks up and makes a wish.",
    ),
    merchant(
      4,
      "mole-man",
      "The Mole Man",
      "A man who lives down here sells whatever falls down the shafts. He takes drinks, or blood.",
      [
        { label: "Pay · drink 4", loot: "draught" },
        { label: "Pay in blood", cost: 1, loot: "smoke" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      4,
      "kobold-dealer",
      "The Kobold Dealer",
      "A kobold dealer: uppers, downers, potions and one very old book.",
      [
        { label: "Pills · drink 4", loot: "shield" },
        { label: "The old book", cost: 2, loot: "candy" },
        { label: "Walk on" },
      ],
    ),
    fork(
      4,
      "cry-for-help-mines",
      "A Miner's Cry",
      "A miner's voice from a collapsed tunnel: 'Help! And bring snacks.'",
      ["Mark it, move on", "Dig him out"],
    ),
    fork(
      4,
      "flooded-shaft",
      "The Flooded Shaft",
      "A dry tunnel, or the flooded shaft, where something big just splashed.",
      ["Dry tunnel", "Flooded shaft"],
    ),
    gamble(
      4,
      "gem-wheel",
      "The Gem Wheel",
      "A dwarf's wheel of gems, still spinning. Win, then cash out or spin again. Roll d20.",
      "It flings a rock at you. Drink 4.",
      "Gems, small ones. Give 3.",
      ["die", "draught", "shield"],
    ),
    gamble(
      4,
      "mimic-mine-cart",
      "Mimic Mine Cart",
      "A mine cart that spits out loot until it bites. Cash out or knock again. Roll d20.",
      "It bites. Drink 4.",
      "It spits up a prize. Give 3.",
      ["draught", "shield", "revive"],
    ),
    gamble(
      4,
      "rat-race-mines",
      "The Rat Race",
      "Bet on a rat in the goblins' race. Win, then cash out or bet again, harder. Roll d20.",
      "Your rat sits down. Drink 4.",
      "Your rat wins by a whisker. Give 3.",
      ["smoke", "round", "candy"],
    ),
  ],
  elites: [
    elite(
      4,
      "ore-golem",
      "The Ore Golem",
      "Every bit of ore the goblins ever dropped, fused into one angry golem. Roll d20.",
      "It falls on you. Drink 5.",
      "You knock out its core. Inside: something shiny. Don't ask. Give 5.",
      [
        trinket("Golden Pick", { roll: { ambush: 2, boss: 1 } }),
        trinket("Ore Heart", { hearts: 2 }),
      ],
    ),
    elite(
      4,
      "kobold-captain",
      "The Kobold Captain",
      "A kobold in a captain's hat with a tiny cutlass and a big grudge. Roll d20.",
      "Keelhauled, somehow, underground. Drink 5, and say 'aye aye, captain'.",
      "You take his hat and his cart. Give 5.",
      [
        trinket("Captain's Hat", { satchel: 4, loot: ["die"] }),
        trinket("Tiny Cutlass", { roll: { monster: 2 } }),
      ],
    ),
    elite(
      4,
      "goblin-kingpin",
      "The Goblin Kingpin",
      "He runs every tunnel from here to the river, and he's heard about you. Roll d20.",
      "You owe him now. Drink 5.",
      "You flip him. He works for you now. Give 5.",
      [
        trinket("Kingpin's Ring", { hearts: 2, roll: { monster: 1 } }),
        trinket("Kingpin's Ledger", {
          satchel: 4,
          loot: ["smoke", "draught"],
        }),
      ],
    ),
    elite(
      4,
      "deep-siren",
      "The Deep Siren",
      "She sings from the flooded shaft, badly, and every miner follows anyway. Roll d20.",
      "You follow. Drink 5, and hum her song.",
      "You cover your ears and sing louder. Give 5.",
      [
        trinket("Siren Song", { roll: { elite: 2, boss: 1 } }),
        trinket("Wax Earplugs", { hurt: { trap: -1, ambush: -1 } }),
      ],
    ),
  ],
  bosses: [
    boss(
      4,
      "goblin-king",
      "The Goblin King",
      `A goblin king on a throne of pans. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "He has you pelted with spoons. Drink 5.",
        "You knock over his throne. Give 4.",
        { crit: "You steal his crown. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Pot Helm", { hearts: 3 }),
          trinket("Pan Armor", { hurt: { monster: -1, trap: -1 } }),
        ],
      },
    ),
    boss(
      4,
      "ogre-foreman",
      "The Ogre Foreman",
      `An ogre with a whip and a quota. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "He doesn't like your face. Or your mom's. Drink 5.",
        "You bowl him over with a mine cart. Give 4.",
        { crit: "He falls down a shaft. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Foreman's Apron", { hearts: 1, roll: { trap: 2 } }),
          trinket("Foreman's Whip", { roll: { boss: 2 } }),
        ],
      },
    ),
    boss(
      4,
      "mine-lord",
      "The Mine Lord",
      "A dwarf lord crowned in gold, mad with greed, sure you're a thief. Roll d20.",
      d20(
        BOSS_NEED[1],
        "He hits you with a gold bar. Drink 5.",
        "You snap his scepter. Give 4.",
        { fumble: "He crowns you, and now you're mad too. Finish your drink." },
      ),
      {
        jinx: {
          name: "No Pointing",
          rule: "Nobody points at anything. Slip: drink 1.",
        },
        drops: [
          trinket("Mine Lord's Shield", {
            hurt: { trap: -1 },
            loot: ["shield"],
          }),
          trinket("Gilded Mail", { hearts: 2 }),
        ],
      },
    ),
    boss(
      4,
      "mother-of-goblins",
      "Mother of Goblins",
      "The goblins' mother has heard what you did to her boys. Roll d20.",
      d20(
        BOSS_NEED[1],
        "She sits on you, gently, for an hour. Drink 5.",
        "You apologize to her face. She weeps. Give 4.",
        { fumble: "She adopts you. Finish your drink, then call her mom." },
      ),
      {
        drops: [
          trinket("Mother's Shawl", { hurt: { monster: -1, ambush: -1 } }),
          trinket("Mother's Lullaby", { heal: 1, loot: ["draught"] }),
        ],
      },
    ),
    boss(
      4,
      "rock-worm",
      "The Rock Worm",
      "Eighty years in the tunnels, and now it's as long as the mountain. Roll d20.",
      d20(
        BOSS_NEED[1],
        "It wraps around you twice. Drink 5.",
        "You tie it in a knot. Give 4.",
        { crit: "You tie it in a bow. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Worm Lure", { roll: { elite: 2, relic: 2 } }),
          trinket("Worm Ring", { hearts: 1, roll: { monster: 1 } }),
        ],
      },
    ),
  ],
};
