import { describe, expect, it } from "vitest";
import {
  createSession,
  currentCard,
  previousCard,
  replaySession,
  type Random,
} from "../src/game/engine";
import { cards, packs } from "../src/content/catalog";
import { quizAnswers, quizPools } from "../src/content/league/whosthat";
import type { GameConfig } from "../src/game/types";

const league: GameConfig = {
  version: 1,
  packIds: ["pokemon"],
  limit: null,
  quest: "pokemon",
};
const seeded = (seed: number): Random => {
  seed = (Math.imul(seed, 2654435761) >>> 0) % 2147483646 || 1;
  return () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
};
const leagueQuizCards = cards.filter(
  (c) => c.id.startsWith("pokemon.") && c.secretPool,
);
const quizIds = leagueQuizCards.map((c) => c.id).sort();

describe("Who's That Pokémon? & Professor's Quiz", () => {
  it("has 340+ distinct answers, split across four League quiz cards with >= 50 each and no overlap", () => {
    expect(quizAnswers.length).toBeGreaterThanOrEqual(340);
    expect(new Set(quizAnswers).size).toBe(quizAnswers.length);
    const pools = quizPools(4);
    expect(pools.flat().sort()).toEqual([...quizAnswers].sort());
    for (const pool of pools) expect(pool.length).toBeGreaterThanOrEqual(50);
    for (const a of quizAnswers) expect(a.length).toBeLessThanOrEqual(120);
  });

  it("wires Professor's Quiz and all three Who's That cards to 20s timers and disjoint pools", () => {
    expect(quizIds).toEqual([
      "pokemon.route-professors-quiz",
      "pokemon.route-whos-that",
      "pokemon.route-whos-that-5",
      "pokemon.route-whos-that-8",
    ]);
    // No Pokémon League card with a secret should be stuck on a single hardcoded answer.
    const leagueSecrets = cards.filter(
      (c) => c.id.startsWith("pokemon.") && c.secret,
    );
    expect(leagueSecrets.map((c) => c.id).sort()).toEqual(quizIds);
    for (const c of leagueQuizCards) {
      expect(c.timer).toMatchObject({ kind: "countdown", seconds: 20 });
      expect(c.secretPool!.length).toBeGreaterThanOrEqual(50);
      expect(c.secretPool).toContain(c.secret);
    }
  });

  it("deals a wide random assortment for Professor's Quiz across games and replays, stable per read", () => {
    const seen = new Set<string>();
    const professorSeen = new Set<string>();
    for (let seed = 1; seed <= 120; seed++) {
      const s = createSession(league, cards, packs, seeded(seed));
      const at = s.quest!.finale.findIndex((id) => quizIds.includes(id));
      if (at >= 0) {
        s.quest!.due = true;
        s.quest!.step = at;
        const card = currentCard(s);
        expect(card.secretPool).toContain(card.secret);
        expect(currentCard(s).secret).toBe(card.secret);
        seen.add(card.secret!);
        // Previous card resolves the exact same secret as currentCard.
        s.previousId = card.id;
        expect(previousCard(s)?.secret).toBe(card.secret);
      }
      const profAt = s.quest!.finale.indexOf("pokemon.route-professors-quiz");
      if (profAt >= 0) {
        s.quest!.due = true;
        s.quest!.step = profAt;
        professorSeen.add(currentCard(s).secret!);
      }
    }
    expect(seen.size).toBeGreaterThan(20);
    expect(professorSeen.size).toBeGreaterThan(10);

    // Replaying reshuffles the run so Professor's Quiz picks a fresh answer.
    const base = createSession(league, cards, packs, seeded(7));
    const replayed = replaySession(base, seeded(99));
    const pick = (s: typeof base) => {
      const idx = s.quest!.finale.indexOf("pokemon.route-professors-quiz");
      if (idx >= 0) {
        s.quest!.due = true;
        s.quest!.step = idx;
        return currentCard(s).secret!;
      }
      s.previousId = "pokemon.route-professors-quiz";
      return previousCard(s)!.secret!;
    };
    expect(pick(base)).not.toBe(pick(replayed));
  });

  it("gives every Quest secret-on-a-clock guessing card a distinct pool of at least 20 prompts", () => {
    const questSecrets = cards.filter(
      (c) => c.id.startsWith("dungeon.") && c.secret,
    );
    expect(questSecrets.length).toBeGreaterThanOrEqual(6);
    for (const c of questSecrets) {
      expect(c.secretPool, `${c.id} missing secretPool`).toBeDefined();
      expect(c.secretPool!.length).toBeGreaterThanOrEqual(20);
      expect(new Set(c.secretPool).size).toBe(c.secretPool!.length);
      expect(c.secretPool).toContain(c.secret);
    }
  });
});
