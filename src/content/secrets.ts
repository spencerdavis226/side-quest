import type {
  CardDefinition,
  PackDefinition,
  TimerDefinition,
} from "../game/types";
import { cardFactory } from "./author";
import { outbreakDeck, outbreakPlanted } from "./outbreak";

// Secrets & surprises (Secrets & fuses until 2026-11-24): hold-to-read
// secrets, hidden fuses and a visible clock, plus Outbreak's callbacks.
// The mechanics are borrowed from party games (Paranoia, Killer, Heads Up,
// Taboo, charades, 5 Second Rule, hot potato); every prompt is written for
// this table. A secret shows only while a player holds the card's plaque; a
// timed card can't be put aside until its time is up. A fuse passes the phone
// round the table until it blows. Nothing is saved between cards.
//
// IDs are `secrets.<kind>-NN` by position in each list; append new entries
// at the end of a list and never reuse a number.
const card = cardFactory("secrets");
const id = (kind: string, index: number) =>
  `${kind}-${String(index + 1).padStart(2, "0")}`;
const fuse = (end: string, min = 15, max = 45): TimerDefinition => ({
  version: 1,
  kind: "fuse",
  min,
  max,
  end,
});
const countdown = (seconds: number, end: string): TimerDefinition => ({
  version: 1,
  kind: "countdown",
  seconds,
  end,
});
const withSecret = (c: CardDefinition, secret: string): CardDefinition => ({
  ...c,
  secret,
});
const withTimer = (c: CardDefinition, timer: TimerDefinition) => ({
  ...c,
  timer,
});

// --- Secrets ---------------------------------------------------------------

const paranoia = [
  "Who here would you least trust with your unlocked phone?",
  "Who here is most likely to have a secret account?",
  "Who here would you call to help hide a body?",
  "Who here has the worst taste in partners?",
  "Who here would last longest in a zombie apocalypse?",
  "Who here talks about you behind your back?",
  "Who here would you want to be stuck in an elevator with?",
  "Who here is the worst kisser, judging by vibes alone?",
  "Who here would sell out the whole group for $10,000?",
  "Who here has the most embarrassing search history?",
  "Who here is secretly the most competitive?",
  "Who here would you trust to dress you for a wedding?",
  "Who here would you eat first after a plane crash?",
  "Who here has the highest body count?",
  "Who here would you least want to share a bed with?",
  "Who here is most likely to have a dark side nobody's seen?",
  "Who here gives the worst advice?",
  "Who here would you call at 3 a.m. in a real crisis?",
  "Who here should never be allowed to plan a trip?",
  "Who here is most likely to get arrested this year?",
  "Who is the best-looking person at this table?",
  "Who here would you swap lives with for a week?",
  "Who here is faking having their life together?",
  "Who here would cry first in an argument?",
  "Who here has the most annoying laugh?",
  "Who here would you pick as your wingman tonight?",
  "Who here is the worst driver?",
  "Who here wins a fistfight against everyone else?",
  "Who here is most likely to ghost someone?",
  "Who here owes someone at this table an apology?",
  // 2026-12-05 (owner: "brainstorm a ton of other paranoia cards").
  "Who here has the most chaotic dating history?",
  "Who here has sent the most unhinged text after midnight?",
  "Who here would you never introduce to your parents?",
  "Who here has the worst rizz?",
  "Who here has a crush on someone at this table?",
  "Who here would you trust least alone with your partner?",
  "Who here would you pick for a one-night stand, no strings?",
  "Who here would be the worst person to date?",
  "Who here thinks they're funnier than they are?",
  "Who here is the most fake nice?",
  "Who here has the worst haircut right now?",
  "Who here is the biggest one-upper?",
  "Who here would you mute on social media?",
  "Who here dresses like their mom still picks their clothes?",
  "Who here has the worst music taste?",
  "Who here is the cheapest?",
  "Who here is the worst tipper?",
  "Who here complains the most?",
  "Who here would you least want to work for?",
  "Who here would rat you out to the cops first?",
  "Who here would you trust with your bank PIN?",
  "Who here would ditch you at a party for a hookup?",
  "Who here has screenshotted your texts and sent them on?",
  "Who here knows your worst secret?",
  "Who here would you want as your lawyer?",
  "Who here would you trust to hold your drink?",
  "Who here would forget your birthday?",
  "Who here would you call to bail you out of jail?",
  "Who here would you bring to a knife fight?",
  "Who here would survive longest alone in the woods?",
  "Who here would win a reality show?",
  "Who here would you want as a cellmate?",
  "Who here would you trust to raise your kid?",
  "Who here would you let pick your tattoo?",
  "Who here would make the best villain?",
  "Who here would you want next to you in a bar fight?",
  "Who here would be the worst to be stranded with?",
  "Who here peaked in high school?",
  "Who here is the biggest liar?",
  "Who here would you uninvite from your wedding?",
  "Who here is the drunkest right now?",
  "Who here should text their mom back?",
  "Who here owes you money?",
  "Who here would you trade for a stranger at the next table?",
  "Who here has changed the most since you met them?",
  "Who here is secretly the smartest?",
  "Who here talks the most and says the least?",
  "Who here did you not like when you first met?",
];

const missions = [
  'Get someone to say the word "literally."',
  "Get someone to give you a high five.",
  "Get two people to cheers with you at once.",
  "Get someone to tell you what time it is.",
  'Work the word "pineapple" into conversation twice.',
  "Get someone to repeat a sentence back to you.",
  "Get someone to stand up.",
  "Get someone to hand you something.",
  "Get the table singing, even one line.",
  "Get someone to show you a photo on their phone.",
  'Make someone say "what?" three times.',
  "Get someone to swap seats with you.",
  "Get someone to say your name.",
  "Get someone to agree with an obviously false fact.",
  "Say one full sentence in a British accent without explaining it.",
  "Tell a terrible joke and get someone to laugh at it.",
  "Get someone to ask you about your childhood.",
  'Get someone to say "I love you."',
  "Make someone drink at the same moment as you, three times.",
  "Get someone to compliment your outfit.",
  // 2026-12-05: variety for the sub-decks.
  "Get someone to tell you a secret.",
  "Get someone to take a selfie with you.",
  'Get someone to say "no way."',
  "Get someone to top up your drink.",
  "Get someone to hum a song.",
  "Get someone to name their first pet.",
  'Get someone to say "same."',
  "Get someone to tell you their star sign.",
  "Get two people arguing about something pointless.",
  "Get someone to do an impression.",
  'Get someone to say "bro."',
  "Get the whole table to clap.",
  'Get someone to say "sorry."',
  "Get someone to tell you their phone battery percentage.",
  'Say "moist" three times without explaining why.',
  "Get someone to whisper something to you.",
  "Get someone to name their celebrity crush.",
  "Get someone to show you their lock screen.",
  "Get someone to stretch.",
  "Get someone to text you right now.",
];

// Answers checked against standard references; keep only claims with a
// settled answer.
const facts = [
  "FACT: Octopuses have three hearts.",
  "CAP: Goldfish only have a three-second memory.",
  "FACT: Honey found in ancient Egyptian tombs was still edible.",
  "CAP: You can see the Great Wall of China from space with the naked eye.",
  "FACT: Bananas are berries, but strawberries are not.",
  "FACT: Venus is hotter than Mercury.",
  "CAP: Bulls charge because the color red makes them angry.",
  "FACT: Scotland's national animal is the unicorn.",
  "CAP: Napoleon was unusually short for his time.",
  "FACT: Cleopatra lived closer to the Moon landing than to the building of the Great Pyramid.",
  "FACT: Wombat poop is cube-shaped.",
  "CAP: Humans only use 10% of their brains.",
  "FACT: Oxford University is older than the Aztec Empire.",
  "CAP: Lightning never strikes the same place twice.",
  "CAP: Shaving makes hair grow back thicker.",
  "FACT: Sharks have been around longer than trees.",
];

const TRUTH =
  "Tell the truth. Every word. No story of your own? Tell a true one about someone here.";
const LIE = "Lie. Make it up and sell it.";
// Each topic is dealt once as a truth and once as a lie (story-07 onwards
// flip story-01 to 06), so knowing the topic never gives the answer away.
// Since 2026-11-25 the second telling has its own title (titles are unique);
// both still share the topic, so the rules give nothing away.
const storyTopics: [
  title: string,
  again: string,
  topic: string,
  first: string,
][] = [
  ["Worst Date", "Date From Hell", "your worst date story", LIE],
  ["Police Story", "Run-In With the Law", "your best cop story", TRUTH],
  ["Celebrity Sighting", "Star Struck", "your best celebrity story", LIE],
  ["ER Visit", "Hospital Story", "your dumbest injury story", TRUTH],
  ["Worst Job", "Job From Hell", "your worst job story", LIE],
  ["Worst Hangover", "Day After", "your worst hangover story", TRUTH],
];
const stories: [title: string, topic: string, secret: string][] = [
  ...storyTopics.map(([title, , topic, first]): [string, string, string] => [
    title,
    topic,
    first,
  ]),
  ...storyTopics.map(([, again, topic, first]): [string, string, string] => [
    again,
    topic,
    first === LIE ? TRUTH : LIE,
  ]),
];

const secretRules = [
  'Nobody may say the word "drink."',
  "Nobody may point with a finger.",
  "Nobody may say anyone's name.",
];

// One title per card (2026-11-25, owner: "make titles unique"). A secret
// card's title never hints at its secret; a list's order follows its prompts.
const PARANOIA_TITLES = [
  "Paranoia",
  "Pure Paranoia",
  "Who Says?",
  "Hushed Tones",
  "Ear to Ear",
  "Pass the Whisper",
  "Under Your Breath",
  "Psst",
  "Tell No One",
  "Need to Know",
  "Eyes Only",
  "Classified",
  "Off the Record",
  "Between Us",
  "Sworn to Secrecy",
  "Hush Hush",
  "Strictly Private",
  "Mum's the Word",
  "Lips Sealed",
  "Not Telling",
  "Whose Name?",
  "Name Drop",
  "Don't Ask",
  "Read My Lips",
  "Secret Ballot",
  "Burn After Reading",
  "The Whisper",
  "The Quiet Part",
  "Plausible Deniability",
  "Just Between Friends",
  "Hearsay",
  "Rumor Mill",
  "Just Curious",
  "Don't Look at Me",
  "Asking for a Friend",
  "No Comment",
  "Pinky Swear",
  "Need a Minute",
  "Quiet Quitter",
  "Side Eye",
  "Hot Goss",
  "Spill the Tea",
  "Leaky Faucet",
  "Small Talk",
  "Whisper Network",
  "The Grapevine",
  "Sealed Lips",
  "Not It",
  "Nobody Saw",
  "Guilty Look",
  "Says You",
  "Under Oath",
  "Pleading the Fifth",
  "Tight Lipped",
  "Nervous Laugh",
  "Wandering Eyes",
  "Inside Voice",
  "The Accused",
  "Name Names",
  "Second Guessing",
  "Under Suspicion",
  "Suspect List",
  "Prime Suspect",
  "Pointing Fingers",
  "Cold Sweat",
  "Shifty Eyes",
  "Mixed Signals",
  "Keep Guessing",
  "Odd One Out",
  "Wait, Me?",
  "Trust Issues",
  "Not a Clue",
  "The Long Pause",
  "Stone Faced",
  "Nothing to See",
  "Overthinking",
  "Crickets",
  "Hold That Thought",
];
const MISSION_TITLES = [
  "Secret Mission",
  "Undercover",
  "Deep Cover",
  "Sleeper Agent",
  "Double Agent",
  "Inside Job",
  "Covert Op",
  "Mission Briefing",
  "Agent in Place",
  "The Mole",
  "Code Name",
  "Field Agent",
  "Black Ops",
  "Stealth Mode",
  "Spy Games",
  "Smooth Operator",
  "Long Con",
  "The Setup",
  "Sneaky Work",
  "Mission Accepted",
  // 2026-12-05: variety for the sub-decks.
  "Inside Man",
  "Deep Undercover",
  "Wiretap",
  "Safehouse",
  "Dead Drop",
  "The Handler",
  "Cover Story",
  "Extraction",
  "Codebreaker",
  "Surveillance",
  "Honeypot",
  "The Cleaner",
  "Burner Phone",
  "Recon",
  "Infiltrator",
  "Night Shift",
  "The Briefcase",
  "Exit Plan",
  "Wire Transfer",
  "Under the Radar",
];
const FACT_TITLES = [
  "Fact or Cap",
  "True or Cap",
  "Says Who?",
  "Trust Me",
  "Big If True",
  "Look It Up",
  "Wait, Really?",
  "Source?",
  "Citation Needed",
  "Bet?",
  "Swear On It",
  "Hear Me Out",
  "Pub Trivia",
  "You Sure?",
  "Know-It-All",
  "Smart Mouth",
];
const RULE_TITLES = ["Secret Rule", "Hidden Law", "Fine Print"];
const FOREHEAD_TITLES = [
  "Forehead",
  "Heads Up",
  "Head Case",
  "Big Head",
  "Thinking Cap",
  "Headliner",
  "Head Scratcher",
  "Use Your Head",
  "Over Your Head",
  "Head Start",
  "Headband",
  "Hot Head",
  "Head Count",
  "Airhead",
  "Blockhead",
  "Bobblehead",
];
const BANNED_TITLES = [
  "No Saying It",
  "Talk Around It",
  "Don't Say It",
  "Word Police",
  "Forbidden Words",
  "Say Less",
  "Mind Your Words",
  "Bite Your Tongue",
  "Off Limits",
  "Banned List",
  "Watch Your Mouth",
  "Clue Giver",
  "Dance Around It",
  "Hint Hint",
  "Careful Now",
  "Tongue Tied",
];
const CHARADE_TITLES = [
  "Act It Out",
  "Charades",
  "Silent Movie",
  "Mime Time",
  "No Words",
  "Body Language",
  "Show Me",
  "Silent Scene",
  "Dumb Show",
  "Lights, Mime, Action",
];
const QUICK_TITLES = [
  "Three in Five",
  "Drawer Dive",
  "Sick Day",
  "Date Don'ts",
  "Pizza Crimes",
  "Game Night",
  "Frat House",
  "Exit Strategy",
  "Sing-Along",
  "Boss Texts",
  // 2026-12-05: variety for the sub-decks.
  "Purse Search",
  "Running Late",
  "Smooth Talker",
  "Pump and Go",
  "Tattoo Remorse",
  "Bad Idea",
  "Microwave Crimes",
  "Speak Now",
  "Rhyme Crime",
  "Mom Can't Know",
];
const POTATO_TITLES = [
  "Hot Potato",
  "Drive-Thru Potato",
  "Pokémon Potato",
  "Cocktail Potato",
  "Swiftie Potato",
  "Slang Potato",
  // 2026-12-05: variety for the sub-decks.
  "Passport Potato",
  "Disney Potato",
  "Car Potato",
  "Pizza Potato",
  "Marvel Potato",
  "Cereal Potato",
];

const secretCards: CardDefinition[] = [
  ...paranoia.map((question, i) =>
    withSecret(
      card(
        id("paranoia", i),
        PARANOIA_TITLES[i]!,
        "group",
        "Read alone, then say a name. That player can drink 5 to see the question.",
      ),
      question,
    ),
  ),
  ...missions.map((mission, i) =>
    withSecret(
      card(
        id("mission", i),
        MISSION_TITLES[i]!,
        "challenge",
        "Read alone; do it before your next turn. Done: others drink 3. Caught: you drink 3.",
      ),
      mission,
    ),
  ),
  ...facts.map((claim, i) =>
    withSecret(
      card(
        id("fact", i),
        FACT_TITLES[i]!,
        "group",
        "Read alone and say only the claim. On three, everyone votes fact or cap. Wrong votes drink 2.",
      ),
      claim,
    ),
  ),
  ...stories.map(([title, topic, secret], i) =>
    withSecret(
      card(
        id("story", i),
        title,
        "challenge",
        `Read alone, then tell ${topic}. Everyone votes truth or lie. Wrong votes drink 2.`,
      ),
      secret,
    ),
  ),
  ...secretRules.map((rule, i) =>
    withSecret(
      card(
        id("rule", i),
        RULE_TITLES[i]!,
        "rule",
        "Read alone. It holds the rest of the game; anyone you catch breaking it drinks 2.",
      ),
      rule,
    ),
  ),
];

// --- The clock -------------------------------------------------------------

const foreheadWords = [
  "Hangover",
  "Skinny dipping",
  "Bachelor party",
  "Designated driver",
  "Walk of shame",
  "Beer pong",
  "Group chat",
  "Pub crawl",
  "Tailgate",
  "Hot tub",
  "Bar fight",
  "Spring break",
  "Wine mom",
  "Ugly sweater",
  "Fake ID",
  "Jägerbomb",
];

const banned = [
  "TEQUILA. Banned: shot, Mexico, lime, salt, margarita.",
  "WEDDING. Banned: marry, bride, groom, ring, dress.",
  "BARTENDER. Banned: bar, drink, serve, tip, cocktail.",
  "VEGAS. Banned: casino, gamble, Nevada, strip, Elvis.",
  "DATING APP. Banned: swipe, date, match, profile, phone.",
  "CAMPFIRE. Banned: fire, camp, s'mores, wood, marshmallow.",
  "BRUNCH. Banned: mimosa, eggs, Sunday, breakfast, lunch.",
  "SUNBURN. Banned: sun, beach, red, burn, lotion.",
  "KARAOKE. Banned: sing, song, microphone, bar, lyrics.",
  "PIZZA. Banned: cheese, slice, pepperoni, Italy, delivery.",
  "UBER. Banned: car, ride, app, driver, Lyft.",
  "AIRPORT. Banned: plane, flight, gate, security, TSA.",
  "BEACH. Banned: sand, ocean, sun, waves, towel.",
  "WINE. Banned: grape, red, white, glass, bottle.",
  "BACHELORETTE. Banned: bride, party, wedding, sash, Nashville.",
  "TATTOO. Banned: ink, needle, skin, arm, artist.",
];

const charades = [
  "Parallel parking a limo.",
  "Sneaking in at 4 a.m. and getting caught.",
  "A bartender ignoring you.",
  "Dropping your phone in a pool.",
  "Doing a keg stand.",
  "Walking into a glass door.",
  "A group selfie going wrong.",
  "Opening a beer with your teeth.",
  "Failing a sobriety test.",
  "Building IKEA furniture drunk.",
];

const quickfire = [
  "beers you'd actually order",
  "things in a junk drawer",
  "reasons to call in sick",
  "things never to say on a date",
  "wrong pizza toppings",
  "drinking games",
  "things at a frat house",
  "excuses to leave a party",
  "songs everyone knows",
  "texts not to send your boss",
  // 2026-12-05: variety for the sub-decks.
  "things in a purse",
  "excuses for being late",
  "pickup lines",
  "things at a gas station",
  "bad tattoo ideas",
  "reasons to text an ex",
  "things you shouldn't microwave",
  "things to yell at a wedding",
  "words that rhyme with drunk",
  "things you'd hide from your mom",
];

const clockCards: CardDefinition[] = [
  ...foreheadWords.map((word, i) =>
    withTimer(
      withSecret(
        card(
          id("forehead", i),
          FOREHEAD_TITLES[i]!,
          "challenge",
          "Start the clock. Phone on forehead, press Hold to read; guess from the table's clues.",
        ),
        word,
      ),
      countdown(30, "Time. Got it? Give 3. Still guessing? Drink 3."),
    ),
  ),
  ...banned.map((word, i) =>
    withTimer(
      withSecret(
        card(
          id("banned", i),
          BANNED_TITLES[i]!,
          "challenge",
          "Read alone. Start the clock; get the table to guess the word without a banned word.",
        ),
        word,
      ),
      countdown(
        60,
        "Time. Guessed clean? Give 3. Banned word or no guess? Drink 3.",
      ),
    ),
  ),
  ...charades.map((scene, i) =>
    withTimer(
      withSecret(
        card(
          id("charade", i),
          CHARADE_TITLES[i]!,
          "challenge",
          "Read alone. Start the clock and act it out, no words or sounds. The table guesses.",
        ),
        scene,
      ),
      countdown(
        45,
        "Time. Someone guessed? You both give 2. Nobody did? You drink 3.",
      ),
    ),
  ),
  ...quickfire.map((topic, i) =>
    withTimer(
      card(
        id("quick", i),
        QUICK_TITLES[i]!,
        "category",
        `Start the clock and name three ${topic}. The table calls duds.`,
      ),
      countdown(5, "Time. Didn't get three? Drink 3. Did? Give 3."),
    ),
  ),
  withTimer(
    card(
      "clock-silence",
      "Dead Silence",
      "group",
      "Start the clock. Everyone stays silent until time's up; first to make a sound drinks 3.",
    ),
    countdown(30, "Time. Everyone who stayed silent gives 1."),
  ),
  withTimer(
    card(
      "clock-stare",
      "Staring Contest",
      "challenge",
      "Start the clock and stare down your left neighbor. First to look away or laugh drinks 3.",
    ),
    countdown(30, "Time. Nobody broke? You both drink 2."),
  ),
  withTimer(
    card(
      "clock-straight-face",
      "Straight Face",
      "challenge",
      "Start the clock. Everyone tries to make you laugh; keep a straight face the whole time.",
    ),
    countdown(30, "Time. Cracked? Drink 3. Held it? Everyone else drinks 2."),
  ),
  withTimer(
    card(
      "clock-plank",
      "Plank It",
      "challenge",
      "Start the clock and hold a plank until time's up. Drop early and you drink 4.",
    ),
    countdown(30, "Time. Still up? Give 4."),
  ),
  withTimer(
    card(
      "clock-alphabet",
      "Backwards",
      "challenge",
      "Start the clock and say the alphabet backwards, Z to A, before time runs out.",
    ),
    countdown(20, "Time. Made it to A? Give 3. Didn't? Drink 3."),
  ),
  withTimer(
    card(
      "clock-waterfall",
      "Timed Waterfall",
      "sip",
      "Start the clock. Everyone drinks until time's up; anyone who stops early drinks 2 more.",
    ),
    countdown(5, "Time. Everyone stops drinking."),
  ),
  withTimer(
    card(
      "clock-wall-sit",
      "Wall Sit",
      "challenge",
      "Start the clock and wall sit until time's up. Stand early and you drink 4.",
    ),
    countdown(30, "Time. Still sitting? Give 4."),
  ),
  withTimer(
    card(
      "clock-flamingo",
      "Flamingo",
      "group",
      "Start the clock. Everyone stands on one leg; the first to touch down drinks 3.",
    ),
    countdown(30, "Time. Everyone still on one leg gives 1."),
  ),
  withTimer(
    card(
      "clock-no-blinking",
      "No Blinking",
      "challenge",
      "Start the clock and don't blink until time's up. Your left neighbor watches.",
    ),
    countdown(15, "Time. Blinked? Drink 3. Didn't? Give 3."),
  ),
  withTimer(
    card(
      "clock-tongue-twister",
      "Tongue Twister",
      "challenge",
      'Start the clock and say "red lorry, yellow lorry" five times before time runs out.',
    ),
    countdown(10, "Time. Tripped up or ran out? Drink 3. Nailed it? Give 3."),
  ),
  withTimer(
    card(
      "clock-hum",
      "Hum That Tune",
      "group",
      "Start the clock and hum a song. Everyone else races to name it.",
    ),
    countdown(30, "Time. Named? You and the guesser give 2. Nobody? Drink 3."),
  ),
];

// --- Fuses -----------------------------------------------------------------
// The phone goes round the table until the fuse blows.

const PHONE_3 = "Boom. Whoever's holding the phone drinks 3.";
const potato: [topic: string, end: string][] = [
  ["beer brand", PHONE_3],
  ["fast-food chain", PHONE_3],
  ["Pokémon", "Boom. Whoever's holding the phone drinks 4."],
  ["cocktail", "Boom. Whoever's holding the phone takes a shot."],
  ["Taylor Swift song", "Boom. Whoever's holding the phone drinks 4."],
  [
    'word for "drunk"',
    "Boom. Whoever's holding the phone finishes their drink.",
  ],
  // 2026-12-05: variety for the sub-decks.
  ["country", PHONE_3],
  ["Disney movie", PHONE_3],
  ["car brand", PHONE_3],
  ["pizza topping", "Boom. Whoever's holding the phone drinks 4."],
  ["Marvel hero", PHONE_3],
  ["breakfast cereal", PHONE_3],
];

const fuseCards: CardDefinition[] = [
  ...potato.map(([topic, end], i) =>
    withTimer(
      card(
        id("potato", i),
        POTATO_TITLES[i]!,
        "category",
        `Light the fuse. Name a ${topic}, then pass the phone left. No repeats.`,
      ),
      fuse(end),
    ),
  ),
  withTimer(
    card(
      "fuse-compliment",
      "Compliment Bomb",
      "group",
      "Light the fuse. Compliment your left neighbor and pass them the phone; they do the same.",
    ),
    fuse(PHONE_3),
  ),
  withTimer(
    card(
      "fuse-rhyme",
      "Rhyme Bomb",
      "category",
      "Light the fuse. Rhyme with beer, then pass the phone left. No repeats.",
    ),
    fuse(PHONE_3),
  ),
  withTimer(
    card(
      "fuse-buzz",
      "Buzz Bomb",
      "group",
      "Light the fuse. Pass the phone left counting up; say buzz on 7s and multiples of 7.",
    ),
    fuse(PHONE_3),
  ),
  withTimer(
    card(
      "fuse-last-letter",
      "Last Letter",
      "category",
      "Light the fuse. Say any word, pass the phone left; the next starts on its last letter.",
    ),
    fuse(PHONE_3),
  ),
  withTimer(
    card(
      "fuse-toll",
      "Toll Bomb",
      "sip",
      "Light the fuse and pass the phone left. Each holder sips before passing it on.",
    ),
    fuse("Boom. Whoever's holding the phone drinks 3 more."),
  ),
  withTimer(
    card(
      "fuse-short",
      "Short Fuse",
      "group",
      "Light the fuse. Say a swear word, pass the phone left fast. No repeats.",
    ),
    fuse("Boom. Whoever's holding the phone takes a shot.", 5, 15),
  ),
];

// Sub-decks (2026-12-05): the even deal gives each of these the same share
// of the pack's draws (Outbreak's deck is the fifth, `outbreak.ts`). Keyed
// by the ID's kind, the part before its number or name.
const SUB_DECKS: Record<string, string> = {
  paranoia: "paranoia",
  mission: "missions",
  rule: "missions",
  fact: "guessing",
  story: "guessing",
  forehead: "guessing",
  banned: "guessing",
  charade: "guessing",
  quick: "clock",
  clock: "clock",
  potato: "clock",
  fuse: "clock",
};
const subDeck = (c: CardDefinition): CardDefinition => {
  const deck = SUB_DECKS[c.id.slice("secrets.".length).split("-")[0]];
  if (!deck) throw new Error(`No sub-deck for ${c.id}`);
  return { ...c, deck };
};

export const secretsCards: CardDefinition[] = [
  ...secretCards,
  ...clockCards,
  ...fuseCards,
].map(subDeck);

// Since 2026-11-24 (owner: combine packs) the pack also deals Outbreak's
// cards (`outbreak.ts`): viruses, grenades, debts and quizzes whose callbacks
// the app deals a few draws later. The pack was Secrets & fuses.
export const secretsPack: PackDefinition = {
  version: 1,
  id: "secrets",
  logo: "art/packs/secrets.svg",
  title: "Secrets & surprises",
  description:
    "Hold-to-read secrets, the clock and callbacks: Paranoia, Heads Up, hot potato, and viruses whose cure turns up later.",
  cardIds: [...secretsCards, ...outbreakDeck].map((c) => c.id),
  planted: outbreakPlanted.map((c) => c.id),
};
