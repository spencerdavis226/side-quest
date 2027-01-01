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

// Region 2, the third way (Realms, 2026-11-03; was the Walk-in Freezer,
// whose card IDs it keeps): the Wizard's Tower. Talking books, marching
// brooms, an apprentice stuck in a wall, and an archmage too old to move.
// Each card holds its final text and mechanics (the variety pass and
// outcome rewrites folded in).

export const tower: FloorCards = {
  fights: [
    trial(
      7,
      "gargoyle",
      "The Gargoyle",
      "A stone gargoyle glares. Keep both eyes open for 20 seconds. Blink early: drink 4.",
      { timer: hold(20, "Time! Zero blinks? Safe. Blinked early? Drink 4.") },
    ),
    monster(
      7,
      "living-spellbook",
      "The Living Spellbook",
      "A spellbook flaps at you, reading itself aloud. Shush it, then roll d20.",
      "It reads your diary aloud. The poetry. Drink 4.",
      "You slam it shut. Shush someone; they drink 4.",
      { crit: "You read it back to itself, and it falls asleep. Give 8." },
    ),
    monster(
      7,
      "stuck-apprentice",
      "The Stuck Apprentice",
      "An apprentice stuck halfway through a wall, ass out, since a teleport went wrong. Roll d20.",
      "He grabs your ankle. Drink 4.",
      "You pull him free. Pick his new master; they drink 4.",
    ),
    monster(
      7,
      "clay-golem",
      "The Clay Golem",
      "Nine feet of clay guarding the stair, and it wants the password. Guess one aloud, then roll d20.",
      "It squeezes you into a new shape. Drink 4.",
      "You smudge the word on its forehead. It sits down. Give 4.",
      {
        loot: "shield",
        fumble: "Wrong password, twice. Drink 8, then water.",
      },
    ),
    mishap(
      7,
      "Monster",
      "mana-burn",
      "Mana Burn",
      "Everyone presses a thumb to their forehead. Last to say 'mana burn' drinks 3.",
    ),
    // A secret on a clock.
    {
      ...mishap(
        7,
        "Monster",
        "wizards-portrait",
        "The Wizard's Portrait",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Describe them; drawer guesses.",
      ),
      secret: questSecrets.wizardsPortrait[0]!,
      secretPool: questSecrets.wizardsPortrait,
      timer: clock(GUESSED),
    },
    monster(
      7,
      "empty-armor",
      "The Empty Armor",
      "An empty suit of armor clanks toward you, very politely. Roll d20.",
      "It bows, then hits you. Drink 4.",
      "You knock its helmet off. Clank at someone; they drink 4.",
      {
        jinx: {
          name: "Statue",
          rule: "Whenever the cursed player says 'freeze', the last to stop moving drinks 1.",
        },
      },
    ),
    trial(
      7,
      "imp",
      "The Imp",
      "Count 1 to 21, saying 'imp' on multiples of 3, in 15 seconds. Slip: drink 4.",
      {
        timer: battleClock(
          15,
          "Time! Hit 21 cleanly? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    monster(
      7,
      "burning-mage",
      "The Burning Mage",
      "A fire mage in the tower's cold room, on fire, insisting he meant to be. Roll d20.",
      "He hugs you for warmth. Drink 4.",
      "You put him out. Give 4 to the most flammable player here.",
    ),
    monster(
      7,
      "love-potion",
      "The Love Potion",
      "A walking love potion with a cork for a hat. Hold your nose, then roll d20.",
      "It splashes you. You're in love with a chair now. Drink 4.",
      "You pull its cork. It's defenseless. Give 3.",
      { loot: "draught" },
    ),
    trial(
      7,
      "cold-spell",
      "The Cold Spell",
      "Recite the months backwards, December to January, in 15 seconds. Slip: drink 4.",
      {
        timer: battleClock(
          15,
          "Time! Hit January cleanly? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    trial(
      7,
      "petrified",
      "Petrified",
      "Petrified: hold tree pose (foot on your knee) for 20 seconds. Touch down: drink 4.",
      {
        timer: hold(
          20,
          "Time! Held stone still? Safe. Touched down early? Drink 4.",
        ),
      },
    ),
    trial(
      7,
      "pickup-spell",
      "The Pickup Spell",
      "Arcane tongues: say 5 real words starting with Q in 12 seconds. Fall short: drink 4.",
      {
        timer: battleClock(
          12,
          "Time! Named 5 Q-words? Safe. Fell short? Drink 4.",
        ),
      },
    ),
    trial(
      7,
      "spell-it-out",
      "Spell It Out",
      "Say a real word for each letter of SPELL in order in 8 seconds. Slip: drink 4.",
      {
        timer: battleClock(
          8,
          "Time! Finished S-P-E-L-L? Safe. Slipped or timed out? Drink 4.",
        ),
      },
    ),
    trap(
      7,
      "grease-spell",
      "The Grease Spell",
      "A grease spell by the door. It smells like bacon. Roll d20.",
      "Flat on your back. Drink 3.",
      "You triple-axel it. The table scores you; give 3.",
    ),
    // A hidden fuse.
    trap(
      7,
      "falling-books",
      "Falling Books",
      "The shelves sway, and you just sneezed. Freeze, then roll d20.",
      "One finds you. Drink 3.",
      "You step aside, and it slams shut. Give 3.",
    ),
    // A secret on a clock.
    {
      ...mishap(
        7,
        "Trap",
        "dare-tower",
        "The Wizard's Dare",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Mime it; drawer guesses.",
      ),
      secret: questSecrets.dareTower[0]!,
      secretPool: questSecrets.dareTower,
      timer: clock(GUESSED, 30),
    },
    ambush(
      7,
      "owl-familiars",
      "The Owl Familiars",
      "Six owls in tiny spectacles say you're in their library. Hoot once, then roll d20.",
      "Pecks, from all sides. Drink 3.",
      "You out-hoot them. Give 3.",
    ),
    ambush(
      7,
      "marching-brooms",
      "The Marching Brooms",
      "A dozen enchanted brooms, sweeping in formation. Count to five out loud, then roll d20.",
      "Swept off your feet. Drink 3.",
      "You snap the lead broom. Give 3.",
    ),
    mishap(
      7,
      "Monster",
      "imps-auction",
      "The Imp's Auction",
      "An imp auctions the wizard's last potion. Bid sips clockwise; top bidder drinks it and gives 5.",
    ),
    // 2d6, and doubles are a better win.
    monster(
      7,
      "summoned-savage",
      "The Summoned Savage",
      "A warrior summoned from a thousand years ago wants to know what a fork is. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "He clubs your fork. Drink 4.",
          "You show him a spoon. Grunt at someone; they drink 4.",
          "He makes you chief. Everyone else grunts and drinks 4.",
        ),
      },
    ),
    // Four seats, four dice.
    {
      ...mishap(
        7,
        "Monster",
        "juggling-imp",
        "The Juggling Imp",
        "The imp juggles sparks around the table. Roll four dice.",
      ),
      dice: seats("Four sparks down four collars."),
    },
    trial(
      7,
      "incantation",
      "The Incantation",
      "Say 'which witch wished which wicked wish' three times clean. Trip up: drink 4.",
    ),
    trap(
      7,
      "cauldron-tower",
      "The Boiling Cauldron",
      "A cauldron is boiling over, and shaking. Roll d20 before it blows.",
      "Potion everywhere, mostly on you. Drink 3.",
      "You take it off the fire in time. Give 3, piping hot.",
    ),
    ambush(
      7,
      "apprentices",
      "The Apprentices",
      "Five apprentices who only ever passed fart magic. Say 'abracadabra', then roll d20.",
      "They practice a fart spell on you. Drink 3.",
      "You send them back to class. Give 3.",
    ),
  ],
  finds: [
    relic(
      7,
      "bottled-spell",
      "The Bottled Spell",
      "A spell sealed in a bottle, glowing. Uncork it, or leave it.",
      12,
      "It's a curse. Drink 4.",
      "Something old and good. Give 4 to the oldest player here.",
      ["Leave it", "Uncork it"],
      { loot: "draught" },
    ),
    relic(
      7,
      "locked-trunk",
      "The Locked Trunk",
      "A wizard's trunk, scratched on the inside of the lid. Open it, or don't.",
      12,
      "Something climbs out. Drink 4.",
      "Robes and a lucky coin. Give 4 to whoever wants the robes.",
      ["Don't", "Open it"],
      { loot: "die" },
    ),
    treasure(
      7,
      "lost-robe",
      "The Lost Robe",
      "A wizard's robe, a potion in the pocket, a stain on the front. Twirl in it like a wizard.",
      "draught",
    ),
    treasure(
      7,
      "spellbook-shelf",
      "The Spellbook Shelf",
      "Jars of eyes and toes, and a training tome. Read its first line aloud; make it up.",
      "candy",
    ),
    shrine(
      7,
      "fireplace",
      "The Fireplace",
      "A warm fire in a cold tower. Everyone huddles in and sips.",
    ),
    shrine(
      7,
      "hot-cocoa",
      "Hot Cocoa",
      "A pot of cocoa, still warm, and a note: FOR WHOEVER'S NEXT. Everyone sips, slowly.",
    ),
    merchant(
      7,
      "familiar",
      "The Familiar",
      "The wizard's cat runs a little shop out of the library, for treats.",
      [
        { label: "Treats · drink 4", loot: "shield" },
        { label: "Let it scratch you", cost: 1, loot: "round" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      7,
      "silenced-mage",
      "The Silenced Mage",
      "A mage who cast silence on himself mid-sale. He sells by pointing.",
      [
        { label: "Point · drink 4", loot: "draught" },
        { label: "Point at a scar", cost: 2, loot: "candy" },
        { label: "Walk on" },
      ],
    ),
    fork(
      7,
      "shortcut-tower",
      "The Teleport Circle",
      "A teleport circle chalked on the floor, half rubbed out. It might go up.",
      ["Take the stairs", "Step in the circle"],
    ),
    fork(
      7,
      "mirrors",
      "The Mirrors",
      "Walk past the dark mirrors, or step through the one with a naked you in it, waving.",
      ["Walk past", "Step through"],
    ),
    gamble(
      7,
      "scrying-pool",
      "The Scrying Pool",
      "A pool that shows the future. Look, then cash out or look again, harder. Roll d20.",
      "You see your future. Drink 4.",
      "A glimpse of treasure. Give 3.",
      ["draught", "die", "candy"],
    ),
    gamble(
      7,
      "mimic-bookcase",
      "Mimic Bookcase",
      "A bookcase with a heartbeat. It pays out until it bites. Cash out or open again. Roll d20.",
      "It bites. Drink 4.",
      "A useful book. Give 3.",
      ["shield", "draught", "revive"],
    ),
  ],
  elites: [
    elite(
      7,
      "frost-mage",
      "The Frost Mage",
      "She has never once let anything go, the temperature included. Roll d20.",
      "She freezes you out. Drink 5.",
      "You sing at her. She thaws. Give 5.",
      [
        trinket("Ice Crown", { roll: { boss: 1, elite: 1 } }),
        trinket("Snow Globe", { hearts: 2 }),
      ],
    ),
    elite(
      7,
      "golem-butler",
      "The Golem Butler",
      "Eight feet of stone with a silver tray, and you just asked for no ice. Roll d20.",
      "He dumps the tray on you. Drink 5.",
      "You ask for extra ice. He hands you his tray. Give 5.",
      [
        trinket("Silver Tray", { roll: { monster: 2 } }),
        trinket("Butler's Gloves", { hurt: { monster: -1 } }),
      ],
    ),
    elite(
      7,
      "tower-guard",
      "The Tower Guard",
      "The wizard keeps him for people who owe. You don't. He doesn't care. Roll d20.",
      "He locks you in a cupboard. Drink 5.",
      "You make him an offer. Pick someone who owes you; they drink 5.",
      [
        trinket("Spiked Gauntlet", { crit: 19 }),
        trinket("Iron Boots", { hearts: 1, hurt: { trap: -1 } }),
      ],
    ),
    elite(
      7,
      "mirror-witch",
      "The Mirror Witch",
      "She keeps her rivals in mirrors, and there's room for one more. Roll d20.",
      "You're in the mirror. Drink 5.",
      "You free a rival. Give 5 to whoever would look best in a mirror.",
      [
        trinket("Mirror Heart", { hearts: 2, hurt: { boss: 1 } }),
        trinket("Frost Wand", { roll: { monster: 1, ambush: 1 } }),
      ],
    ),
  ],
  bosses: [
    boss(
      7,
      "tower-itself",
      "The Tower Itself",
      `The tower wakes, and every door slams. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "It drops you down a floor. Drink 5.",
        "You find its heart-stone and pry it loose. Give 5.",
        { crit: "You kick the front door off. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Tower Key", { hurt: { boss: -1 } }),
          trinket("Hearthstone", { heal: 1 }),
        ],
      },
    ),
    boss(
      7,
      "mad-alchemist",
      "The Mad Alchemist",
      "He brews only exploding potions, and he never stops pouring. Roll d20.",
      d20(
        BOSS_NEED[1],
        "Straight to the brain. Drink 5.",
        "You ask for it neat. He weeps. Give 5.",
        { fumble: "You ask for seconds. Finish your drink." },
      ),
      {
        drops: [
          trinket("Bubbling Flask", { loot: ["draught", "round"] }),
          trinket("Alchemist's Ring", { roll: { boss: 2 } }),
        ],
      },
    ),
    boss(
      7,
      "archmage",
      "The Archmage",
      "The oldest wizard alive. He doesn't move, and nothing near him does either. Roll d20.",
      d20(
        BOSS_NEED[1],
        "You stop moving. Drink 5.",
        "You sneeze, and break his focus. Give 5.",
        { crit: "You set his beard on fire. Everyone else drinks 3." },
      ),
      {
        jinx: {
          name: "Countdown",
          rule: "The cursed player counts down from three, out loud, before every sip. Forgets: drink 1.",
        },
        drops: [
          trinket("Archmage's Staff", { crit: 19 }),
          trinket("Archmage's Robe", { hearts: 2 }),
        ],
      },
    ),
    boss(
      7,
      "puppet-master",
      "The Puppet Master",
      `A wizard with strings on every finger. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[1],
        "You dance for him. Drink 5.",
        "You cut a string. He can't cope. Give 5.",
        { fumble: "You become a puppet. Finish your drink." },
      ),
      {
        drops: [
          trinket("Puppet Strings", { loot: ["die", "die"] }),
          trinket("The Marionette", { roll: { ambush: 2 }, satchel: 4 }),
        ],
      },
    ),
    boss(
      7,
      "frozen-apprentice",
      "The Frozen Apprentice",
      "The wizard's last apprentice, frozen mid-spell a hundred years ago, now thawing. Roll d20.",
      d20(
        BOSS_NEED[1],
        "He finishes the spell, on you. Drink 5.",
        "You tell him the wizard retired. He shatters. Give 5.",
        { crit: "He thanks you and melts, politely. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Thawed Heart", { heal: 1, hearts: 1 }),
          trinket("Frozen Cloak", { hurt: { monster: -1 } }),
        ],
      },
    ),
  ],
};
