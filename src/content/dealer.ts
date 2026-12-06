import type {
  CardDefinition,
  DiceOutcome,
  PackDefinition,
} from "../game/types";
import { cardFactory, flip, rollTable } from "./author";
import { dealerLastCall } from "./last-call";

// Dealer's Choice (2026-11-24, owner): bar card games done with dice. Ride
// the Bus, Pyramid and Screw the Dealer push your luck; here a pot card
// (`pot`) is rolled again and again: a win offers Cash out (give the pot) or
// Ride on (roll for the next, bigger pot), a bust drinks the pot. The pot on
// the line wears the card's ribbon. The rest are one-roll calls (red or
// black, high or low) and table moments. Every line is original.
//
// IDs are by slug. Never reuse one.
const card = cardFactory("dealer");

const win = (min: number, max: number, instruction: string): DiceOutcome => ({
  min,
  max,
  instruction,
  win: true,
});
const bust = (min: number, max: number, instruction: string): DiceOutcome => ({
  min,
  max,
  instruction,
});

/** A pot card: push your luck, one pot per pull. */
const potCard = (
  id: string,
  title: string,
  rules: string,
  dice: CardDefinition["dice"],
  pot: number[],
): CardDefinition => ({ ...card(id, title, "challenge", rules, dice), pot });

const pots: CardDefinition[] = [
  potCard(
    "night-bus",
    "Night Bus",
    "Roll to stay on the bus. Cash out and give the pot, or ride on. Bust and drink it.",
    rollTable(1, 6, [
      bust(1, 2, "Thrown off the bus."),
      win(3, 6, "Still riding."),
    ]),
    [2, 3, 5, 8],
  ),
  potCard(
    "roulette",
    "Roulette",
    "One chamber is loaded. Pull the trigger: cash out and give the pot, or go again.",
    rollTable(1, 6, [bust(1, 1, "Bang."), win(2, 6, "Click.")]),
    [1, 2, 3, 5, 8],
  ),
  potCard(
    "let-it-ride",
    "Let It Ride",
    "Double or nothing. Flip: cash out and give the pot, or let it ride.",
    flip("Tails. The house takes it.", "Heads. It rides.", true),
    [2, 4, 8],
  ),
  potCard(
    "snake-eyes",
    "Snake Eyes",
    "Roll 2d6 and pray for more than 4. Cash out and give the pot, or roll on.",
    rollTable(2, 6, [bust(2, 4, "Snakes. Bust."), win(5, 12, "Safe.")]),
    [2, 4, 6, 10],
  ),
  potCard(
    "penny-slots",
    "Penny Slots",
    "Pull the lever. Cash out and give the pot, or pull again. Lose and drink it.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! The machine eats your card. Bust."),
      bust(2, 6, "Nothing. Bust."),
      win(7, 19, "Cherries."),
      win(20, 20, "Natural 20! Jackpot row."),
    ]),
    [1, 2, 3, 4, 6, 10],
  ),
  potCard(
    "high-roller",
    "High Roller",
    "Big table, big pot. Roll: cash out and give it, or go again. Bust and drink it.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! Security walks you out. Bust."),
      bust(2, 10, "The house wins."),
      win(11, 19, "You win the hand."),
      win(20, 20, "Natural 20! The table applauds."),
    ]),
    [5, 10, 15],
  ),
  potCard(
    "seven-out",
    "Seven Out",
    "Roll 2d6. Anything but a 7 keeps you shooting. Cash out and give the pot, or roll on.",
    rollTable(2, 6, [
      win(2, 6, "Point. Keep shooting."),
      bust(7, 7, "Crapped out."),
      win(8, 12, "Point. Keep shooting."),
    ]),
    [2, 3, 5, 8, 12],
  ),
  potCard(
    "pyramid",
    "Pyramid",
    "Climb the pyramid one row a roll. Cash out and give the pot, or climb on.",
    rollTable(1, 6, [bust(1, 2, "You fall off."), win(3, 6, "Up a row.")]),
    [1, 2, 3, 4, 5],
  ),
  potCard(
    "chicken",
    "Chicken",
    "Roll to keep driving at the wall. Cash out and give the pot, or floor it.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! Through the wall. Bust."),
      bust(2, 4, "Crash."),
      win(5, 19, "Still driving."),
      win(20, 20, "Natural 20! The wall flinched."),
    ]),
    [1, 2, 4, 8, 16],
  ),
  potCard(
    "card-counter",
    "Card Counter",
    "Roll 2d6. Doubles and the pit boss spots you. Cash out and give the pot, or keep counting.",
    {
      ...rollTable(2, 6, [win(2, 12, "Clean.")]),
      doubles: "A pair. Spotted. Bust.",
    },
    [2, 4, 6, 8, 12],
  ),
  potCard(
    "beer-run",
    "Beer Run",
    "Run for the store before last call. Cash out and give the pot, or run on.",
    rollTable(1, 6, [
      bust(1, 1, "Cops. Bust."),
      bust(2, 2, "Closed. Bust."),
      win(3, 6, "Made it."),
    ]),
    [2, 4, 6],
  ),
  potCard(
    "hot-streak",
    "Hot Streak",
    "You can't miss tonight. Roll: cash out and give the pot, or stay hot.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! Frozen solid. Bust."),
      bust(2, 8, "Ice cold."),
      win(9, 19, "Still hot."),
      win(20, 20, "Natural 20! On fire."),
    ]),
    [2, 4, 6, 9, 12],
  ),
  // 2026-12-05: more pots, so the pack fills a game of its own.
  potCard(
    "double-down",
    "Double Down",
    "Double your bet each roll. Cash out and give the pot, or double down. Bust and drink it.",
    rollTable(1, 6, [bust(1, 2, "Dealer wins."), win(3, 6, "Doubled.")]),
    [2, 4, 8],
  ),
  potCard(
    "twenty-one",
    "Twenty-One",
    "Roll 2d6 and stay under 10. Cash out and give the pot, or hit again.",
    rollTable(2, 6, [win(2, 9, "Stay alive."), bust(10, 12, "Busted.")]),
    [2, 3, 5, 8],
  ),
  potCard(
    "parlay",
    "Parlay",
    "Stack the bets. Flip: cash out and give the pot, or parlay it. Tails and you drink it.",
    flip("Tails. The parlay dies.", "Heads. It stacks.", true),
    [1, 2, 4, 8, 16],
  ),
  potCard(
    "hot-hand",
    "Hot Hand",
    "Your hand is warm. Roll: cash out and give the pot, or keep it going.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! The dice hate you. Bust."),
      bust(2, 7, "Cold. Bust."),
      win(8, 19, "Still warm."),
      win(20, 20, "Natural 20! Blazing."),
    ]),
    [2, 3, 4, 6, 9],
  ),
  potCard(
    "triple-threat",
    "Triple Threat",
    "Roll 3d6 and beat 7. Cash out and give the pot, or roll on.",
    rollTable(3, 6, [bust(3, 7, "Too low. Bust."), win(8, 18, "Clear.")]),
    [2, 4, 6, 10],
  ),
  potCard(
    "long-shot",
    "Long Shot",
    "Long odds, fat pot. Roll: cash out and give it, or go again. Bust and drink it.",
    rollTable(1, 20, [
      bust(1, 1, "Natural 1! Nowhere near. Bust."),
      bust(2, 12, "Missed."),
      win(13, 19, "It lands."),
      win(20, 20, "Natural 20! Called it."),
    ]),
    [4, 8, 16],
  ),
  potCard(
    "scratch-ticket",
    "Scratch Ticket",
    "Scratch a square a roll. Cash out and give the pot, or keep scratching.",
    rollTable(1, 6, [bust(1, 2, "Blank. Bust."), win(3, 6, "Match.")]),
    [1, 2, 3, 5, 8],
  ),
  potCard(
    "photo-finish",
    "Photo Finish",
    "Your horse is neck and neck. Roll: cash out and give the pot, or ride on.",
    rollTable(1, 6, [bust(1, 3, "Lost by a nose."), win(4, 6, "In front.")]),
    [3, 6, 12],
  ),
  potCard(
    "loan-shark",
    "Loan Shark",
    "Roll 2d6. Under 4 or over 10, the shark collects. Cash out and give the pot, or borrow more.",
    rollTable(2, 6, [
      bust(2, 3, "The shark collects."),
      win(4, 10, "Still afloat."),
      bust(11, 12, "The shark collects."),
    ]),
    [2, 3, 5, 7],
  ),
  potCard(
    "final-hand",
    "Final Hand",
    "One more hand before close. Flip: cash out and give the pot, or play one more.",
    flip("Tails. Lights up. Bust.", "Heads. One more.", true),
    [3, 6],
  ),
];

const calls: CardDefinition[] = [
  card(
    "coin-red-or-black",
    "Red or Black",
    "group",
    "Everyone calls red or black. Then flip the coin.",
    flip(
      "Tails is black. Everyone who called red drinks 2.",
      "Heads is red. Everyone who called black drinks 2.",
    ),
  ),
  card(
    "higher-or-lower",
    "Higher or Lower",
    "group",
    "Everyone calls high or low. Then roll d6.",
    rollTable(1, 6, [
      {
        min: 1,
        max: 3,
        instruction: "Low. Everyone who called high drinks 2.",
      },
      {
        min: 4,
        max: 6,
        instruction: "High. Everyone who called low drinks 2.",
      },
    ]),
  ),
  card(
    "over-under",
    "Over Under",
    "group",
    "Everyone calls over or under 7. Then roll 2d6.",
    rollTable(2, 6, [
      {
        min: 2,
        max: 6,
        instruction: "Under. Everyone who called over drinks 2.",
      },
      {
        min: 7,
        max: 7,
        instruction: "Dead center. Everyone drinks 3. House wins.",
      },
      {
        min: 8,
        max: 12,
        instruction: "Over. Everyone who called under drinks 2.",
      },
    ]),
  ),
  card(
    "slot-machine",
    "Slot Machine",
    "challenge",
    "Pull the lever. Roll 3d6.",
    {
      ...rollTable(3, 6, [
        { min: 3, max: 18, instruction: "No jackpot. Drink {first}." },
      ]),
      doubles: "Jackpot! Everyone else drinks {total}.",
    },
  ),
  card(
    "boxcars",
    "Boxcars",
    "challenge",
    "Roll 2d6. A pair pays out; anything else costs you.",
    {
      ...rollTable(2, 6, [
        { min: 2, max: 12, instruction: "No pair. Drink {second}." },
      ]),
      doubles: "A pair! Give {total}.",
    },
  ),
  card(
    "coin-free-bet",
    "Free Bet",
    "sip",
    "The house gives you a free bet. Flip the coin.",
    flip("Tails. Give 2.", "Heads. Give 5."),
  ),
  // 2026-12-05: more calls.
  card(
    "sic-bo",
    "Sic Bo",
    "group",
    "Everyone calls big or small. Then roll 3d6.",
    rollTable(3, 6, [
      {
        min: 3,
        max: 10,
        instruction: "Small. Everyone who called big drinks 2.",
      },
      {
        min: 11,
        max: 18,
        instruction: "Big. Everyone who called small drinks 2.",
      },
    ]),
  ),
  card(
    "coin-call-the-toss",
    "Call the Toss",
    "group",
    "Everyone calls heads or tails out loud. Then flip the coin.",
    flip(
      "Tails. Everyone who called heads drinks 2.",
      "Heads. Everyone who called tails drinks 2.",
    ),
  ),
  card(
    "lucky-number",
    "Lucky Number",
    "group",
    "Everyone picks a number from 1 to 6 out loud. Then roll d6.",
    rollTable(1, 6, [
      {
        min: 1,
        max: 6,
        instruction:
          "Everyone who picked {total} gives 4. Everyone else drinks 1.",
      },
    ]),
  ),
  card(
    "spin-the-wheel",
    "Spin the Wheel",
    "group",
    "Spin the big wheel. Roll d20.",
    rollTable(1, 20, [
      { min: 1, max: 1, instruction: "Natural 1! Everyone drinks 2." },
      { min: 2, max: 5, instruction: "Everyone drinks 1." },
      { min: 6, max: 10, instruction: "You drink 3." },
      { min: 11, max: 15, instruction: "You give 3." },
      { min: 16, max: 19, instruction: "The youngest at the table drinks 3." },
      {
        min: 20,
        max: 20,
        instruction: "Natural 20! Everyone but you drinks 3.",
      },
    ]),
  ),
  card(
    "exacta",
    "Exacta",
    "group",
    "Everyone calls a total from 2 to 12. Then roll 2d6.",
    rollTable(2, 6, [
      {
        min: 2,
        max: 12,
        instruction:
          "Anyone who called {total} gives 5. Everyone else drinks 1.",
      },
    ]),
  ),
  card(
    "coin-insurance",
    "Insurance",
    "sip",
    "Buy insurance: drink 1 now. Then flip the coin.",
    flip("Tails. Claim denied. Drink 2 more.", "Heads. It pays out. Give 4."),
  ),
  card(
    "tipping-jar",
    "Tipping Jar",
    "sip",
    "Tip the dealer. Roll d6.",
    rollTable(1, 6, [
      { min: 1, max: 6, instruction: "Your left neighbor drinks {total}." },
    ]),
  ),
];

const table: CardDefinition[] = [
  card(
    "screw-the-dealer",
    "Screw the Dealer",
    "challenge",
    "Left neighbor picks 1 to 6 in their head. Two guesses. Hit: they drink 3. Miss both: you drink 3.",
  ),
  card(
    "pit-boss",
    "Pit Boss",
    "rule",
    "Until your next turn, you're the pit boss: anyone who touches their phone drinks 2.",
  ),
  card(
    "tip-your-dealer",
    "Tip Your Dealer",
    "sip",
    "Your left neighbor drinks 2 for the service.",
  ),
  card("comped", "Comped", "sip", "The house likes you. Give 4."),
  card(
    "poker-face",
    "Poker Face",
    "challenge",
    "Stare down your right neighbor. First to smile drinks 3.",
  ),
  card(
    "all-in",
    "All In",
    "sip",
    "Push it all in: finish your drink, then give out 6.",
  ),
  card(
    "whale",
    "Whale",
    "group",
    "Whoever has spent the most money tonight drinks 3. Money talks.",
  ),
  card(
    "house-always-wins",
    "House Always Wins",
    "group",
    "Everyone drinks 2. The house always wins.",
  ),
  card(
    "bad-beat",
    "Bad Beat",
    "challenge",
    "Tell the table your worst luck story. Everyone drinks 1 in sympathy.",
  ),
  card(
    "counting-cards",
    "Counting Cards",
    "group",
    "The table counts to 20, one number each, no order. Two say a number at once: both drink 2.",
  ),
  card(
    "ace-up-the-sleeve",
    "Ace Up the Sleeve",
    "rule",
    "Until your next turn, you may pass one drink you're given to someone else.",
  ),
  card(
    "dealers-choice",
    "Dealer's Choice",
    "challenge",
    "You deal: everyone drinks 2, or one person of your choice drinks 5.",
  ),
  // 2026-12-05: more table cards.
  card(
    "check-raise",
    "Check Raise",
    "challenge",
    "Give someone 2. They may raise instead: then you both drink 4.",
  ),
  card(
    "the-bluff",
    "The Bluff",
    "challenge",
    "Brag about yourself, true or not. Anyone may call bluff: wrong, they drink 3; right, you drink 4.",
  ),
  card(
    "cheap-seats",
    "Cheap Seats",
    "group",
    "Whoever paid least for their drink tonight gives 3.",
  ),
  card(
    "marker",
    "Marker",
    "rule",
    "Until your next turn you play on credit: drinks you're given wait, and you drink them all then.",
  ),
  card(
    "the-rake",
    "The Rake",
    "rule",
    "Until your next turn you're the rake: anyone who gives drinks also drinks 1.",
  ),
  card("cold-deck", "Cold Deck", "sip", "Your luck has gone cold. Drink 3."),
  card(
    "split-pot",
    "Split Pot",
    "group",
    "You and your right neighbor split 6 drinks between you however you agree.",
  ),
  card(
    "poker-tell",
    "Poker Tell",
    "challenge",
    "Tell your right neighbor two facts, one a lie. They spot it: you drink 3. They miss: they drink 3.",
  ),
  card(
    "buy-in",
    "Buy-In",
    "group",
    "Everyone drinks 1 to buy in. You give out 4.",
  ),
  card(
    "casino-run",
    "Casino Run",
    "category",
    "Name a casino game, then go left. No repeats; the first one stuck drinks 3.",
  ),
  card(
    "on-tilt",
    "On Tilt",
    "rule",
    "Until your next turn, moan about your luck before every drink. Forget: drink 2.",
  ),
  card(
    "house-money",
    "House Money",
    "sip",
    "You're playing with house money. Give 3, then drink 1.",
  ),
];

const dealerDeck = [...pots, ...calls, ...table];

export const dealerCards: CardDefinition[] = [...dealerDeck, ...dealerLastCall];

export const dealerPack: PackDefinition = {
  version: 1,
  id: "dealer",
  logo: "art/packs/dealer.svg",
  title: "Dealer's Choice",
  description:
    "Bar card games with dice. Push your luck: cash out and give the pot, or ride on and risk drinking it.",
  cardIds: dealerDeck.map((c) => c.id),
  lastCall: dealerLastCall.map((c) => c.id),
};
