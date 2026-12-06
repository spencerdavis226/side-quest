import { describe, it, expect } from "vitest";
import { cards, packs } from "../src/content/catalog";
import {
  createSession,
  deckOf,
  evenShuffle,
  shuffle,
  type Random,
} from "../src/game/engine";

const seeded = (seed: number): Random => {
  seed = (Math.imul(seed, 2654435761) >>> 0) % 2147483646 || 1;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};
const count = (ids: string[]) => {
  const out: Record<string, number> = {};
  for (const id of ids) out[deckOf(id)] = (out[deckOf(id)] ?? 0) + 1;
  return out;
};

describe("the even deal (2026-12-05)", () => {
  it("names every card's pack from its ID", () => {
    for (const p of packs)
      for (const id of [...p.cardIds, ...(p.planted ?? [])])
        expect(deckOf(id), id).toBe(p.id);
  });

  it("deals one pack with no sub-decks exactly as a plain shuffle", () => {
    const ids = packs.find((p) => p.id === "likely")!.cardIds;
    for (const seed of [1, 2, 3])
      expect(evenShuffle(ids, seeded(seed), ids[0])).toEqual(
        shuffle(ids, seeded(seed), ids[0]),
      );
  });

  it("deals every pack evenly until one runs out", () => {
    const ids = ["core", "dealer", "vip"].flatMap(
      (id) => packs.find((p) => p.id === id)!.cardIds,
    );
    const order = evenShuffle(ids, seeded(7));
    expect([...order].sort()).toEqual([...ids].sort());
    // Each round of three holds one card from each pack.
    for (let i = 0; i < 30 * 3; i += 3)
      expect(Object.keys(count(order.slice(i, i + 3)))).toHaveLength(3);
  });

  it("gives a small pack its share of a 50-card game", () => {
    const session = createSession(
      { version: 1, packIds: ["core", "dealer", "secrets"], limit: 50 },
      cards,
      packs,
      seeded(11),
    );
    const dealt = count(session.order.slice(0, 49));
    for (const pack of ["core", "dealer", "secrets"])
      expect(dealt[pack], pack).toBeGreaterThanOrEqual(14);
  });

  it("gives each sub-deck of a pack the same share", () => {
    const deckOfCard = new Map(cards.map((c) => [c.id, c.deck]));
    for (let seed = 1; seed <= 20; seed++) {
      const session = createSession(
        { version: 1, packIds: ["core", "secrets"], limit: 50 },
        cards,
        packs,
        seeded(seed),
      );
      const subs: Record<string, number> = {};
      for (const id of session.order.slice(0, 40)) {
        const deck = deckOfCard.get(id);
        if (deck) subs[deck] = (subs[deck] ?? 0) + 1;
      }
      // 20 draws a pack in 40: Core's three sub-decks 6 or 7 each,
      // Secrets' five 4 each (a sequel may push one card out).
      for (const deck of ["main", "house", "cabin"])
        expect(subs[deck], `${seed} ${deck}`).toBeGreaterThanOrEqual(6);
      for (const deck of ["paranoia", "missions", "guessing", "clock"])
        expect(subs[deck], `${seed} ${deck}`).toBeGreaterThanOrEqual(3);
      expect(subs.paranoia, `${seed}`).toBeLessThanOrEqual(5);
    }
  });

  it("tags every Core, Secrets and Great Minds deck card, and no other pack", () => {
    const byId = new Map(cards.map((c) => [c.id, c]));
    for (const p of packs)
      for (const id of p.cardIds)
        expect(!!byId.get(id)!.deck, id).toBe(
          ["core", "secrets", "minds"].includes(p.id),
        );
  });

  it("lets every pack fill a Standard game on its own", () => {
    // 49 deck cards and the Last Call (2026-12-05: Dealer's Choice had 30
    // and dealt 20 again to reach 50).
    for (const p of packs)
      expect(p.cardIds.length, p.id).toBeGreaterThanOrEqual(49);
  });

  it("never opens on the card just seen", () => {
    const ids = ["core.bar-tab", "vip.one", "core.u-up", "vip.two"];
    for (let seed = 1; seed < 50; seed++) {
      const first = evenShuffle(ids, seeded(seed))[0];
      expect(evenShuffle(ids, seeded(seed), first)[0]).not.toBe(first);
    }
  });
});
