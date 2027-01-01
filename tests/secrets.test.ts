import { describe, expect, it } from "vitest";
import { cards, packs, validateCatalog } from "../src/content/catalog";
import { secretsCards } from "../src/content/secrets";
import { createSession, advance } from "../src/game/engine";
import { timerSeconds, validateTimer } from "../src/game/timer";
import { parseSession } from "../src/app/persistence";
import type { CardDefinition } from "../src/game/types";

const pack = packs.find((p) => p.id === "secrets")!;

describe("Secrets & surprises pack", () => {
  it("ships 240 cards: 149 secrets, 73 on the clock, 18 fuses", () => {
    // Plus Outbreak's 26 deck cards and 20 callbacks since 2026-11-24.
    expect(pack.title).toBe("Secrets & surprises");
    expect(pack.cardIds).toHaveLength(266);
    expect(pack.planted).toHaveLength(20);
    expect(pack.cardIds.filter((id) => id.startsWith("secrets."))).toHaveLength(
      240,
    );
    const fuses = secretsCards.filter((c) => c.timer?.kind === "fuse");
    const clocks = secretsCards.filter((c) => c.timer?.kind === "countdown");
    const secretsOnly = secretsCards.filter((c) => c.secret && !c.timer);
    expect(secretsOnly).toHaveLength(149);
    expect(clocks).toHaveLength(73);
    expect(fuses).toHaveLength(18);
    // Every card in the pack is a secret or a timer; none rolls dice.
    expect(secretsCards.every((c) => (c.secret || c.timer) && !c.dice)).toBe(
      true,
    );
  });

  it("names the plaque each card's rules point at", () => {
    for (const c of secretsCards) {
      // Every fuse card passes the phone round the table until it blows.
      if (c.timer?.kind === "fuse") {
        expect(c.rules, c.id).toMatch(/^Light the fuse/);
        expect(c.rules, c.id).toMatch(/pass (them )?the phone/i);
        expect(c.timer.end, c.id).toMatch(/holding the phone/);
      }
      if (c.timer?.kind === "countdown")
        expect(c.rules, c.id).toMatch(/Start the clock/);
      if (c.secret && !/Hold to read/.test(c.rules))
        expect(c.rules, c.id).toMatch(/\bread(s)?\b.*\balone\b/i);
    }
    for (const c of cards.filter((x) => x.timer?.kind === "fuse")) {
      expect(c.rules, c.id).toMatch(/^Light the fuse/);
      expect(c.rules, c.id).toMatch(/pass (them )?the phone/i);
      expect(c.timer!.end, c.id).toMatch(/holding the phone/);
    }
  });

  it("deals every story topic as a truth and as a lie", () => {
    const stories = secretsCards.filter((c) =>
      c.id.startsWith("secrets.story-"),
    );
    // Each topic (its rules) is dealt as a truth and as a lie; since
    // 2026-11-25 the two have their own titles.
    const topics = new Set(stories.map((c) => c.rules));
    expect(topics.size).toBe(6);
    for (const topic of topics) {
      const secrets = stories
        .filter((c) => c.rules === topic)
        .map((c) => c.secret!.split(".")[0]);
      expect(secrets.sort(), topic).toEqual(["Lie", "Tell the truth"]);
    }
  });

  it("gives every Fact or Cap claim its answer", () => {
    for (const c of secretsCards.filter((c) =>
      c.id.startsWith("secrets.fact-"),
    ))
      expect(c.secret, c.id).toMatch(/^(FACT|CAP): /);
  });
});

describe("timers", () => {
  const fuse = {
    version: 1,
    kind: "fuse",
    min: 15,
    max: 45,
    end: "Boom.",
  } as const;
  it("burns a fuse for a whole number of seconds within its range", () => {
    expect(timerSeconds(fuse, () => 0)).toBe(15);
    expect(timerSeconds(fuse, () => 0.999999)).toBe(45);
    expect(timerSeconds(fuse, () => 1)).toBe(45);
    for (let i = 0; i < 200; i++) {
      const s = timerSeconds(fuse, Math.random);
      expect(Number.isInteger(s) && s >= 15 && s <= 45).toBe(true);
    }
  });
  it("runs a countdown for exactly its seconds", () => {
    expect(
      timerSeconds(
        { version: 1, kind: "countdown", seconds: 30, end: "Time." },
        () => 0.5,
      ),
    ).toBe(30);
  });
  it("rejects malformed timers", () => {
    for (const bad of [
      { ...fuse, min: 45, max: 15 },
      { ...fuse, min: 1 },
      { ...fuse, max: 600 },
      { ...fuse, end: " " },
      { ...fuse, kind: "egg" },
      { version: 1, kind: "countdown", seconds: 2.5, end: "Time." },
      { version: 1, kind: "countdown", seconds: 1, end: "Time." },
    ])
      expect(() => validateTimer(bad)).toThrow();
  });
  it("keeps one mechanic per card and secrets short", () => {
    const base: CardDefinition = {
      version: 1,
      id: "t.one",
      title: "T",
      rules: "Read this alone.",
      category: "group",
      artwork: "art/tankard.webp",
    };
    const dice = {
      version: 1,
      count: 1,
      sides: 6,
      instruction: "Drink {total}.",
    } as const;
    expect(() =>
      validateCatalog([{ ...base, secret: "x", dice }], []),
    ).toThrow();
    expect(() =>
      validateCatalog([{ ...base, timer: fuse, dice }], []),
    ).toThrow();
    expect(() =>
      validateCatalog([{ ...base, secret: "x".repeat(121) }], []),
    ).toThrow();
    expect(() =>
      validateCatalog([{ ...base, secret: "fine" }], []),
    ).not.toThrow();
  });
});

it("saves and resumes a game with secret and timed cards unchanged", () => {
  let s = createSession(
    { version: 1, packIds: ["secrets"], limit: 30 },
    cards,
    packs,
    () => 0.3,
  );
  s = advance(s, () => 0.3); // reveal
  const back = parseSession(JSON.stringify(s));
  expect(back).toEqual(s);
  // Outbreak's cards joined the pack on 2026-11-24.
  expect(
    back.cards
      .filter((c) => c.id.startsWith("secrets."))
      .every((c) => c.secret || c.timer),
  ).toBe(true);
});
