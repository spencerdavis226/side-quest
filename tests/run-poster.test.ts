import { describe, expect, it } from "vitest";
import { cards, packs } from "../src/content/catalog";
import { createSession, questRecord } from "../src/game/engine";
import { buildRunPoster } from "../src/presentation/run-poster-data";

function rng(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++)
    h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    return h / 0x100000000;
  };
}

const fixedDate = new Date("2026-12-13T20:00:00Z");

describe("buildRunPoster", () => {
  it("builds a Plain Party Game poster with mixed pack titles and stats", () => {
    const poster = buildRunPoster({
      count: 50,
      record: null,
      packTitles: ["Core", "Most Likely To", "Secrets & surprises"],
      title: ["To good", "company."],
      now: fixedDate,
    });
    expect(poster.kind).toBe("party");
    expect(poster.won).toBe(true);
    expect(poster.packs).toEqual([
      "Core",
      "Most Likely To",
      "Secrets & surprises",
    ]);
    expect(poster.stats).toEqual([
      { label: "Cards Played", value: "50" },
      { label: "Decks Mixed", value: "3" },
    ]);
    expect(poster.filename).toBe("side-quest-night.png");
    expect(poster.date).toMatch(/2026/);
  });

  it("builds a Pokémon League Hall of Fame poster with badges and Team HP", () => {
    const s = createSession(
      { version: 1, packIds: ["pokemon"], limit: null, quest: "pokemon" },
      cards,
      packs,
      rng("poster league"),
    );
    const completed = {
      ...s,
      phase: "complete" as const,
      discarded: 64,
      quest: {
        ...s.quest!,
        due: true,
        step: s.quest!.finale.length,
        party: {
          ...s.quest!.party!,
          omen: s.quest!.finale[0],
          form: 1,
          hearts: 11,
        },
      },
    };
    const record = questRecord(completed);
    const poster = buildRunPoster({
      count: completed.discarded,
      record,
      quest: completed.quest,
      league: true,
      packId: "pokemon",
      mode: "Pokémon League",
      title: ["Hall of", "Fame."],
      verdict: "The League is yours.",
      now: fixedDate,
    });
    expect(poster.kind).toBe("league");
    expect(poster.won).toBe(true);
    expect(poster.badges.length).toBe(8);
    expect(poster.heroLine).toBeTruthy();
    expect(poster.stats.find((st) => st.label === "Badges")?.value).toBe(
      "8 / 8",
    );
    expect(poster.stats.find((st) => st.label === "Team HP")?.value).toMatch(
      /^11 \/ \d+$/,
    );
    expect(poster.filename).toBe("side-quest-hall-of-fame.png");
  });

  it("builds a Quest poster with dragon id, ballad, adventurer path, and rival", () => {
    const s = createSession(
      { version: 1, packIds: ["dungeon"], limit: null, quest: "dungeon" },
      cards,
      packs,
      rng("poster quest"),
    );
    const completed = {
      ...s,
      phase: "complete" as const,
      discarded: 42,
      quest: {
        ...s.quest!,
        due: true,
        step: s.quest!.finale.length,
        party: {
          ...s.quest!.party!,
          omen: s.quest!.finale[0],
          form: 1,
          hearts: 4,
        },
      },
    };
    const record = questRecord(completed);
    const poster = buildRunPoster({
      count: completed.discarded,
      record,
      quest: completed.quest,
      ballad: ["A brave crew marched into the ash.", "Stormcrown fell."],
      singleBlow: true,
      dragon: { id: "dungeon.boss-ash-dragon", title: "Stormcrown" },
      packId: "dungeon",
      mode: "The Quest",
      title: ["Stormcrown", "is slain."],
      now: fixedDate,
    });
    expect(poster.kind).toBe("quest");
    expect(poster.kicker).toBe("WITH A SINGLE BLOW");
    expect(poster.dragonId).toBe("dungeon.boss-ash-dragon");
    expect(poster.ballad).toHaveLength(2);
    expect(poster.stats.map((st) => st.label)).toEqual([
      "Hearts",
      "Trophies",
      "Cards",
    ]);
    expect(poster.filename).toBe("side-quest-ballad.png");
  });
});
