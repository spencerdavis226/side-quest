import { clock as battleClock, hold } from "../author";
import {
  gamble,
  ambush,
  clock,
  elite,
  fork,
  fuse,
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

// Region 3, the other way (Realms, 2026-11-03; was the Kitchen, whose card
// IDs it keeps): the Fire Caverns. Lava, forges, fire imps, a phoenix with
// a temper, and the smell of sulfur. The rivals and the dragon wait after
// it. Each card holds its final text and mechanics (the variety pass and
// outcome rewrites folded in).

export const caverns: FloorCards = {
  fights: [
    // A hidden fuse.
    {
      ...mishap(
        5,
        "Monster",
        "lava-spout",
        "The Lava Spout",
        "Light the fuse. Pass the phone clockwise, naming something hot. The lava spits on whoever holds it.",
      ),
      timer: fuse("The lava spits. Whoever is holding the phone drinks 3."),
    },
    trial(
      5,
      "forge-golem",
      "The Forge Golem",
      "The forge golem tests you: name 6 medieval weapons in 12s. Fall short: drink 5.",
      {
        jinx: {
          name: "Hammer Time",
          rule: "Whenever the cursed player yells 'Hammer!', the last to raise both hands drinks 1.",
        },
        timer: battleClock(
          12,
          "Time! Named 6 weapons? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    monster(
      5,
      "living-magma",
      "The Living Magma",
      "A blob of magma that has been fed for a thousand years. It wants more. Roll d20.",
      "It rises over you. Drink 5.",
      "You cool it with a bucket. Give 5 to whoever runs hottest.",
    ),
    trial(
      5,
      "smoke-wraith",
      "The Smoke Wraith",
      "Thick smoke fills the cave. Hold your breath for 25 seconds. Breathe early: drink 4.",
      {
        timer: hold(25, "Time! Held all 25 seconds? Safe. Breathed early? Drink 4."),
      },
    ),
    monster(
      5,
      "imp-foreman",
      "The Imp Foreman",
      "The imp foreman is screaming for hands, and you have hands. Roll d6.",
      "",
      "",
      {
        roll: moves(
          [
            "Coal everywhere. Drink 5.",
            "You drop the king's sword in the lava. Drink 5.",
            "You burn your palm on the anvil. Drink 5.",
          ],
          [
            "Done. Give 4.",
            "Done, hot and fast. Give 5.",
            "You carry six buckets at once. Everyone else drinks 2.",
          ],
        ),
      },
    ),
    monster(
      5,
      "fire-judge",
      "The Fire Judge",
      "A demon judge who weighs every hero's soul, and yours is light. Roll d20.",
      "Found wanting. Drink 5, and list your three hottest sins out loud.",
      "You impress him. He tips you his flask. Give 4.",
      { loot: "draught" },
    ),
    mishap(
      5,
      "Monster",
      "salamander",
      "The Salamander",
      "On three, everyone points at who'd lick a salamander that's on fire. Most fingers: drink 3.",
    ),
    // Four seats, four dice.
    {
      ...mishap(
        5,
        "Monster",
        "spark-swarm",
        "The Spark Swarm",
        "A swarm of sparks drifts over the table. Roll four dice.",
      ),
      dice: seats("Four seats, four burns."),
    },
    monster(
      5,
      "screaming-smith",
      "The Screaming Smith",
      "A ghost blacksmith who screams at every blade he sees. Yours is next. Roll d20.",
      "He calls you a limp, useless sack, at length. Drink 5.",
      "You hand him something perfect. He goes quiet. Give 5.",
      {
        jinx: {
          name: "Apprentice",
          rule: "The cursed player answers only to 'apprentice'. Answers to their name: drink 1.",
        },
      },
    ),
    // 2d6, and doubles are a better win.
    monster(
      5,
      "roasting-boar",
      "The Roasting Boar",
      "A fire boar, smoking, and it has decided you are dinner. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "Basted. Drink 5.",
          "You carve your way out. Carve someone a slice; they drink 5.",
          "A feast for everyone. Everyone else drinks 5 with a mouthful.",
        ),
      },
    ),
    trial(
      5,
      "forge-oath",
      "The Forge Oath",
      "Say a real word for each letter of FLAME in order in 10 seconds. Slip: drink 5.",
      {
        timer: battleClock(
          10,
          "Time! Finished F-L-A-M-E? Safe. Slipped or timed out? Drink 5.",
        ),
      },
    ),
    trial(
      5,
      "bucket-line",
      "The Bucket Line",
      "The cave is burning. Touch four walls and sit back down in 12s. Late: drink 5.",
      {
        timer: battleClock(
          12,
          "Time! Touched 4 walls and sat? Safe. Late? Drink 5.",
        ),
      },
    ),
    trial(
      5,
      "fire-names",
      "Fire Names",
      "Name 7 real hot sauces, peppers or spicy foods in 15s. Fall short: drink 5.",
      {
        timer: battleClock(
          15,
          "Time! Named 7 spicy things? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    trial(
      5,
      "fire-ritual",
      "The Fire Ritual",
      "Trial by fire: hold a push-up halfway down for 15s. Drop or lock: drink 5.",
      {
        timer: hold(
          15,
          "Time! Held halfway? Safe. Dropped or locked arms? Drink 5.",
        ),
      },
    ),
    trap(
      5,
      "burst-of-flame",
      "Burst of Flame",
      "A gas vent catches. Everyone yells 'FIRE!', then you roll d20.",
      "Singed. Drink 4.",
      "You smother it with a shield. Give 3 to whoever looks hot.",
    ),
    trap(
      5,
      "obsidian-glass",
      "Obsidian Glass",
      "The floor here is glass-smooth obsidian. Roll d20.",
      "Down. Drink 4, and lie on the floor for 5 seconds.",
      "You skate it. Give 3.",
    ),
    mishap(
      5,
      "Trap",
      "furnace-door",
      "The Furnace Door",
      "The furnace door bursts open. Everyone shouts 'Duck!'; the last to shout drinks 3.",
    ),
    trap(
      5,
      "blade-trap",
      "The Blade Trap",
      "Blades swing out of the walls on their own. Hands up, then roll d20.",
      "Thinly sliced. Drink 4.",
      "You jam the blades. Chop the table in two with your hand; the half you're not on drinks 3.",
    ),
    ambush(
      5,
      "fire-imps",
      "Fire Imps",
      "Two fire imps are stealing your rations. Hide your hands, then roll d20.",
      "They take your bread too. Drink 4.",
      "You chase them out. Give 4.",
    ),
    ambush(
      5,
      "fire-cult",
      "The Fire Cult",
      "A fire cult in red robes, nothing under them, insists you join the dancing. Roll d20.",
      "You dance. Drink 4.",
      "You tell them it's the wrong solstice. Their minds break. Give 4.",
    ),
    monster(
      5,
      "fart-ghost",
      "The Fart Ghost",
      "The ghost of every fart ever cracked. Hold your nose, then roll d20.",
      "You smell like it now. Drink 5.",
      "You open a vent. Give 5 to whoever dealt it.",
      { fumble: "You were the farter all along. Drink 10 and apologize." },
    ),
    // A secret on a clock.
    {
      ...mishap(
        5,
        "Monster",
        "imps-spit",
        "The Imp's Spit",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Sing it; drawer guesses.",
      ),
      secret: questSecrets.impsSpit[0]!,
      secretPool: questSecrets.impsSpit,
      timer: clock(GUESSED),
    },
    monster(
      5,
      "forge-bell",
      "The Forge Bell",
      "The forge bell won't stop: two hundred swords, all for you. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "You're buried in orders. Drink 5.",
          "Heard. Shout 'Heard!' and give 5.",
          "A pair! You melt them all into one. Everyone else drinks 2.",
        ),
      },
    ),
    trial(
      5,
      "smiths-wares",
      "The Smith's Wares",
      "Stock the forge: name 6 real metals in 12 seconds. Fall short: drink 5.",
      {
        timer: battleClock(
          12,
          "Time! Named 6 metals? Safe. Fell short? Drink 5.",
        ),
      },
    ),
    // A hidden fuse.
    {
      ...mishap(
        5,
        "Trap",
        "hot-rock",
        "The Hot Rock",
        "Light the fuse. Pass the phone clockwise, saying 'hot, hot, hot'. It burns whoever holds it.",
      ),
      timer: fuse("Too hot. Whoever is holding the phone drinks 3."),
    },
    ambush(
      5,
      "forge-robbers",
      "The Forge Robbers",
      "Two bandits are robbing the forge. Shout your battle cry, then roll d20.",
      "They sell you your own sword. Drink 4.",
      "You chase them off with a ladle. Give 4.",
    ),
  ],
  finds: [
    gamble(
      5,
      "firewalk",
      "The Firewalk",
      "Each step is hotter coals. Win, then cash out or step again, harder. Roll d20.",
      "Your feet are on fire. Drink 5.",
      "You don't blink once. Give 4.",
      ["draught", "die", "revive"],
    ),
    relic(
      5,
      "hot-spring",
      "The Hot Spring",
      "A hot spring that never stops boiling. Taste it, or leave it.",
      13,
      "Sulfur. Drink 5.",
      "It heals like a potion. Give 5 to whoever looks most tired.",
      ["Leave it", "Taste it"],
      { loot: "draught" },
    ),
    relic(
      5,
      "warm-egg",
      "The Dragon Egg",
      "A warm egg the size of a barrel, marked DO NOT TOUCH. Lift it, or don't.",
      13,
      "It hatches, a little. Drink 5.",
      "Just a shell, hard as steel. A perfect shield. Give 5.",
      ["Don't", "Lift it"],
      { loot: "shield" },
    ),
    treasure(
      5,
      "smiths-lunch",
      "The Smiths' Lunch",
      "Bread, pickles and a smoke bomb the smiths hid for you. Bow to the smiths.",
      "smoke",
    ),
    treasure(
      5,
      "tool-roll",
      "The Tool Roll",
      "A smith's tool roll left on the anvil, something heavy in the end pocket. Weigh it in your hand.",
      "die",
    ),
    shrine(
      5,
      "smiths-supper",
      "The Smiths' Supper",
      "The dwarven smiths sit down to eat, and they set a place for you. Everyone toasts the smiths.",
    ),
    merchant(
      5,
      "ash-sweeper",
      "The Ash Sweeper",
      "The ash sweeper has seen everything, and he'll sell you some of it, for drinks or blood.",
      [
        { label: "Pay · drink 5", loot: "draught" },
        { label: "Pay in blood", cost: 1, loot: "shield" },
        { label: "Walk on" },
      ],
    ),
    merchant(
      5,
      "smiths-apprentice",
      "The Smith's Apprentice",
      "The apprentice is selling the master's stash, quietly, out the back.",
      [
        { label: "Out back · drink 5", loot: "round" },
        { label: "Burn your hand", cost: 2, loot: "revive" },
        { label: "Walk on" },
      ],
    ),
    fork(
      5,
      "lava-bridge",
      "The Lava Bridge",
      "Two ways on: the quiet back tunnel, or straight across the lava bridge.",
      ["Back tunnel", "Lava bridge"],
    ),
    fork(
      5,
      "locked-door-caverns",
      "The Iron Door",
      "An iron door, hot to the touch, with a claw mark the length of a man across it.",
      ["Leave it shut", "Force it open"],
    ),
    gamble(
      5,
      "mimic-furnace",
      "Mimic Furnace",
      "A furnace that bakes treats until it bites. Cash out or open it again. Roll d20.",
      "It bites. Drink 5.",
      "Fresh out of the fire. Give 4.",
      ["shield", "draught", "revive"],
    ),
  ],
  elites: [
    elite(
      5,
      "fire-giant",
      "The Fire Giant",
      "He's thrown a boulder at everyone tonight. You're next. Roll d20.",
      "The boulder. Drink 6.",
      "You bow low. He's moved, and hands you his lucky blade. Give 6.",
      [
        trinket("Giant's Lucky Blade", { roll: { monster: 2 } }),
        trinket("Fireproof Hide", { hearts: 2 }),
      ],
    ),
    elite(
      5,
      "orc-butcher",
      "The Orc Butcher",
      "The orc butcher is sharpening, and sharpening, and sharpening. Roll d20.",
      "Filleted. Drink 6.",
      "You take his apron. It's basically armor. Give 6.",
      [
        trinket("Butcher's Apron", { hearts: 2, hurt: { boss: -1 } }),
        trinket("Cleaver", { roll: { boss: 2 } }),
      ],
    ),
    elite(
      5,
      "fire-lord",
      "The Fire Lord",
      "The lord of these caverns is counting his gold tonight, and some is missing. Roll d20.",
      "He blames you for the missing gold. Drink 6.",
      "You find it. He makes you his heir. Give 6.",
      [
        trinket("Heir's Keyring", {
          satchel: 4,
          loot: ["draught", "draught"],
        }),
        trinket("Fire Lord's Seal", { heal: 1, roll: { ambush: 1 } }),
      ],
    ),
    elite(
      5,
      "phoenix",
      "The Phoenix",
      "A phoenix with a catchphrase and a temper, and you're in its nest. Roll d20.",
      "It calls you a donkey, on fire. Drink 6.",
      "You make it laugh. Call someone a donkey; they drink 6.",
      [
        trinket("Phoenix Talon", { roll: { monster: 1, elite: 1, ambush: 1 } }),
        trinket("Phoenix Mitts", { hearts: 1, hurt: { trap: -1 } }),
      ],
    ),
  ],
  bosses: [],
};
