import { describe, expect, it } from "vitest";
import { dungeonCards, dungeonPack } from "../src/content/dungeon";
import { pokemonCards, pokemonPack } from "../src/content/pokemon";
import type { CardDefinition, QuestSlot } from "../src/game/types";

// The variety pass (2026-10-31, owner: "double down on ... variety and
// interesting fun cards ... especially variety within cards"). A crawl's
// floor or route should not deal the same kind of card over and over: this
// measures each pool and holds it. The measures are rough on purpose (they
// read the card's fields and a few words of its text), so they guide; a
// human still reads the cards. Every pool must hold the floor below; a pool
// listed in REWORKED has had its variety pass and holds the higher bar.
// Add a pool to REWORKED when its pass is done.
// A Pub Crawl floor's higher bar is ten kinds of card; a League route's
// eight (its strikes already read three ways, and it deals four cards, not
// eight).
const REWORKED: Readonly<Record<string, number>> = {
  "The King's Road": 10,
  "The Old Forest": 10,
  "The Marsh": 10,
  "The Haunted Crypt": 10,
  "The Goblin Mines": 10,
  "The Wizard's Tower": 10,
  "The Sunken Coast": 10,
  "The Fire Caverns": 10,
  "The Frozen Pass": 10,
  "Route 1": 8,
  "Route 2": 8,
  "Route 3": 8,
  "Route 4": 8,
  "Route 5": 8,
  "Route 6": 8,
  "Route 7": 8,
  "Route 8": 8,
};

/** What the table does with a card, by its fields. */
export function kind(c: CardDefinition): string {
  if (c.press) return "push your luck";
  if (c.offers) return "choice";
  if (c.secret) return "secret";
  if (c.battle && !c.dice) return "table fight";
  if (c.timer) return "timer";
  if (c.strike) return "strike";
  if (c.dice)
    return c.dice.count === 1 && c.dice.sides === 20
      ? "d20"
      : `${c.dice.count}d${c.dice.sides}`;
  if (c.battle) return "table fight";
  if (c.reward?.loot) return "item";
  if (c.encounter === "shrine") return "moment";
  return "line";
}

const others =
  /neighbor|everyone|the table|someone|anyone|pick |vote|point|whoever|player/i;
/** Only the drawer acts, and every way it can go is a bare drink or give:
 * a one-sentence setup and "Roll d20", or a line that only pours. */
function flat(c: CardDefinition): boolean {
  const said = (s: string) =>
    s
      .split(/(?<=[.!?])\s+/)
      .every(
        (x) =>
          /^(Natural (1|20)! )?([A-Z][^.]*?\. )?(Drink|Give) \d+\.?$/.test(
            x.trim(),
          ) || !/\b(drink|give|finish)/i.test(x),
      );
  if (c.dice) {
    const setup = /^[^.?!]*[.?!]\s*(Roll [^.]*\.)?$/.test(c.rules);
    return (
      setup &&
      !others.test(c.rules) &&
      !others.test(c.dice.instruction ?? "") &&
      (c.dice.outcomes ?? []).every((o) => said(o.instruction))
    );
  }
  if (c.battle || c.offers || c.secret || c.timer || c.strike || c.reward)
    return false;
  return !others.test(c.rules) && said(c.rules.replace(/^[^.]*\.\s*/, ""));
}
const involves = (c: CardDefinition) =>
  others.test(
    [
      c.rules,
      c.secret ?? "",
      c.timer?.end ?? "",
      ...(c.dice?.outcomes ?? []).map((o) => o.instruction),
      ...(c.strike ? Object.values(c.strike) : []),
    ].join(" "),
  );

const stages = (finale: QuestSlot[]) =>
  finale.flatMap((s) =>
    "oneOf" in s
      ? s.oneOf.flat()
      : "choose" in s
        ? s.choose.routes.flat()
        : [s],
  );
const pools = [
  ...stages(dungeonPack.quest!.finale)
    .filter((s) => s.pick === 8)
    .map((s) => ({ label: s.label, ids: s.cardIds, cards: dungeonCards })),
  ...stages(pokemonPack.quest!.finale)
    .filter((s) => /^(Route \d|Victory Road)$/.test(s.label))
    .map((s) => ({ label: s.label, ids: s.cardIds, cards: pokemonCards })),
].map(({ label, ids, cards }) => {
  const pool = ids.map((id) => cards.find((c) => c.id === id)!);
  const share = (f: (c: CardDefinition) => boolean) =>
    pool.filter(f).length / pool.length;
  return {
    label,
    kinds: new Set(pool.map(kind)).size,
    d20: share((c) => kind(c) === "d20"),
    flat: share(flat),
    involves: share(involves),
  };
});

describe("variety in each floor and route", () => {
  it("finds every crawl pool, and every reworked one", () => {
    expect(pools.length).toBeGreaterThanOrEqual(17);
    for (const label of Object.keys(REWORKED))
      expect(pools.map((p) => p.label)).toContain(label);
  });
  it.each(pools)("$label mixes its cards", (p) => {
    expect(p.d20, "single-d20 share").toBeLessThanOrEqual(0.4);
    // Today's worst, so no pool slides back: the Walk-in Freezer's flat
    // rooms (32%) and Victory Road's five kinds.
    expect(p.kinds, "kinds of card").toBeGreaterThanOrEqual(5);
    expect(p.flat, "drawer-only bare pours").toBeLessThanOrEqual(0.35);
    const kinds = REWORKED[p.label];
    if (!kinds) return;
    expect(p.d20, "single-d20 share").toBeLessThanOrEqual(0.35);
    expect(p.kinds, "kinds of card").toBeGreaterThanOrEqual(kinds);
    expect(p.flat, "drawer-only bare pours").toBeLessThanOrEqual(0.05);
    expect(p.involves, "cards where someone else acts").toBeGreaterThanOrEqual(
      0.4,
    );
  });
});
