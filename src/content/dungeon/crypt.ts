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

// Region 2: the Haunted Crypt (Realms, 2026-11-03; was the Catacombs, whose
// card IDs it keeps). Bones, ghosts with unfinished business, and a lich
// who keeps his soul in a cup. Each card holds its final text and
// mechanics (the variety pass and outcome rewrites folded in).

export const crypt: FloorCards = {
  fights: [
    // The Quest 2.1: a fight settled by one coin.
    monster(
      1,
      "coin-charons-obol",
      "Charon's Obol",
      "The dead want a coin for the crossing, and they call it in the air. Flip the coin.",
      "",
      "",
      {
        roll: () =>
          flip(
            "Tails. They called it. Drink 4.",
            "Heads. They called it wrong. Give 4 to whoever looks deadest.",
            true,
          ),
      },
    ),
    monster(
      1,
      "wedding-ghosts",
      "The Wedding Ghosts",
      "A wedding party from 1498 that died before the wedding night. They want one more dance. Roll d20.",
      "You're in the dance. Drink 4 and give the worst wedding toast you can.",
      "You lay them to rest with a song. Give 4.",
    ),
    monster(
      1,
      "left-on-read",
      "The Ghosted Wraith",
      "A wraith with a list of everyone who ghosted it, and it reads the list aloud. Roll d20.",
      "Your name is on it, twice. Drink 4.",
      "You read it a longer list. Give 4 to whoever holds the oldest grudge.",
      { fumble: "It reads the ones you did. Finish your drink." },
    ),
    monster(
      1,
      "skeleton-butler",
      "The Skeleton Butler",
      "A skeleton butler insists on announcing you, and gets your name wrong. Roll d20.",
      "Announced as 'Sir Smallcock'. Drink 4.",
      "You correct him with dignity. Rename someone; they drink 4.",
    ),
    trial(
      1,
      "vampire-bat",
      "The Vampire Bat",
      "A vampire bat locks onto you. Don't blink for 20 seconds. Blink early: drink 3.",
      { timer: hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 3.") },
    ),
    monster(
      1,
      "fortune-teller",
      "The Fortune Teller",
      "A dead fortune teller reads your palm and your diary. Cross your fingers, then roll d20.",
      "Doomed. Drink 3, and read your last sent text aloud.",
      "You flip her table. Give 4.",
      {
        crit: "You read her fortune back to her. She's impressed. Give 8.",
      },
    ),
    monster(
      1,
      "virgin-hunter",
      "The Virgin Hunter",
      "A vampire who only drinks from virgins. Say 'I'm no virgin' twice, then roll d20.",
      "He doesn't believe you. Drink 4.",
      "Garlic to the face. He drops something. Give 3.",
      { loot: "die" },
    ),
    monster(
      1,
      "bone-centipede",
      "The Bone Centipede",
      "Something with a hundred bony legs and no manners. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "It crawls up your pant leg. Drink 4, and shake it out.",
          "You stomp it flat. Give 4.",
          "A pair! You stomp it with both feet. Everyone else drinks 2.",
        ),
      },
    ),
    mishap(
      1,
      "Monster",
      "die-a-virgin",
      "Die a Virgin",
      "On three, point at who'll die a virgin, mummified. Most fingers: drink 3.",
    ),
    trial(
      1,
      "lichs-scribe",
      "The Lich's Scribe",
      "Eyes shut, spell 'skeleton' backwards with no restarts. Misspell: drink 4.",
      {
        jinx: {
          name: "Question Master",
          rule: "Anyone who answers a question from the cursed player drinks 1.",
        },
      },
    ),
    trial(
      1,
      "tomb-of-silence",
      "Tomb of Silence",
      "Dead quiet in the tomb. Hold your breath for 25 seconds. Breathe early: drink 4.",
      {
        timer: hold(25, "Time! Held all 25 seconds? Safe. Breathed early? Drink 4."),
      },
    ),
    trial(
      1,
      "bone-tower",
      "The Bone Tower",
      "Bone-steady hands: hold a full drink at arm's length for 25 seconds. Drop: drink 4.",
      {
        timer: hold(25, "Time! Held it steady? Safe. Lowered early? Drink 4."),
      },
    ),
    trial(
      1,
      "backwards-chant",
      "Backwards Chant",
      "Wake the dead: say the alphabet from Z to A in 20 seconds. Slip: drink 4.",
      {
        timer: clock(
          20,
          "Time! Hit A cleanly? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    trial(
      1,
      "seance",
      "The Séance",
      "Summon the dead: name 6 horror movies in 12 seconds. Fall short: drink 4.",
      {
        timer: clock(12, "Time! Named 6 horror movies? Safe. Fell short? Drink 4."),
      },
    ),
    mishap(
      1,
      "Trap",
      "collapsing-floor",
      "Collapsing Floor",
      "The floor gives way. Last to grab the edge of the table with both hands drinks 2.",
    ),
    trap(
      1,
      "dart-wall",
      "Dart Wall",
      "Little holes in both walls. Then a click. Roll d20.",
      "Darted, right in the asshole. Drink 3 standing.",
      "You limbo under them. Give 2.",
    ),
    trap(
      1,
      "fog-of-regret",
      "Fog of Regret",
      "A green fog that smells like your worst night ever. Roll d20.",
      "Flashbacks. Drink 3.",
      "You hold your breath. Give 2 to whoever had the worst night.",
      {
        jinx: {
          name: "Flashback",
          rule: "The cursed player shudders at every drink. Forgets: drink 1.",
        },
      },
    ),
    trap(
      1,
      "rolling-skull",
      "Rolling Skull",
      "A giant stone skull rolls down the corridor. Everyone hums doom music while you roll d20.",
      "It rolls you flat. Drink 3.",
      "You dive into a side tomb. Give 2, and take a bow.",
    ),
    ambush(
      1,
      "skeleton-crew",
      "Skeleton Crew",
      "A skeleton crew wants a toast off a femur. Rattle your bone, then roll d20.",
      "Off the femur. Drink 3.",
      "You knock their bones loose. Give 3.",
    ),
    ambush(
      1,
      "ghoul-choir",
      "The Ghoul Choir",
      "Twelve ghouls singing your name, off key. Hum one note with them, then roll d20.",
      "You join in. Drink 3.",
      "You conduct them into a wall. Give 3.",
    ),
    // A hidden fuse.
    {
      ...mishap(
        1,
        "Monster",
        "zombie-lodger",
        "The Zombie Lodger",
        "Light the fuse. Pass the phone clockwise, naming a skipped chore. The zombie bites whoever holds it.",
      ),
      timer: fuse("It bites. Whoever is holding the phone drinks 3."),
    },
    // 2d6, and doubles are a better win.
    monster(
      1,
      "ghoul-knight",
      "The Ghoul Knight",
      "A ghoul knight still guarding a king three hundred years gone. He wants a duel. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "He drops his sword on you. Drink 4.",
          "You out-fence a corpse. Bow, then give 4.",
          "You salute the dead king, and he lets you pass. Everyone else bows or drinks 4.",
        ),
      },
    ),
    mishap(
      1,
      "Monster",
      "skeleton-minstrels",
      "Skeleton Minstrels",
      "Three skeletons with lutes. Everyone twerks for 10 seconds; the worst twerk drinks 3.",
    ),
    trial(
      1,
      "your-own-eulogy",
      "Your Own Eulogy",
      "Say a real word for each letter of GRAVE in order in 10 seconds. Slip: drink 4.",
      {
        timer: clock(
          10,
          "Time! Finished G-R-A-V-E? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    // Four seats, four dice.
    {
      ...mishap(
        1,
        "Trap",
        "grabbing-hands",
        "The Grabbing Hands",
        "Hands grab from every coffin. Roll four dice.",
      ),
      dice: seats("Four ankles grabbed."),
    },
    ambush(
      1,
      "ghost-hunters",
      "The Ghost Hunters",
      "A band of ghost hunters is sure you're a ghost, and they want proof. Roll d20.",
      "You do the voice. Drink 3, then wail for them.",
      "You charge them for the sighting. Give 3.",
    ),
  ],
  finds: [
    gamble(
      1,
      "bone-dice",
      "The Bone Dice",
      "A skeleton's finger-bone dice. Win, then cash out or throw again, harder. Roll d20.",
      "Snake eyes. Drink 4.",
      "He clacks his jaw. Give 3.",
      ["die", "smoke", "revive"],
    ),
    relic(
      1,
      "cursed-idol",
      "Cursed Idol",
      "A gold idol on a plinth. Nothing bad could possibly happen. Grab it, or leave it.",
      12,
      "The plinth bleeds. So do you. Drink 3.",
      "Real gold, and something rattling inside. Give 4.",
      ["Leave it", "Grab it"],
      { loot: "die" },
    ),
    relic(
      1,
      "box-of-teeth",
      "The Box of Teeth",
      "A box full of teeth and, at the back, one potion. Shake it, or leave it.",
      12,
      "It tips onto you. Drink 4.",
      "Clunk. Give 3 to whoever heard it.",
      ["Leave it", "Shake it"],
      { loot: "draught" },
    ),
    relic(
      1,
      "sarcophagus",
      "The Sarcophagus",
      "A stone coffin with OPEN ME scratched on the lid, from the inside. Open it, or don't.",
      13,
      "Something farts in your face. It held that in for 2,000 years. Drink 4.",
      "Just a very nice shield. Give 4, then knock on the table twice.",
      ["Don't", "Open it"],
      { loot: "shield" },
    ),
    treasure(
      1,
      "offering-bowl",
      "The Offering Bowl",
      "Coins left for the dead, and an untouched potion. Everyone taps the table: a coin for the dead.",
      "draught",
    ),
    shrine(
      1,
      "candlelit-alcove",
      "Candlelit Alcove",
      "Someone left candles and a barrel of clean water. Everyone drinks water. Yes, really.",
    ),
    shrine(
      1,
      "ossuary",
      "The Ossuary",
      "A banquet hall of bones, shut for centuries, with one last round. Everyone toasts the dead.",
    ),
    merchant(
      1,
      "grave-robber",
      "The Grave Robber",
      "A grave robber with a cart of stolen goods and no questions asked. Prices are firm.",
      [
        { label: "Buy · drink 4", loot: "die" },
        { label: "Finish your drink", loot: "shield" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      1,
      "undertaker",
      "The Undertaker",
      "He measures you for a coffin while he sells you things. Very thorough around the inseam.",
      [
        { label: "Toast · drink 4", loot: "revive" },
        { label: "Get measured", cost: 2, loot: "candy" },
        { label: "Walk on" },
      ],
    ),
    fork(
      1,
      "split",
      "The Split",
      "The tunnel splits. Left: silence. Right: drums, chanting, someone puking.",
      ["Left, quiet", "Right, loud"],
    ),
    fork(
      1,
      "locked-door-crypt",
      "Do Not Open",
      "A key in the lock, and a sign: DO NOT. Something knocks from the other side.",
      ["Leave it locked", "Turn the key"],
    ),
    gamble(
      1,
      "mimic-coffin",
      "Mimic Coffin",
      "A coffin that coughs up treasure until it bites. Cash out or knock again. Roll d20.",
      "It bites. Drink 4.",
      "It coughs something up. Give 3.",
      ["draught", "shield", "revive"],
    ),
  ],
  elites: [
    elite(
      1,
      "crypt-matron",
      "The Crypt Matron",
      "The crypt's oldest ghost tends the dead like children. She does not like visitors. Roll d20.",
      "She tucks you into a coffin. Drink 5, then say goodnight.",
      "You promise to wipe your feet. She packs you something for the road. Give 5.",
      [
        trinket("Matron's Basket", { heal: 1, loot: ["draught"] }),
        trinket("Matron's Ladle", { roll: { monster: 1, ambush: 1 } }),
      ],
    ),
    elite(
      1,
      "deaths-apprentice",
      "Death's Apprentice",
      "Death's apprentice is behind on his quota, and you'll do. Roll d20.",
      "Collected. Drink 5.",
      "You fill out his scrolls wrong. He runs, and drops his hourglass. Give 5.",
      [
        // A Tower Shield, not a Phoenix Feather, and the Dragon Bone two
        // hearts, not three, since The Quest 2.0 Phase 5 (2026-11-14): the
        // Crypt was the easiest region by 8 points.
        trinket("Death's Hourglass", { loot: ["shield"] }),
        trinket("Death's Ledger", { roll: { elite: 1, boss: 1 } }),
      ],
    ),
    elite(
      1,
      "bone-dragon",
      "The Bone Dragon",
      "A dragon skeleton in a tiny hat, guarding a pile of buttons. Roll d20.",
      "It lies down on you, hat and all. Drink 5.",
      "You take the hat. It deflates. Give 5.",
      [
        trinket("The Tiny Hat", { roll: { all: 1 } }),
        trinket("Dragon Bone", { hearts: 2, hurt: { trap: 1 } }),
      ],
    ),
    elite(
      1,
      "banshee-bride",
      "The Banshee Bride",
      "She's been at the altar since 1388, and you look just like him. Roll d20.",
      "She screams your name. Drink 5.",
      "You object. She vanishes and drops her ring. Give 5.",
      [
        trinket("Widow's Ring", { roll: { boss: 2 }, hurt: { boss: 1 } }),
        trinket("Bridal Veil", { hearts: 1, hurt: { ambush: -1 } }),
      ],
    ),
  ],
  bosses: [
    boss(
      1,
      "bone-golem",
      "The Bone Golem",
      "Every bone in the crypt, stacked into one angry giant with one very big bone. Roll d20.",
      d20(
        BOSS_NEED[1],
        "It falls on you. Drink 5.",
        "You knock out its keystone bone. Give 4.",
        { crit: "It collapses into a pile. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Golem's Knuckle", { roll: { boss: 2 } }),
          trinket("Bone Plate", { hearts: 2 }),
        ],
      },
    ),
    boss(
      1,
      "crypt-guardian",
      "The Crypt Guardian",
      `Seven feet of armor at a door. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "He throws you down the stairs. Drink 5.",
        "You get past one arm. Give 4.",
        { fumble: "He throws you out of the crypt. Finish your drink." },
      ),
      {
        jinx: {
          name: "No First Names",
          rule: "Nobody says a first name. Slip: drink 1.",
        },
        drops: [
          trinket("Guardian's Seal", { hearts: 2, hurt: { ambush: -1 } }),
          trinket("Guardian's Lantern", {
            roll: { monster: 1, trap: 1, relic: 1 },
          }),
        ],
      },
    ),
    boss(
      1,
      "dancing-dead",
      "The Dancing Dead",
      "A skeleton fiddler plays the dead to their feet. Everyone dances, then you roll d20.",
      d20(
        BOSS_NEED[1],
        "He plays you off your feet. Drink 5.",
        "You snap a string. Give 4.",
        { crit: "You take the fiddle. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("The Fiddle", { crit: 19, heal: 1 }),
          trinket("Bone Earmuffs", { hurt: { monster: -1 } }),
        ],
      },
    ),
    boss(
      1,
      "lich-lord",
      "The Lich Lord",
      `His soul is in a jeweled cup. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "His soul is very strong. Drink 5.",
        "You smash the cup. Give 4.",
        { fumble: "You drink his soul. Finish your drink." },
      ),
      {
        drops: [
          trinket("Phylactery", { loot: ["revive"], hearts: -1 }),
          trinket("Lich's Crown", { roll: { boss: 1 }, crit: 19 }),
        ],
      },
    ),
    boss(
      1,
      "crypt-keeper",
      "The Crypt Keeper",
      "Every soul down here owes him a coin, and so do you. Roll d20.",
      d20(
        BOSS_NEED[1],
        "He collects from you. Drink 5.",
        "You pay the last toll, and the dead rest. Give 4.",
        { crit: "You buy the whole crypt. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Keeper's Coin", { hurt: { boss: -1 } }),
          trinket("Grave Goods", { loot: ["die", "shield"] }),
        ],
      },
    ),
  ],
};
