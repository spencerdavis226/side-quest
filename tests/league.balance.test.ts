import { expect, it } from "vitest";
import { appendFileSync } from "node:fs";
import {
  advance,
  awaitingChoice,
  awaitingOffer,
  awaitingPress,
  cashOut,
  awaitingVerdict,
  canTakeOffer,
  canUseLoot,
  createSession,
  currentCard,
  finaleStage,
  omenForm,
  pressOn,
  questRecord,
  satchelSize,
  settleBattle,
  replaces,
  spoilsOnWin,
  skipRoll,
  spendLoot,
  takeOffer,
  type Random,
} from "../src/game/engine";
import { returnToCard, rollDice, rollWins } from "../src/game/dice";
import { botTeam } from "./bot";
import { parseSession } from "../src/app/persistence";
import { cards, packs } from "../src/content/catalog";
import type { GameConfig, Loot, SessionState } from "../src/game/types";

// The League's balance (`npm run test:balance`, run by CI beside `npm test`):
// 4,200 seeded runs (120 per starter, and 180 more counted per starter for
// the per-starter check) played by a sensible table. Kept out of `npm test` so
// the everyday check stays quick; run it after changing League cards or rules.
// Pokémon League as a crawl (owner, 2026-10-16): a starter, eight routes
// each closed by a gym, a villain hideout after the fourth badge, Victory
// Road, the rival, a Legendary, four of the Elite Four and a Champion.
const league: GameConfig = {
  version: 1,
  packIds: ["pokemon"],
  limit: null,
  quest: "pokemon",
};
// Park-Miller, with the seed scrambled first (see tests/dungeon.test.ts).
const seeded = (seed: number): Random => {
  seed = (Math.imul(seed, 2654435761) >>> 0) % 2147483646 || 1;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};
// For tuning: LEAGUE_RUNS=400 plays more runs per starter (each 120-run
// sample carries about ±3 points of noise per starter), and LEAGUE_LOG=<file>
// keeps the measurements, which Vitest hides for passing tests.
const log = (...a: unknown[]) => {
  console.log(...a);
  if (process.env.LEAGUE_LOG)
    appendFileSync(process.env.LEAGUE_LOG, a.join(" ") + "\n");
};
const party = (s: SessionState) => s.quest!.party!;
const roundTrip = (s: SessionState) =>
  expect(parseSession(JSON.stringify(s))).toEqual(s);

// A sensible table: an X Attack on any lost roll, an Escape Rope on any
// route fight it can, finds opened above 5 HP, trainers' challenges won a
// little over half the time, a Mart's drink-priced item whenever the bag has
// room (an HP price only above 10), the loud path above 9 HP, always
// evolving (a Rare Candy at once), and catching whenever the team is hurt.
// Real cards, real engine.
function playRun(seed: number, starter?: string) {
  const random = seeded(seed);
  let s = createSession(league, cards, packs, random);
  if (starter) s.quest!.finale[0] = `pokemon.starter-${starter}`;
  const use = (item: Loot) => {
    if (canUseLoot(s, item)) s = spendLoot(s, item, random);
  };
  for (let guard = 0; guard < 600 && s.phase !== "complete"; guard++) {
    s = advance(s, random);
    const card = currentCard(s);
    if (party(s).hearts <= 4) use("draught");
    use("candy"); // A Rare Candy is eaten the moment it can be.
    if (awaitingOffer(s)) {
      const offers = card.offers!;
      const p = party(s);
      const evolve = offers.findIndex((o) => o.evolve);
      let pick: number;
      if (card.encounter === "fork") pick = p.hearts > 9 ? 1 : 0;
      else if (evolve >= 0) {
        // Eevee: the table picks a form at random.
        const forms = omenForm(s.quest)?.branches?.length ?? 1;
        if (canTakeOffer(s, evolve)) {
          s = takeOffer(s, evolve, random, Math.floor(random() * forms));
          continue;
        }
        pick = 1;
      } else if (offers.some((o) => o.heal))
        pick = p.hearts < p.max ? 0 : offers.length - 1;
      else
        pick = Math.max(
          0,
          offers.findIndex(
            (o, i) =>
              !!o.loot &&
              p.loot.length < satchelSize(s.quest) &&
              (!o.cost || p.hearts > 10) &&
              canTakeOffer(s, i),
          ),
        );
      s = takeOffer(
        s,
        canTakeOffer(s, pick) ? pick : offers.length - 1,
        random,
      );
      // A catch card's ball is thrown and read; the next tap puts it aside.
      if (party(s).throw) s = advance(s, random);
      continue;
    }
    if (card.battle && !card.hits && !card.dice?.choice) {
      use("smoke");
      if (s.phase !== "revealed" || currentCard(s) !== card) continue;
    }
    // The team (2026-10-25).
    if (s.phase === "revealed") {
      s = botTeam(s, random);
      if (s.phase !== "revealed" || currentCard(s).id !== card.id) continue;
    }
    if (awaitingChoice(s)) {
      if (party(s).hearts > 5) s = rollDice(s, random);
      else {
        s = skipRoll(s, random);
        continue;
      }
    }
    if (awaitingVerdict(s)) {
      // A felling win on a boss with spoils fills a free slot first.
      const free = spoilsOnWin(s)
        ? currentCard(s).spoils!.findIndex((b) => !replaces(s.quest, b).length)
        : -1;
      // A real table wins roughly 3 in 4 social/trivia/physical challenges
      // (calibrated 2027-01-01; the old 0.55 rate masked a 52%+ real win rate).
      s = settleBattle(
        s,
        random() < 0.75,
        random,
        spoilsOnWin(s) ? (free >= 0 ? free : 0) : undefined,
      );
      continue;
    }
    if (card.dice) {
      if (!s.roll) s = rollDice(s, random);
      s = returnToCard(s);
      if (card.battle && !rollWins(card.dice, s.roll!.values, s.roll!)) {
        use("die");
        if (!s.roll) s = returnToCard(rollDice(s, random));
      }
    }
    // Push your luck (2026-10-31, the Old Rod): one more cast when
    // healthy, then cash out, as the Pub Crawl table plays its gambles.
    if (awaitingPress(s)) {
      s =
        party(s).hearts > 6 && !party(s).press
          ? pressOn(s)
          : cashOut(s, random);
      continue;
    }
    // A beaten wild Pokémon: catch it or let it go, which puts it aside.
    const before = s;
    s = botTeam(s, random);
    // A thrown ball is read on the card, and the next tap puts it aside.
    if (s === before || party(s).throw) s = advance(s, random);
    if (party(s).hearts <= 4) use("draught");
  }
  return s;
}

// 35 starters since 2026-10-25: each plays its own seeded runs (a 35th of
// 4,000 random ones was too few to read one), and every test below reads
// all of them together, as a table picking its starter at random would.
const PER_STARTER = Number(process.env.LEAGUE_RUNS ?? 120);
const starterIds = (
  packs.find((p) => p.id === "pokemon")!.quest!.finale[0] as {
    cardIds: string[];
  }
).cardIds.map((id) => id.replace("pokemon.starter-", ""));
// A finished run is kept without its deck snapshot (`cards`, a clone of the
// 120 Pokémon deck cards, which a League run never deals): since the boss
// phases and moves (2026-10-25), 4,200 whole runs passed the default heap.
// The first 50 are kept whole, for the save round trip below.
let kept = 0;
const slim = (s: SessionState): SessionState =>
  kept++ < 50 ? s : { ...s, cards: [] };
// Each starter its own seeds (2026-10-31): with seeds 1 to 120 shared,
// every starter met the same 120 shuffles, so the whole sample read like 120
// runs, and adding one route card swung evolution by 15 points.
const byStarter = starterIds.map(
  (id, k) =>
    [
      id,
      Array.from({ length: PER_STARTER }, (_, i) =>
        slim(playRun(k * PER_STARTER + i + 1, id)),
      ),
    ] as const,
);
const runs = byStarter.flatMap(([, group]) => group);
const rate = (group: SessionState[]) =>
  group.filter((s) => questRecord(s)!.won).length / group.length;
const pct = (n: number) => (n * 100).toFixed(0) + "%";
// A starter's win rate is read over 300 runs (2026-11-01): the 120 kept above
// plus EXTRA more that are only counted and dropped, so memory stays where it
// was. 120 alone carries about +-3.4 points of noise, and a starter really at
// 17% landed at exactly the 10% floor (Charmander, 12 of 120) and failed CI.
const EXTRA = Number(process.env.LEAGUE_EXTRA ?? 180);
const extraWins = starterIds.map((id, k) => {
  let won = 0;
  for (let i = 0; i < EXTRA; i++)
    if (questRecord(playRun(100_000 + k * EXTRA + i + 1, id))!.won) won++;
  return won;
});
const starterRates = byStarter.map(
  ([id, group], k) =>
    [
      id,
      (group.filter((s) => questRecord(s)!.won).length + extraWins[k]) /
        (group.length + EXTRA),
    ] as const,
);
const by = (key: (s: SessionState) => string) => {
  const groups = new Map<string, SessionState[]>();
  for (const s of runs) groups.set(key(s), [...(groups.get(key(s)) ?? []), s]);
  return [...groups].map(([name, group]) => [name, rate(group)] as const);
};

it("the League is hard: the team wins between 18% and 40% of its runs", () => {
  expect(runs.every((s) => s.phase === "complete")).toBe(true);
  const won = rate(runs);
  const winners = runs.filter((s) => questRecord(s)!.won);
  const draws = winners.map((s) => s.discarded);
  const mean = draws.reduce((a, b) => a + b, 0) / draws.length;
  const sorted = [...draws].sort((a, b) => a - b);
  const at = (q: number) => sorted[Math.floor(q * (sorted.length - 1))];
  // Where runs whiteout, by stage label.
  const wipes = new Map<string, number>();
  for (const s of runs.filter((s) => party(s).wiped)) {
    const label = finaleStage(s.quest!).label.replace(
      / .*(Hideout|HQ|Castle|Lab|House|Tower|Base).*/,
      " hideout",
    );
    wipes.set(label, (wipes.get(label) ?? 0) + 1);
  }
  const avg = (f: (s: SessionState) => number, of = winners) =>
    (of.map(f).reduce((a, b) => a + b, 0) / of.length).toFixed(1);
  log(
    `extra draws on won runs: ${avg((s) => s.quest!.lost ?? 0)} lost to bosses, ${avg((s) => party(s).rounds)} boss swings landed, ${avg((s) => s.quest!.finale.length)} dealt\n` +
      `league: won ${(won * 100).toFixed(1)}%; a won run takes ${mean.toFixed(1)} draws (10th ${at(0.1)}, 90th ${at(0.9)})\n` +
      `whited out at: ${[...wipes].map(([l, n]) => `${l} ${pct(n / runs.length)}`).join(", ")}\n` +
      // The team (2026-10-25): how big it ends, on every run.
      `team at the end: ${avg((s) => party(s).team?.length ?? 0, runs)} of 2`,
  );
  expect(won).toBeGreaterThan(0.18);
  expect(won).toBeLessThan(0.4);
  expect(mean).toBeGreaterThan(60);
  expect(mean).toBeLessThan(70);
  for (const s of runs.slice(0, 50)) roundTrip(s);
}, 30_000);

it("starters evolve about half the time, and reach final form rarely", () => {
  const evolving = runs.filter((s) => (omenForm(s.quest)?.forms ?? 0) > 0);
  const once = evolving.filter((s) => (party(s).form ?? 0) >= 1).length;
  const full = evolving.filter((s) => !omenForm(s.quest)!.canEvolve).length;
  log(
    `evolution: ${pct(once / evolving.length)} evolve at least once, ${pct(full / evolving.length)} reach the final form`,
  );
  expect(once / evolving.length).toBeGreaterThan(0.4);
  expect(once / evolving.length).toBeLessThan(0.6);
  expect(full / evolving.length).toBeGreaterThan(0.15);
  expect(full / evolving.length).toBeLessThan(0.32);
}, 30_000);

it("no starter and no hideout makes the League a walkover or hopeless", () => {
  const starters = starterRates;
  const hideouts = by((s) => {
    const at = s.quest!.stages.findIndex((st) => st.label === "Gym 4");
    return s.quest!.stages[at + 1].label;
  });
  log(
    `starters: ${starters.map(([n, r]) => `${n} ${pct(r)}`).join(", ")}\n` +
      `hideouts: ${hideouts.map(([n, r]) => `${n} ${pct(r)}`).join(", ")}`,
  );
  expect(starters).toHaveLength(35);
  expect(hideouts).toHaveLength(9);
  // Bidoof is the worst starter by design (owner, 2026-10-17), measured on
  // its own below.
  for (const [name, r] of [...starters, ...hideouts]) {
    if (name === "bidoof") continue;
    expect(r, name).toBeGreaterThan(0.1);
    expect(r, name).toBeLessThan(0.5);
  }
}, 120_000);

it("Bidoof is the worst starter, and still wins now and then", () => {
  const bidoof = rate(
    Array.from({ length: 600 }, (_, i) => ({
      ...playRun(i + 1, "bidoof"),
      cards: [],
    })),
  );
  const worst = Math.min(
    ...starterRates.filter(([n]) => n !== "bidoof").map(([, r]) => r),
  );
  log(`bidoof (600 runs) ${pct(bidoof)}; next worst ${pct(worst)}`);
  expect(bidoof).toBeGreaterThan(0.01);
  expect(bidoof).toBeLessThan(Math.min(0.08, worst));
  // 600 more runs: about 7 s on CI, past the 5 s default, and longer since
  // the team and the gym aces (2026-10-25).
}, 120_000);
