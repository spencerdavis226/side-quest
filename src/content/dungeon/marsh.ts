import { clock as battleClock, hold } from "../author";
import {
  ambush,
  boss,
  clock,
  d20,
  elite,
  fork,
  gamble,
  GUESSED,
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
import { questSecrets } from "./secrets";

// Region 1, the third way (Realms, 2026-11-03; was the Brewery, whose card
// IDs it keeps): the Marsh. Fog, frogs, leeches, a hag on chicken legs, and
// a hydra with too many opinions. Each card holds its final text and
// mechanics (the variety pass and outcome rewrites folded in).

export const marsh: FloorCards = {
  fights: [
    // A secret on a clock.
    {
      ...mishap(
        6,
        "Monster",
        "bog-hermit",
        "The Bog Hermit",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Rant like him; drawer guesses.",
      ),
      secret: questSecrets.bogHermit[0]!,
      secretPool: questSecrets.bogHermit,
      timer: clock(GUESSED),
    },
    mishap(
      6,
      "Monster",
      "swamp-farts",
      "Swamp Farts",
      "The swamp farts. Then it farts again. Everyone puffs their cheeks; first to laugh drinks 2.",
    ),
    monster(
      6,
      "frog-prince",
      "The Frog Prince",
      "A frog insists he's a prince, and he'd like a kiss. He's mostly warts. Roll d6.",
      "",
      "",
      {
        roll: moves(
          [
            "You kiss him. Warts. Still a frog. Drink 3.",
            "You kiss him again, to be sure. Drink 3.",
          ],
          [
            "You call him 'Your Highness'. Give 2.",
            "You put him back in his pond. Give 3.",
            "You ask to see his crown. He leaves. Give 3.",
            "He turns into a prince, briefly. Everyone else drinks 1.",
          ],
        ),
      },
    ),
    trial(
      6,
      "mud-golem",
      "The Mud Golem",
      "Sinking in muck. Stand up and sit back down on one leg, no hands. Touch down: drink 3.",
    ),
    monster(
      6,
      "bog-body",
      "The Bog Body",
      "A bog body sits up and asks if it's still hot. Look it over, nod slowly, then roll d20.",
      "You tell it the truth. Drink 3.",
      "You lie beautifully. Give 3, then lie to someone about their outfit.",
      {
        crit: "You call it radiant, and it finally lies back down. Give 6.",
        jinx: {
          name: "Second Opinion",
          rule: "Anyone who agrees with the cursed player drinks 1.",
        },
      },
    ),
    // Four seats, four dice.
    {
      ...mishap(
        6,
        "Monster",
        "leeches",
        "Leeches",
        "Leeches in the water, and they've found the table. Roll four dice.",
      ),
      dice: seats("They latch onto four seats."),
    },
    monster(
      6,
      "bog-hag",
      "The Bog Hag",
      "She lives in a hut on chicken legs and hates visitors. Make your ugliest face, then roll d20.",
      "She makes it uglier. Drink 3.",
      "She's charmed, and lets you by. Give 3.",
      {
        fumble: "Your face stays like that. Drink 6 while the table watches.",
      },
    ),
    // 2d6, and doubles are a better win.
    monster(
      6,
      "lizard-warrior",
      "The Lizard Warrior",
      "A lizardfolk warrior, fast as a snake, in a loincloth that's losing the fight. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "Bitten. Drink 3.",
          "You disarm him. Karate-chop the air, then give 2.",
          "You become the lizard. Everyone else drinks 3, silently.",
        ),
        loot: "die",
      },
    ),
    trial(
      6,
      "crabs",
      "Crabs",
      "A giant crab snaps at your shins. Hold a plank for 25 seconds. Drop early: drink 3.",
      { timer: hold(25, "Time! Held the plank? Safe. Dropped early? Drink 3.") },
    ),
    mishap(
      6,
      "Monster",
      "toad-auction",
      "The Toad Auction",
      "A toad auctions a jar of swamp piss. Bid sips clockwise; top bidder drinks the bid and gives 5.",
    ),
    trial(
      6,
      "five-swamp-things",
      "Five Swamp Things",
      "Name 6 real animals that live in a swamp in 12 seconds. Fall short: drink 3.",
      {
        timer: battleClock(
          12,
          "Time! Named 6 swamp animals? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    trial(
      6,
      "ferrymans-song",
      "The Ferryman's Song",
      "The ferryman wants a shanty. Hold one note for 12 seconds, no breath. Break: drink 3.",
      {
        timer: hold(12, "Time! Held all 12 seconds? Safe. Broke early? Drink 3."),
      },
    ),
    trial(
      6,
      "hags-riddle",
      "The Hag's Riddle",
      "Bog hag's quiz: name 6 creatures from myth or folklore in 12 seconds. Miss: drink 3.",
      {
        timer: battleClock(
          12,
          "Time! Named 6 mythical creatures? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    trial(
      6,
      "stepping-stones",
      "Stepping Stones",
      "Balance on tiptoes, arms straight overhead, for 20 seconds. Heels drop: drink 3.",
      {
        timer: hold(
          20,
          "Time! Stayed on tiptoes? Safe. Heels dropped? Drink 3.",
        ),
      },
    ),
    trap(
      6,
      "popping-pods",
      "Popping Pods",
      "A field of seed pods, ripe and ready to burst. Roll d20.",
      "Seed everywhere. Drink 2.",
      "You dive behind a log. Give 2 to whoever got splashed.",
    ),
    trap(
      6,
      "sinking-bank",
      "The Sinking Bank",
      "The bank under your feet starts sliding into the water. Jump, then roll d20.",
      "Into the water. Drink 2.",
      "You surf it out. Give 2 to whoever would have panicked.",
    ),
    // A hidden fuse.
    trap(
      6,
      "quicksand",
      "Quicksand",
      "The path turns to quicksand under your boots. Roll d20.",
      "Down on your knees, and everyone's staring. Drink 2.",
      "You moonwalk across. Moonwalk to your seat, then give 2.",
    ),
    ambush(
      6,
      "frog-choir",
      "The Frog Choir",
      "A choir of frogs wants you to join in. Croak a note, then roll d20.",
      "You're in the choir now. Drink 2.",
      "You out-croak them. Give 2.",
    ),
    ambush(
      6,
      "bog-imps",
      "Bog Imps",
      "Two bog imps shitting in the reeds saw you see them. Whistle innocently, then roll d20.",
      "Hush money. Drink 2.",
      "They pay you to forget. Give 2.",
    ),
    mishap(
      6,
      "Monster",
      "lost-fisherman",
      "The Lost Fisherman",
      "A fisherman is lost in the fog. On three, point at who'd find him first. Most fingers: give 2.",
    ),
    monster(
      6,
      "fog-wraith",
      "The Fog Wraith",
      "A ghost made of marsh fog. You can't see through it, or around it. Roll d20.",
      "It smells like a fart. It is one. Drink 3.",
      "You wave it away. Give 3 to whoever looks foggiest right now.",
    ),
    monster(
      6,
      "gator",
      "The Gator",
      "An alligator, very calm, until it isn't. Roll d6.",
      "",
      "",
      {
        roll: moves(
          ["Snap. Drink 3.", "It rolls you. Drink 3."],
          [
            "You dodge. Give 2.",
            "You hold its jaws shut. Give 3.",
            "You ride it to shore. Give 3.",
            "It takes a liking to you. Everyone else drinks 1.",
          ],
        ),
      },
    ),
    trial(
      6,
      "snail-rhyme",
      "The Snail Rhyme",
      "Say 'six slimy snails slid slowly south' three times clean. Trip up: drink 3.",
    ),
    trap(
      6,
      "one-eyed-snake",
      "The One-Eyed Snake",
      "A water snake whips across the path. Roll d20 to jump it.",
      "It wraps your ankles. Drink 2.",
      "You leap it. Give 2 to whoever jumped.",
    ),
    ambush(
      6,
      "hags-tea-party",
      "The Hags' Tea Party",
      "Three hags having tea want your opinion of their brew. All of it. Roll d20.",
      "You give it. Drink 2.",
      "You say 'it's very you', and they cackle off. Give 2.",
    ),
  ],
  finds: [
    gamble(
      6,
      "lily-pad-hop",
      "Lily Pad Hop",
      "Hop across the lily pads for a prize. Win, then cash out or hop again, harder. Roll d20.",
      "Splash. Drink 3.",
      "A safe landing. Give 2.",
      ["draught", "shield", "die"],
    ),
    relic(
      6,
      "glowing-pool",
      "The Glowing Pool",
      "A pool of water glowing green. Drink from it, or leave it.",
      11,
      "It was mostly frog piss. Drink 4.",
      "It's incredible. Name the pool, then give 3.",
      ["Leave it", "Drink it"],
      { loot: "draught" },
    ),
    relic(
      6,
      "sunken-chest-marsh",
      "The Sunken Chest",
      "A chest half-sunk in the mud, chained, and something inside it hums. Break in, or don't.",
      12,
      "Something bites on the way in. Drink 4.",
      "A shield, and it's dry. Give 3 to whoever's coldest.",
      ["Don't", "Break in"],
      { loot: "shield" },
    ),
    treasure(
      6,
      "smugglers-jar",
      "A Smuggler's Jar",
      "A sealed jar in the reeds, and a lucky coin inside it. Flip a pretend coin and call it.",
      "die",
    ),
    treasure(
      6,
      "herbalists-hut",
      "The Herbalist's Hut",
      "An empty hut with one potion on the shelf, labeled YOURS. Say thank you to nobody, and keep it.",
      "draught",
    ),
    shrine(
      6,
      "fireflies",
      "The Fireflies",
      "Fireflies, blinking out of time. They're shitfaced. Everyone toasts their left neighbor.",
    ),
    merchant(
      6,
      "hags-apprentice",
      "The Hag's Apprentice",
      "The hag's apprentice is selling off her potions while she's out.",
      [
        { label: "Buy · drink 3", loot: "draught" },
        { label: "Give her blood", cost: 1, loot: "shield" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      6,
      "eel-seller",
      "The Eel Seller",
      "He sells eels out of his trench coat. One isn't an eel. Agree they're the best eels.",
      [
        { label: "Agree · drink 2", loot: "round" },
        { label: "Wrestle an eel", cost: 2, loot: "candy" },
        { label: "Walk on" },
      ],
    ),
    fork(
      6,
      "dare-marsh",
      "The Bog Dare",
      "The bog folk dare you to cross the rotten plank bridge at night. Nobody ever has.",
      ["Decline politely", "Take the dare"],
    ),
    fork(
      6,
      "ferry",
      "The Ferry",
      "Wade the shallows, or ride the ferry toward the noisy shore.",
      ["Wade", "Ride the ferry"],
    ),
    gamble(
      6,
      "frog-racing",
      "Frog Racing",
      "The bog folk race frogs for prizes. Win, then cash out or bet again, harder. Roll d20.",
      "Your frog wanders off. Drink 3.",
      "Your frog wins. Give 2.",
      ["shield", "die", "candy"],
    ),
    gamble(
      6,
      "mimic-wishing-toad",
      "The Wishing Toad",
      "A giant toad burps up prizes until it burps up you. Cash out or poke it again. Roll d20.",
      "It swallows your hand. Drink 3.",
      "It burps. Give 2.",
      ["draught", "shield", "revive"],
    ),
  ],
  elites: [
    elite(
      6,
      "swamp-witch",
      "The Swamp Witch",
      "Forty years in the bog, and you just called her cauldron 'fine'. Roll d20.",
      "She makes you drink the whole pot. Drink 4.",
      "You call it her best. She weeps. Give 4.",
      [
        trinket("Witch's Ladle", { roll: { boss: 1, monster: 1 } }),
        trinket("Toadskin Apron", { hearts: 2 }),
      ],
    ),
    elite(
      6,
      "thing-in-the-peat",
      "The Thing in the Peat",
      "Something has slept in the peat for a thousand years. It's awake. Roll d20.",
      "It's very old and very strong. Drink 4.",
      "You bury it again. Give 4 to the oldest player here.",
      [
        trinket("Ancient Amulet", { hearts: 1, heal: 1 }),
        trinket("Bog Iron Blade", { roll: { monster: 2 } }),
      ],
    ),
    elite(
      6,
      "lizard-king",
      "The Lizard King",
      "The lizardfolk's king wants the marsh, one boardwalk at a time. Roll d20.",
      "He takes your boardwalk. Drink 4.",
      "You take his. Steal a sip of someone's drink; they drink 4.",
      [
        trinket("Lucky Scale", { crit: 19 }),
        trinket("Scaled Pack", { satchel: 4, loot: ["shield"] }),
      ],
    ),
    elite(
      6,
      "leech-queen",
      "The Leech Queen",
      "She's fed on every traveler since 1098, and she likes your type. Roll d20.",
      "She latches on. Enjoy the anemia. Drink 4.",
      "She asks your blood type. Make one up out loud, then give 4.",
      [
        trinket("Queen's Fang", { hearts: 1, roll: { boss: 1 } }),
        trinket("Healing Leech", { heal: 1 }),
      ],
    ),
  ],
  bosses: [
    boss(
      6,
      "bog-hydra",
      "The Bog Hydra",
      "Five heads, all hungry, and two of them aren't speaking. Roll d20.",
      d20(
        BOSS_NEED[0],
        "A head gets you. Drink 4.",
        "You cut one off. Two grow back, slower. Give 5.",
        { crit: "You tie two heads in a knot. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Hydra Hide", { hurt: { trap: -1 } }),
          trinket("Hydra Heart", { hearts: 2 }),
        ],
      },
    ),
    boss(
      6,
      "frog-king",
      "The Frog King",
      `A cart-sized frog in a crown. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[0],
        "He sits on you, naked. Drink 4.",
        "You knock his crown into the bog. Give 5.",
        { fumble: "He swallows you. Finish your drink." },
      ),
      {
        drops: [
          trinket("Frog Crown", { roll: { boss: 2 } }),
          trinket("Lily-Pad Pack", { satchel: 4 }),
        ],
      },
    ),
    boss(
      6,
      "drowned-lich",
      "The Drowned Lich",
      "A lich who sank in the marsh and has been complaining ever since. Roll d20.",
      d20(
        BOSS_NEED[0],
        "He complains until you drown. Drink 4.",
        "You fall asleep, and it bores him to death. Give 5.",
        { crit: "You out-complain him. Everyone else drinks 3." },
      ),
      {
        jinx: {
          name: "Moist",
          rule: "Nobody says 'wet'; it's 'moist'. Slip: drink 1.",
        },
        drops: [
          trinket("Lich's Rosary", { heal: 1 }),
          trinket("Drowned Crown", { crit: 19 }),
        ],
      },
    ),
    boss(
      6,
      "marsh-serpent",
      "The Marsh Serpent",
      `Eight coils, each as thick as a tree. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[0],
        "Squeezed. Drink 4.",
        "You tie its coils in a knot. Give 5.",
        { fumble: "It pulls you under. Finish your drink." },
      ),
      {
        drops: [
          trinket("Serpent's Hoard", { loot: ["draught", "draught"] }),
          trinket("Serpent's Eye", { roll: { ambush: 2 }, loot: ["smoke"] }),
        ],
      },
    ),
    boss(
      6,
      "baron-of-the-bog",
      "The Baron of the Bog",
      "He drained half the marsh for a manor, and he's pissing on you to celebrate. Roll d20.",
      d20(
        BOSS_NEED[0],
        "He sprays you. It isn't bog water. Drink 4.",
        "You read his deed. The marsh owns him. Give 5.",
        { crit: "You flood the manor. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Baron's Purse", { loot: ["round", "die"] }),
          trinket("Baron's Cloak", { hurt: { boss: -1 } }),
        ],
      },
    ),
  ],
};
