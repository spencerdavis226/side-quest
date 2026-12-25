import type { CardDefinition, PackDefinition } from "../game/types";
import { cardFactory, flip, roll } from "./author";
import { mindsLastCall } from "./last-call";

// Great Minds (2026-11-24, owner): everyone answers at once, so the whole
// table plays every card. Herd Mentality's rule (match the crowd; the odd one
// out pays) and Wavelength's scale (show a number of fingers) done as one
// card each. Nothing is counted between cards.
//
// Herd prompts are `minds.herd-NNN` and scale prompts `minds.scale-NNN`, by
// position in their lists: append only, and never reuse a number. A retired
// prompt stays as `null`. The rest are by slug.
const card = cardFactory("minds");

type Prompt = [title: string, prompt: string] | null;

// "On 3, everyone names <prompt>. Lone answers drink 2."
// Curated for high table convergence: pop culture, food, games, and everyday
// classics where most friends land on the same top picks and outliers drink.
const herd: Prompt[] = [
  ["Star Wars GOAT", "the best Star Wars movie"],
  ["Pop-Tart Pick", "the best Pop-Tart flavor"],
  ["Pixar Classic", "the best Pixar movie"],
  ["Fast Food Fries", "the fast food chain with the best fries"],
  ["Pizza Topping", "the best pizza topping"],
  ["Starter Pick", "the best original starter Pokemon"],
  ["Ice Cream Scoop", "the best ice cream flavor"],
  ["Mario Kart Main", "the best Mario Kart character"],
  ["Girl Scout Box", "the best Girl Scout cookie"],
  ["Gatorade Color", "the best Gatorade flavor"],
  ["Chipotle Bowl", "the best Chipotle protein"],
  ["Doritos Bag", "the best Doritos flavor"],
  ["Marvel Peak", "the best Marvel movie"],
  ["Hogwarts House", "the best Harry Potter house"],
  ["Bikini Bottom", "the best SpongeBob character"],
  ["Swamp Legend", "the best Shrek character"],
  ["Dunder Mifflin", "the best character from The Office"],
  ["Breakfast Champ", "the best cereal of all time"],
  ["Halloween Bag", "the best Halloween candy"],
  ["Cape Crusader", "the best superhero of all time"],
  ["Disney Vault", "the best animated Disney movie"],
  ["Board Game GOAT", "the best classic board game"],
  ["Console War", "the best video game console ever"],
  ["Taco Bell Run", "the best item on the Taco Bell menu"],
  ["Cold One", "the best domestic beer"],
  ["Bar Order", "the best cocktail to order at a bar"],
  ["Morning Plate", "the best breakfast food"],
  ["Best Holiday", "the best holiday of the year"],
  ["Stream King", "the best streaming service"],
  ["Burger Crown", "the best fast food burger chain"],
  ["Sauce Boss", "the best dipping sauce for fries"],
  ["Wing Night", "the best chicken wing flavor"],
  ["Fountain Soda", "the best soda of all time"],
  ["Cookie Jar", "the best store-bought cookie"],
  ["Donut Shop", "the best donut flavor"],
  ["Pasta Night", "the best pasta shape"],
  ["Cheese Board", "the best type of cheese"],
  ["Good Boy", "the best dog breed"],
  ["Best Season", "the best season of the year"],
  ["Superpower", "the best superpower to have"],
  ["Karaoke Anthem", "the ultimate crowd-pleasing karaoke song"],
  ["Best Sitcom", "the best sitcom of all time"],
  ["Toon Time", "the best cartoon from childhood"],
  ["Snack Aisle", "the best salty road trip snack"],
  ["Pro Sports", "the best sport to watch live"],
  ["Card Table", "the best classic card game"],
  ["Phone Time", "the social media app you use most"],
  ["Best Day", "the best day of the week"],
  ["Fruit Bowl", "the best fruit"],
  ["Chip Bowl", "the best potato chip flavor"],
  ["Deli Order", "the best classic sandwich"],
  ["Coffee Run", "the best coffee chain"],
  ["Drunk Food", "the best food after 2 AM"],
  ["Hangover Cure", "the best hangover cure"],
  ["Best Swear", "the best swear word"],
  ["Top Emoji", "the emoji you use the most"],
  ["Movie Snack", "the best movie theater snack"],
  ["State Fair", "the best carnival or fair food"],
  ["Party Game", "the best drinking game besides this one"],
  ["Action Hero", "the best action movie of all time"],
  ["Comedy Gold", "the funniest comedy movie ever"],
  ["Horror Icon", "the most iconic horror movie villain"],
  ["Comfort Watch", "the best TV show to rewatch"],
  ["Drive-Thru Loyalty", "the fast food chain you'd die defending"],
  ["Pizza Crime", "the worst pizza topping"],
];

// "Show 1 to 5 fingers on 3: <prompt>? Furthest from you drinks 2."
const scale: Prompt[] = [
  ["Gross-o-Meter", "how gross is a hot tub"],
  ["Pool Rules", "how normal is peeing in the pool"],
  ["Sushi Trust", "how safe is gas-station sushi"],
  ["Dad Bod", "how hot is a dad bod"],
  ["Side Hustle", "how much could the drawer's feet earn"],
  ["Floor Food", "how long is the five-second rule"],
  ["Ghost Story", "how haunted is this place"],
  ["Sent at 3 AM", "how bad will tonight's worst drunk text be"],
  ["Pineapple", "how good is pineapple on pizza"],
  ["Clown Car", "how scary are clowns"],
  ["Breath Check", "how bad is the drawer's breath right now"],
  ["Seat Cover", "how gross is a gas-station toilet seat"],
  ["Cold Slice", "how good is cold pizza for breakfast"],
  ["Croc Check", "how acceptable are Crocs at a wedding"],
  ["Sloppy Meter", "how drunk is the drunkest one here"],
  ["Shower Pee", "how gross is peeing in the shower"],
  ["Raw Dough", "how worth it is raw cookie dough"],
  ["Pigeon Intel", "how much do pigeons know"],
  ["Tomorrow", "how bad will tomorrow morning be"],
  // 2026-12-05: a sub-deck of its own, so more of them.
  ["Ex Factor", "how likely is texting an ex tonight"],
  ["Bed Head", "how bad is your hair right now"],
  ["Hot Dog Debate", "how much is a hot dog a sandwich"],
  ["Karaoke Odds", "how likely is karaoke tonight"],
  ["Cat Person", "how much better are cats than dogs"],
  ["Hangover Forecast", "how bad will your hangover be"],
  ["Rizz Rating", "how good is the drawer's rizz"],
  ["Leg Day", "how skippable is leg day"],
  ["Pants Optional", "how normal is no pants at home"],
  ["Reply Time", "how fast should a crush text back"],
  ["Socks and Sandals", "how stylish are socks with sandals"],
  ["Ketchup Crime", "how wrong is ketchup on a steak"],
  ["Mustache Check", "how good does a mustache look"],
  ["Group Chat Chaos", "how chaotic is your group chat"],
  ["Cheap Beer", "how good is cheap beer, honestly"],
  ["One and Done", "how okay is ghosting after one date"],
  ["Tipsy Meter", "how drunk are you right now"],
  ["Road Rage", "how angry do you get in traffic"],
  ["Moon Landing", "how real was the moon landing"],
  ["Weather Chat", "how much do you hate small talk"],
  ["Skydive", "how likely is skydiving in your future"],
  ["Ick Meter", "how big an ick is bad texting"],
  ["Brunch Worth", "how worth it is bottomless brunch"],
  ["Camping Vibes", "how fun is camping, honestly"],
  ["Office Party", "how wild was your last work party"],
  ["Fame Odds", "how famous will the drawer get"],
  ["Tan Lines", "how bad is your farmer's tan"],
  ["Tattoo Regret", "how much do you regret a tattoo"],
  ["Wedding Crier", "how hard do you cry at weddings"],
  ["Spice Level", "how spicy can you handle"],
  ["Boomer Score", "how boomer is the drawer"],
  ["Nap Rating", "how good is a nap right now"],
  ["Gamer Level", "how much of a gamer are you"],
  ["Lie Ability", "how good a liar is the drawer"],
  ["Gym Rat", "how often do you actually lift"],
  ["Beach or Pool", "how much better is the beach"],
  ["Dance Floor", "how good a dancer are you"],
  ["Alarm Snooze", "how many snoozes is normal"],
  ["Parent Text", "how fast do you text your mom back"],
  ["Ghost Town", "how dead is this party right now"],
  ["Cringe Check", "how cringe was your first profile pic"],
];

const pad = (n: number) => String(n).padStart(3, "0");

const herdCards = herd.flatMap((p, i) =>
  p
    ? [
        card(
          `herd-${pad(i + 1)}`,
          p[0],
          "group",
          `On 3, everyone names ${p[1]}. Lone answers drink 2.`,
        ),
      ]
    : [],
);

const scaleCards = scale.flatMap((p, i) =>
  p
    ? [
        card(
          `scale-${pad(i + 1)}`,
          p[0],
          "group",
          `Show 1 to 5 fingers on 3: ${p[1]}? Furthest from you drinks 2.`,
        ),
      ]
    : [],
);

const specials: CardDefinition[] = [
  card(
    "hive-mind",
    "Hive Mind",
    "group",
    "On 3, everyone names a body part. Lone answers drink 2. Everyone matches: you drink 5.",
  ),
  card(
    "mind-meld",
    "Mind Meld",
    "challenge",
    "You and your left neighbor say a word at once until you match. Each miss, both drink 1.",
  ),
  card(
    "majority-rules",
    "Majority Rules",
    "group",
    "On 3, everyone points up or down. The smaller side drinks 2. A tie, everyone drinks 2.",
  ),
  card(
    "finger-count",
    "Finger Count",
    "group",
    "On 3, everyone shows 1 to 6 fingers. Then roll d6.",
    roll(1, 6, "Everyone showing {total} drinks {total}."),
  ),
  card(
    "coin-beer-or-liquor",
    "Beer or Liquor",
    "group",
    "On 3, everyone says beer or liquor. Then flip the coin.",
    flip(
      "Tails. Everyone who said beer drinks 2.",
      "Heads. Everyone who said liquor drinks 2.",
    ),
  ),
];

// Sub-decks (2026-12-05): the even deal gives the herd (with the specials)
// and the scale the same share of the pack's draws.
const mindsDeck = [
  ...[...herdCards, ...specials].map((c) => ({ ...c, deck: "herd" })),
  ...scaleCards.map((c) => ({ ...c, deck: "scale" })),
];

export const mindsCards: CardDefinition[] = [...mindsDeck, ...mindsLastCall];

export const mindsPack: PackDefinition = {
  version: 1,
  id: "minds",
  logo: "art/packs/minds.svg",
  title: "Great Minds",
  description:
    "Everyone answers on 3. Match the crowd or pay for it: the odd ones out drink.",
  cardIds: mindsDeck.map((c) => c.id),
  lastCall: mindsLastCall.map((c) => c.id),
};
