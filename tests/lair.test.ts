import { describe, expect, it } from "vitest";
import {
  advance,
  cardEdge,
  createSession,
  currentCard,
  finaleCard,
  previousCard,
  questRecord,
  settleBattle,
  type Random,
  takeOffer,
} from "../src/game/engine";
import { returnToCard, rollDice, rollTarget } from "../src/game/dice";
import { parseSession } from "../src/app/persistence";
import { cards, packs, validateCatalog } from "../src/content/catalog";
import { DRAGON_HEALTH, ENRAGE_HURT } from "../src/content/dungeon/shared";
import type { GameConfig, SessionState } from "../src/game/types";
import { takeRoads } from "./roads";

// The dragon battle (The Quest 2.0 Phase 2, 2026-11-13): a lair fight is a
// boss whose re-deals are rounds, each with a move sampled when it is
// dealt (`party.duel`).
const crawl: GameConfig = {
  version: 1,
  packIds: ["dungeon"],
  limit: null,
  quest: "dungeon",
};
const seeded = (seed: number): Random => {
  seed = (Math.imul(seed, 2654435761) >>> 0) % 2147483646 || 1;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};
// With both roads taken (The Quest 2.0 Phase 5).
const CLOSING = 41;
const LAIR = 42;
const party = (s: SessionState) => s.quest!.party!;
const roundTrip = (s: SessionState) =>
  expect(parseSession(JSON.stringify(s))).toEqual(s);
const rollTo = (s: SessionState, face: number) => {
  const sides = currentCard(s).dice!.sides;
  // A coin (the enrage contest, The Quest 2.1): a high face is heads.
  const show = sides === 2 ? (face > 10 ? 2 : 1) : face;
  return returnToCard(rollDice(s, () => (show - 0.5) / sides));
};
const fight = (s: SessionState, face: number, random = seeded(7)) =>
  advance(rollTo(advance(s), face), random);
const dragonOf = (s: SessionState) =>
  finaleCard(s.quest!, s.quest!.finale[LAIR])!;

/** A run at the Lair's Door, passed by its second plaque (no rival was
 * met, so no duel follows), so the dragon's first round is dealt the way a
 * game deals it. */
function atDragon(seed = 1, hearts = 30): SessionState {
  let s = takeRoads(createSession(crawl, cards, packs, seeded(seed)));
  const q = s.quest!;
  s = {
    ...s,
    discarded: CLOSING,
    previousId: q.finale[CLOSING - 1],
    quest: {
      ...q,
      step: CLOSING,
      party: { ...q.party!, max: hearts, hearts },
    },
  };
  s = takeOffer(advance(s), 1, seeded(seed));
  expect(s.quest!.step).toBe(LAIR);
  return s;
}

describe("the dragon battle", () => {
  it("opens on a move, sampled when the dragon is dealt, and reads it on the card", () => {
    const s = atDragon();
    const dragon = dragonOf(s);
    expect(dragon.lairFight).toBeDefined();
    const duel = party(s).duel!;
    expect(duel).toMatchObject({ swings: 0 });
    expect(duel.contest).toBeUndefined();
    const move = dragon.lairFight!.calm[duel.move];
    const card = currentCard(advance(s));
    expect(card.title).toBe(dragon.title);
    expect(card.ribbon).toBe(move.name);
    expect(card.rules).toBe(move.rules);
    expect(card.dice?.sides).toBe(20);
    roundTrip(s);
  });

  it("deals a new move every round, never the same one twice running", () => {
    for (let seed = 1; seed <= 12; seed++) {
      let s = atDragon(seed);
      let last = party(s).duel!.move;
      for (let round = 0; round < 6; round++) {
        s = fight(s, 2, seeded(seed * 31 + round));
        const duel = party(s).duel!;
        expect(duel.move).not.toBe(last);
        expect(duel.prev).toEqual({ move: last });
        expect(duel.swings).toBe(round + 1);
        last = duel.move;
      }
      roundTrip(s);
    }
  });

  it("a move costs its hearts after the swing, and a Tower Shield takes the first", () => {
    const s = atDragon();
    const calm = dragonOf(s).lairFight!.calm;
    const hurts = calm.findIndex((m) => m.damage === 1);
    s.quest!.party!.duel!.move = hurts;
    const hearts = party(s).hearts;
    // A miss (1) and the move (1).
    expect(party(fight(s, 2)).hearts).toBe(hearts - 2);
    // The shield takes the miss; the move still lands.
    s.quest!.party!.loot = ["shield"];
    const shielded = fight(s, 2);
    expect(party(shielded).hearts).toBe(hearts - 1);
    expect(party(shielded).loot).toEqual([]);
    // A won swing still takes the move's heart.
    expect(
      party(
        fight(
          { ...s, quest: { ...s.quest!, party: { ...party(s), loot: [] } } },
          19,
        ),
      ).hearts,
    ).toBe(hearts - 1);
  });

  it("a harder move raises this swing's target; an easier one lowers it", () => {
    const s = atDragon();
    const calm = dragonOf(s).lairFight!.calm;
    const neutral = rollTarget(
      { ...s, quest: { ...s.quest!, party: { ...party(s), duel: undefined } } },
      currentCard(s),
    )!;
    s.quest!.party!.duel!.move = calm.findIndex((m) => m.harder === 2);
    const harder = rollTarget(s, currentCard(s))!;
    expect(harder.target).toBe(neutral.target + 2);
    expect(harder.base).toBe(neutral.base);
    expect(harder.bonus).toBe(neutral.bonus - 2);
    const enraged = dragonOf(s).lairFight!.enraged;
    s.quest!.party!.duel = {
      move: enraged.findIndex((m) => m.harder === -2),
      swings: 3,
      enraged: true,
    };
    const easier = rollTarget(s, currentCard(s))!;
    expect(easier.target).toBe(neutral.target - 2);
    expect(easier.base).toBe(neutral.base);
    expect(easier.bonus).toBe(neutral.bonus + 2);
  });

  it("at half health the table plays the enrage contest once, then the enraged moves", () => {
    let s = atDragon();
    const fightOf = dragonOf(s).lairFight!;
    // 19: a hit against any move's target (15, or 17 for a harder one).
    for (let i = 1; i < Math.ceil(DRAGON_HEALTH / 2); i++) {
      s = fight(s, 19);
      expect(party(s).duel!.contest).toBeUndefined();
    }
    s = fight(s, 19);
    expect(party(s)).toMatchObject({
      hits: Math.ceil(DRAGON_HEALTH / 2),
      duel: { contest: true },
    });
    const contest = currentCard(advance(s));
    // The Quest 2.1: the contest ends on a coin, never on Won and Lost.
    expect(contest.dice).toMatchObject({ count: 1, sides: 2 });
    expect(contest.rules).toBe(fightOf.enrage.rules);
    expect(contest.ribbon).toBe("Enraged");
    roundTrip(advance(s));
    // A lost contest costs its own hearts and lands no hit.
    const hearts = party(s).hearts;
    const lost = fight(s, 1, seeded(3));
    expect(party(lost).hearts).toBe(hearts - ENRAGE_HURT);
    expect(party(lost).hits).toBe(Math.ceil(DRAGON_HEALTH / 2));
    expect(party(lost).duel).toMatchObject({ enraged: true, prev: "contest" });
    expect(previousCard(lost)!.rules).toBe(fightOf.enrage.rules);
    // A won one breaks a scale, and the contest never comes back.
    s = fight(s, 20, seeded(3));
    expect(party(s).hits).toBe(Math.ceil(DRAGON_HEALTH / 2) + 1);
    const duel = party(s).duel!;
    expect(duel.enraged).toBe(true);
    expect(currentCard(advance(s)).rules).toBe(
      fightOf.enraged[duel.move].rules,
    );
    roundTrip(s);
  });

  it("each lore is an edge on one of the first swings, never on the contest (Phase 4)", () => {
    const s = atDragon();
    s.quest!.party!.lore = 2;
    expect(cardEdge(s.quest, currentCard(s))).toBe("advantage");
    const rolled = rollDice(advance(s), seeded(4));
    expect(rolled.roll).toMatchObject({ edge: "advantage" });
    expect(rolled.roll!.dropped).toHaveLength(1);
    roundTrip(rolled);
    // Two swings in, the lore is spent.
    s.quest!.party!.duel = { ...party(s).duel!, swings: 2 };
    expect(cardEdge(s.quest, currentCard(s))).toBeNull();
    // The contest has no die to roll twice.
    s.quest!.party!.duel = { move: 0, swings: 1, contest: true };
    expect(cardEdge(s.quest, currentCard(s))).toBeNull();
    // Lore is one to three.
    const bad = structuredClone(atDragon());
    bad.quest!.party!.lore = 4;
    expect(() => parseSession(JSON.stringify(bad))).toThrow();
  });

  it("a natural 20 breaks two scales", () => {
    const s = fight(atDragon(), 20);
    expect(party(s).hits).toBe(2);
  });

  it("the swing that breaks the last scale wins, even on the last heart", () => {
    let s = atDragon(1, 12);
    s.quest!.party!.hearts = 1;
    s.quest!.party!.hits = DRAGON_HEALTH - 1;
    const enraged = dragonOf(s).lairFight!.enraged;
    s.quest!.party!.duel = {
      move: enraged.findIndex((m) => m.damage === 2),
      swings: 4,
      enraged: true,
    };
    s = fight(s, 19);
    expect(s.phase).toBe("complete");
    expect(party(s)).toMatchObject({ hearts: 1, wiped: false });
    // The last round stays for Previous Card.
    expect(party(s).duel!.prev).toEqual({
      move: party(s).duel!.move,
      enraged: true,
    });
    expect(questRecord(s)!.won).toBe(true);
    roundTrip(s);
  });

  it("a wipe at the dragon ends the battle", () => {
    let s = atDragon(1, 12);
    s.quest!.party!.hearts = 1;
    s = fight(s, 2);
    expect(s.phase).toBe("complete");
    expect(party(s)).toMatchObject({ hearts: 0, wiped: true });
    expect(previousCard(s)!.rules).toBe(
      currentCard(advance(atDragon(1, 12))).rules,
    );
    roundTrip(s);
  });

  it("a wipe on a lost enrage contest saves and loads", () => {
    let s = atDragon(1, 12);
    s.quest!.party!.hits = 2;
    s.quest!.party!.duel = { move: 0, swings: 2, contest: true };
    s.quest!.party!.hearts = 2;
    s = fight(s, 1);
    expect(party(s).wiped).toBe(true);
    expect(previousCard(s)!.dice?.sides).toBe(2);
    roundTrip(s);
  });

  it("an old save's dragon (phases, no lair fight) still plays to its end", () => {
    let s = atDragon();
    const q = s.quest!;
    const stages = structuredClone(q.stages);
    for (const st of stages)
      for (const c of st.cards)
        if (c.lairFight) {
          delete c.lairFight;
          c.hits = 3;
          c.phases = [
            { rules: "It roars. Out-roar your left neighbor. Lose: drink 4." },
          ];
        }
    const p = { ...q.party! };
    delete p.duel;
    s = { ...s, quest: { ...q, stages, party: p } };
    roundTrip(s);
    // Its own d20 twice, then its last beat, the duel, fells it.
    s = fight(s, 19);
    expect(party(s).duel).toBeUndefined();
    s = fight(s, 19);
    expect(currentCard(advance(s)).rules).toMatch(/Out-roar/);
    s = settleBattle(advance(s), true);
    expect(questRecord(s)!.won).toBe(true);
  });

  it("the plain modes read a dragon as written", () => {
    const s = createSession(
      { version: 1, packIds: ["dungeon"], limit: 400 },
      cards,
      packs,
      seeded(2),
    );
    const dragon = s.cards.find((c) => c.id === "dungeon.dragon-emberfang")!;
    expect(dragon.rules).toMatch(/Roll d20\.$/);
    let p = s;
    while (currentCard(p).id !== dragon.id)
      p = { ...p, position: p.position + 1 };
    expect(currentCard(p).rules).toBe(dragon.rules);
  });

  it("a saved duel out of place or out of range is rejected", () => {
    const s = atDragon();
    const bad = (change: (t: SessionState) => void) => {
      const t = structuredClone(s);
      change(t);
      return () => parseSession(JSON.stringify(t));
    };
    expect(bad(() => {})).not.toThrow();
    expect(bad((t) => (t.quest!.party!.duel!.move = 6))).toThrow();
    expect(bad((t) => (t.quest!.party!.duel!.swings = -1))).toThrow();
    expect(
      bad((t) => {
        t.quest!.step = CLOSING;
        t.discarded = CLOSING;
      }),
    ).toThrow();
  });

  it("the validator holds a lair fight to its shape", () => {
    const dragon = cards.find((c) => c.id === "dungeon.dragon-emberfang")!;
    const check = (change: (c: typeof dragon) => void) => () => {
      const c = structuredClone(dragon);
      change(c);
      validateCatalog([c], []);
    };
    expect(check(() => {})).not.toThrow();
    for (const change of [
      (c: typeof dragon) => c.lairFight!.calm.pop(),
      (c: typeof dragon) => (c.lairFight!.enraged[0].name = "x".repeat(19)),
      (c: typeof dragon) => (c.lairFight!.calm[0].rules = "x".repeat(111)),
      (c: typeof dragon) => (c.lairFight!.lore = ["a", "b", " "]),
      (c: typeof dragon) => (c.phases = [{ rules: "A beat." }]),
      (c: typeof dragon) => delete c.dice,
    ])
      expect(check(change)).toThrow("Invalid lair fight");
  });
});
