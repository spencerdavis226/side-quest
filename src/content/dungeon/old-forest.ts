import { clock as battleClock, hold } from "../author";
import {
  pair,
  gamble,
  ambush,
  boss,
  clock,
  d20,
  elite,
  fork,
  GUESSED,
  merchant,
  monster,
  moves,
  relic,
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

// Region 1, the other way: the Old Forest (Realms, 2026-11-03; was the
// Wine Cellar, whose card IDs it keeps). Talking trees, fairy rings, elves
// with opinions, and a wolf who is not a good boy. Each card here holds its
// final text and mechanics (the variety pass and the outcome rewrites
// folded in); boss beats, curses and table moments stay in their own files.

export const oldForest: FloorCards = {
  fights: [
    monster(
      3,
      "horny-oak",
      "The Horny Oak",
      "An old oak keeps calling you 'sweet sapling'. Turn it down gently, then roll d20.",
      "It drops a branch on your head out of spite. Drink 3.",
      "It cries sap and lets you pass. Give 3.",
      { crit: "It sobs so hard it drops every acorn it has. Give 6." },
    ),
    monster(
      3,
      "pixie-swarm",
      "Pixie Swarm",
      "Pixies, giggling and pulling your arm hair. And other hair. Roll d6.",
      "",
      "",
      {
        roll: moves(
          [
            "One flies up your nose. Drink 3, head tilted.",
            "They tie your laces together. Drink 3.",
          ],
          [
            "You swat one. Give 2.",
            "You trap them under a hat. Give 3.",
            "You out-giggle them. Give 3.",
            "They adopt you. Everyone else drinks 1.",
          ],
        ),
      },
    ),
    // A secret on a clock.
    {
      ...mishap(
        3,
        "Monster",
        "silent-druid",
        "The Silent Druid",
        "Drawer, look away. Left neighbor: Hold to read, start the clock. Act it out; drawer guesses.",
      ),
      secret: questSecrets.silentDruid[0]!,
      secretPool: questSecrets.silentDruid,
      timer: clock(GUESSED),
    },
    trial(
      3,
      "moaning-hag",
      "The Moaning Hag",
      "The hag mocks your bad knees. Do 15 squats in 20 seconds. Fall short: drink 3.",
      {
        timer: battleClock(
          20,
          "Time! Hit 15 squats? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    monster(
      3,
      "fairy-ring",
      "The Fairy Ring",
      "A ring of red mushrooms, and you ate some. Dance a little, then roll d20.",
      "You're tripping balls and can't stop dancing. Drink 3.",
      "You dance out of the ring. A puff of spores follows you. Give 2.",
      {
        loot: "smoke",
        fumble: "You dance naked until dawn. Drink 6.",
      },
    ),
    // 2d6, and doubles are a better win.
    monster(
      3,
      "wisp",
      "The Wisp",
      "A little light in the trees, bobbing, leading you off the path. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "You follow it into a bog, nuts deep. Drink 3, and say 'which way?'",
          "You blow it out like a candle. Give 3 to whoever looks most lost.",
          "It leads someone else astray. Everyone else drinks 3.",
        ),
        jinx: {
          name: "Wisp-Struck",
          rule: "Nobody may look the cursed player in the eye. Caught: drink 1.",
        },
      },
    ),
    mishap(
      3,
      "Monster",
      "hollow-log",
      "The Hollow Log",
      "On three, everyone points at who'd get stuck in a hollow log first. Most fingers: drink 2.",
    ),
    mishap(
      3,
      "Monster",
      "pinecones",
      "Pinecones!",
      "A pinecone storm in the canopy. Everyone ducks on three; the last to duck drinks 2.",
    ),
    trial(
      3,
      "deez-nuts",
      "Nut Catch",
      "Squirrels block the trail. Name 6 real kinds of nuts in 10 seconds. Fall short: drink 3.",
      {
        timer: battleClock(
          10,
          "Time! Named 6 nuts? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    monster(
      3,
      "bramble-witch",
      "The Bramble Witch",
      "A witch made of thorns, sure you pissed in her garden. Roll d20.",
      "You did piss in it. Drink 3, and say sorry to a plant.",
      "You compliment her roses. She blushes thorns. Give 3.",
    ),
    trial(
      3,
      "elves-test",
      "The Elves' Test",
      "Elven palate test: name 6 real cocktails in 10 seconds. Fall short: drink 3.",
      {
        timer: battleClock(
          10,
          "Time! Named 6 cocktails? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    trial(
      3,
      "heron",
      "The Heron",
      "Stand on one leg like a heron, eyes shut, for 12 seconds. Touch down or peek: drink 3.",
      {
        timer: hold(
          12,
          "Time! Balanced eyes shut? Safe. Touched down or peeked? Drink 3.",
        ),
      },
    ),
    trial(
      3,
      "elf-lords-wine",
      "The Elf Lord's Wine",
      "Drink 3 with both elbows pinned tight to your ribs. Lift an elbow: drink 3.",
    ),
    trial(
      3,
      "morning-wood",
      "Morning Wood",
      "Say 'red leather, yellow leather' five times clean with no slips. Trip up: drink 3.",
    ),
    trap(
      3,
      "falling-branches",
      "Falling Branches",
      "A storm in the canopy, and the branches start coming down. Roll d20.",
      "Bonked in the nuts. Drink 3.",
      "You catch the last one. Give 2, and hand someone your 'branch'.",
    ),
    trap(
      3,
      "mossy-slope",
      "The Mossy Slope",
      "A slope of wet moss, and the path is at the bottom. Stand up, then roll d20.",
      "Down on your ass, and your pants are green now. Drink 2 standing up.",
      "Not a smudge on you. Give 2.",
      { crit: "You slide down it like a sled. Give 4." },
    ),
    // A hidden fuse.
    trap(
      3,
      "snares",
      "Snares",
      "Hunters' snares all over the path. Some of them twitch. Roll d20.",
      "Snap. Hung upside down, shirt over your face, nipples out. Drink 2.",
      "You tiptoe through. Give 2 to whoever walks loudest.",
    ),
    ambush(
      3,
      "midge-cloud",
      "Midge Cloud",
      "A cloud of midges off the pond, and they brought friends. Roll d20.",
      "In your mouth. You swallow. Drink 2 with a hand over your glass.",
      "Swatted. Give 2.",
    ),
    ambush(
      3,
      "elf-patrol",
      "The Elf Patrol",
      "Four elves who think humans are hot in a gross way. Name a song you'd sing them, then roll d20.",
      "They pat you on the head. Drink 2.",
      "They're charmed and wave you on. Give 2.",
    ),
    mishap(
      3,
      "Monster",
      "nice-pecker",
      "Nice Pecker",
      "A woodpecker goes to work on the tree beside you. Everyone does a woodpecker; the worst drinks 2.",
    ),
    mishap(
      3,
      "Monster",
      "green-man",
      "The Green Man",
      "Everyone says 'the forest remembers' as a threat. The table picks the scariest; they give 3.",
    ),
    monster(
      3,
      "moss-troll",
      "The Moss Troll",
      "A troll with moss where moss shouldn't grow. Very itchy. Roll 2d6.",
      "",
      "",
      {
        roll: pair(
          "It scratches its crotch on you. Drink 3, then say 'moss troll' five times fast.",
          "You scratch its back for it. Give 3.",
          "A pair! It scratches itself to sleep. Everyone else drinks 2.",
        ),
      },
    ),
    trial(
      3,
      "name-that-tree",
      "Name That Tree",
      "The dryad tests you. Name 6 real kinds of trees in 10 seconds. Fall short: drink 3.",
      {
        timer: battleClock(
          10,
          "Time! Named 6 real trees? Safe. Fell short? Drink 3.",
        ),
      },
    ),
    trap(
      3,
      "sinkhole",
      "The Sinkhole",
      "Leaves over a hole, and the hole is full of mud. Roll d20.",
      "You wade through. It isn't all mud. Drink 2, and squelch.",
      "You vault it. Give 2.",
    ),
    ambush(
      3,
      "hunting-party",
      "The Hunting Party",
      "A lord's hunting party, and you look a lot like a deer. Shout 'not a deer!', then roll d20.",
      "They're not convinced. Drink 2.",
      "They apologize and ride off. Give 2.",
    ),
  ],
  finds: [
    gamble(
      3,
      "mushroom-roulette",
      "Mushroom Roulette",
      "Six mushrooms: five get you high, one kills. Win, then cash out or eat again. Roll d20.",
      "Poison. You shit yourself. Drink 3.",
      "You see God. Give 2.",
      ["draught", "draught", "shield"],
    ),
    relic(
      3,
      "hollow-oak",
      "The Hollow Oak",
      "A hollow oak with something glinting inside. Reach in, or leave it.",
      11,
      "Something in there bites. Drink 4.",
      "A shield, wedged in the wood. Give 3.",
      ["Leave it", "Reach in"],
      { loot: "shield" },
    ),
    relic(
      3,
      "fairy-mound",
      "The Fairy Mound",
      "A grassy mound with a door the size of a hand. Knock, or leave it.",
      12,
      "The fairies are furious. Drink 4.",
      "They trade you a potion. Bow to someone; they drink 3.",
      ["Leave it", "Knock"],
      {
        loot: "draught",
        jinx: {
          name: "Fairy Manners",
          rule: "The cursed player drinks with their pinky out. Caught without it: drink 1.",
        },
      },
    ),
    treasure(
      3,
      "hunters-pack",
      "A Hunter's Pack",
      "A pack on a branch: rope, jerky and a smoke bomb. Chew the pretend jerky, loudly, mouth open.",
      "smoke",
    ),
    treasure(
      3,
      "wacky-tobacky",
      "Wacky Tobacky",
      "A patch of 'healing herbs'. Everyone takes a pretend hit and coughs. You brew a potion.",
      "draught",
    ),
    shrine(
      3,
      "elf-feast",
      "The Elf Feast",
      "An elf feast, left out for travelers. It's all salad. Everyone toasts the cook, sadly.",
    ),
    shrine(
      3,
      "fairy-lights",
      "The Fairy Lights",
      "A clearing full of floating lights. Everyone makes a wish and blows on one.",
    ),
    shrine(
      3,
      "white-stag",
      "The White Stag",
      "A white stag watches from the trees, and the forest goes still. Everyone raises a glass, silently.",
    ),
    merchant(
      3,
      "mushroom-man",
      "The Mushroom Man",
      "An old man with huge pupils swears every mushroom is safe. He's been tripping since spring.",
      [
        { label: "Taste · drink 3", loot: "draught" },
        { label: "Eat the red one", cost: 2, loot: "candy" },
        { label: "Walk on" },
      ],
    ),
    fork(
      3,
      "shortcut-forest",
      "The Thorn Shortcut",
      "A woodcutter swears the shortcut through the thorns saves a day. He has never taken it.",
      ["The long way", "The shortcut"],
    ),
    fork(
      3,
      "hollow-tree",
      "The Hollow Tree",
      "A hollow tree to crawl through, or the long way round. Something inside farts.",
      ["Long way round", "The hollow tree"],
    ),
    gamble(
      3,
      "mimic-wishing-tree",
      "The Wishing Tree",
      "Shake the tree for a gift, until it drops a beehive. Cash out or shake again. Roll d20.",
      "Beehive. Drink 3.",
      "A gift falls. Give 2.",
      ["draught", "draught", "revive"],
    ),
  ],
  elites: [
    elite(
      3,
      "elf-archer",
      "The Elf Archer",
      "She has never missed, and she's very polite about it. Roll d20.",
      "An arrow through your codpiece. Drink 4, and check.",
      "You hide behind a tree she can't see around. Give 4.",
      [
        trinket("Elven Arrow", { roll: { boss: 1 } }),
        trinket("Elven Bread", { heal: 1 }),
      ],
    ),
    elite(
      3,
      "treant",
      "The Treant",
      "Two tons of walking oak, and you stepped on its roots. Roll d20.",
      "Stomped. Drink 4, then stomp your feet for 5 seconds.",
      "Firewood. Give 4.",
      [
        trinket("Heartwood", { hearts: 2, hurt: { trap: 1 } }),
        trinket("Bark Gauntlets", { roll: { monster: 1, ambush: 1 } }),
      ],
    ),
    elite(
      3,
      "woodcutter",
      "The Woodcutter",
      "He knows every tree in this forest, and you pissed on his favorite. Roll d20.",
      "He makes you stack wood. Drink 4.",
      "You blame a beaver. He believes you. Give 4.",
      [
        trinket("Woodcutter's Pack", { satchel: 4, loot: ["shield"] }),
        trinket("Lucky Axe", { crit: 19 }),
      ],
    ),
    elite(
      3,
      "faerie-bard",
      "The Faerie Bard",
      "A faerie bard who needs a villain for her new song, and has picked you. Roll d20.",
      "You're the villain of the song. Drink 4, and bow.",
      "You hum over her until she gives up. Give 4.",
      [
        trinket("Faerie Ring", { crit: 19 }),
        trinket("Faerie Wine", { loot: ["draught", "draught"] }),
      ],
    ),
  ],
  bosses: [
    boss(
      3,
      "wolf-king",
      "The Wolf King",
      `He means to eat you first. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[0],
        "He takes a bite out of your ass. Drink 4.",
        "You knock out a fang. Give 5.",
        { crit: "He runs off yelping. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Wolfskin Cloak", { heal: 1 }),
          trinket("Wolf King's Fang", { roll: { boss: 2 } }),
        ],
      },
    ),
    boss(
      3,
      "faerie-queen",
      "The Faerie Queen",
      "She sits on a throne of thorns and judges your manners. Curtsy, then roll d20.",
      d20(
        BOSS_NEED[0],
        "Your manners are basic. Drink 4.",
        "You cut down her throne, and she tumbles. Give 5.",
        { fumble: "Off with your head, briefly. Finish your drink." },
      ),
      {
        jinx: {
          name: "Curtsy Court",
          rule: "The cursed player curtsies before every drink. Forgets: drink 1.",
        },
        drops: [
          trinket("Thorn Crown", { hearts: 1, satchel: 4 }),
          trinket("Faerie Scepter", { roll: { elite: 2, boss: 1 } }),
        ],
      },
    ),
    boss(
      3,
      "old-bear",
      "The Old Bear",
      "A bear older than the forest, woken from a very long nap. Roll d20.",
      d20(
        BOSS_NEED[0],
        "He sits on your face. Drink 4.",
        "You hand him honey, and he wanders off. Give 5.",
        { crit: "He falls back asleep on the spot. Everyone else drinks 3." },
      ),
      {
        drops: [
          trinket("Bear Claw", { roll: { monster: 1, trap: 1 } }),
          trinket("Bearskin", { hearts: 2 }),
        ],
      },
    ),
    boss(
      3,
      "green-knight",
      "The Green Knight",
      `Twelve feet tall and green as moss. ${SIDE_BETS} Roll d20.`,
      d20(
        BOSS_NEED[0],
        "He takes your head, then gives it back. Drink 4.",
        "You land a blow he'll remember. Give 5.",
        { fumble: "He takes your head and keeps it a while. Drink 8." },
      ),
      {
        drops: [
          trinket("Green Girdle", { roll: { elite: 1, boss: 1 } }),
          trinket("Holly Shield", { hurt: { boss: -1 } }),
        ],
      },
    ),
    boss(
      3,
      "hungry-wood",
      "The Hungry Wood",
      "The trees close in, and one of them has a mouth. Roll d20.",
      d20(
        BOSS_NEED[0],
        "Swallowed by roots. Drink 4.",
        "You find the tree with the mouth and kick it. Give 5.",
        {
          crit: "You turn the other trees against it. Everyone else drinks 3.",
        },
      ),
      {
        drops: [
          trinket("Wishing Acorns", { loot: ["die", "draught"] }),
          trinket("Barkskin", { hearts: 1, hurt: { trap: -1 } }),
        ],
      },
    ),
  ],
};
