import { describe, expect, it } from "vitest";
import { parseSession } from "../src/app/persistence";
import { clock, hold } from "../src/content/author";
import { cards, packs } from "../src/content/catalog";
import { dungeonCards } from "../src/content/dungeon";
import { pokemonCards } from "../src/content/pokemon";
import { validateCatalog } from "../src/content/validate";
import { atBeat, createSession } from "../src/game/engine";
import { validateTimer } from "../src/game/timer";
import type {
  CardDefinition,
  DiceDefinition,
  TimerDefinition,
} from "../src/game/types";

const WORD_SECONDS: Record<string, number> = {
  five: 5,
  ten: 10,
  fifteen: 15,
  twenty: 20,
  thirty: 30,
};

const SUBJECTIVE = new RegExp(
  [
    String.raw`table (?:votes?|judges?|counts?|heckles?|decides?|says|laughs?|tries|has|cheers?)`,
    String.raw`\b(?:vote|thumbs|heckle|impressed|convincing|best|worst|sincere\w*|compliment\w*|flatter\w*|praises?|sell it|roast\w*|insult\w*|laugh\w*|smile\w*|crack you|arm-wrestle|thumb war|staring contest|left neighbor|right neighbor|neighbor plays|back and forth|wobble\w*|refuse\w*)\b`,
    String.raw`rock[, -]*paper`,
  ].join("|"),
  "i",
);

const LEAGUE_UNSAFE =
  /\b(fuck\w*|shit\w*|bitch\w*|dick\w*|cock\w*|pussy|asshole\w*|bastard\w*|damn|hell|crap|horny|hookups?|sex|sexy|sexual\w*|flirt\w*|hump\w*|lube|topless|making out|in heat|nude|naked|boobs?|tits?|orgasm\w*|porn\w*)\b/i;

function statedSeconds(text: string): number | null {
  const num = text.match(/(?<!\bby\s)\b(\d+)\s*(?:seconds?|s)\b/i);
  if (num) return Number(num[1]);
  const word = text.match(/\b(five|ten|fifteen|twenty|thirty)\s+seconds?\b/i);
  if (word) return WORD_SECONDS[word[1].toLowerCase()];
  return null;
}

function verdictEntries(list: CardDefinition[]) {
  const items: {
    id: string;
    rules: string;
    timer?: TimerDefinition;
    kind: "card" | "phase";
  }[] = [];
  for (const c of list) {
    if (c.battle && !c.dice) {
      items.push({ id: c.id, rules: c.rules, timer: c.timer, kind: "card" });
    }
    if (c.phases) {
      c.phases.forEach((ph, i) => {
        if (!ph.dice) {
          items.push({
            id: `${c.id}#phase${i + 1}`,
            rules: ph.rules,
            timer: ph.timer,
            kind: "phase",
          });
        }
      });
    }
  }
  return items;
}

const sampleCard = (extra: Partial<CardDefinition> = {}): CardDefinition => ({
  version: 1,
  id: "test.timed-trial",
  title: "Timed Trial",
  category: "challenge",
  rules: "Hold steady for 10 seconds.",
  artwork: "art/test.svg",
  ...extra,
});

const dicePair: DiceDefinition = {
  version: 1,
  count: 1,
  sides: 6,
  outcomes: [
    { min: 1, max: 3, instruction: "Drink 2." },
    { min: 4, max: 6, instruction: "Give 2.", win: true },
  ],
};

const fuseTimer: TimerDefinition = {
  version: 1,
  kind: "fuse",
  min: 5,
  max: 15,
  end: "Boom!",
};

describe("binary solo Won/Lost challenges", () => {
  const leagueEntries = verdictEntries(pokemonCards);
  const dungeonEntries = verdictEntries(dungeonCards);
  const allEntries = [...leagueEntries, ...dungeonEntries];

  it("covers all 210 Won/Lost battles and boss phases", () => {
    expect(leagueEntries.length).toBe(114);
    expect(dungeonEntries.length).toBe(96);
    expect(allEntries.length).toBe(210);
  });

  it("uses no subjective, group-judged, or teammate-1v1 rules", () => {
    const offenders = allEntries
      .filter((entry) => SUBJECTIVE.test(entry.rules))
      .map((entry) => `${entry.id}: ${entry.rules}`);
    expect(offenders).toEqual([]);
  });

  it("attaches a matching built-in countdown clock whenever seconds are stated", () => {
    const bad: string[] = [];
    for (const entry of allEntries) {
      if (entry.timer && entry.timer.kind !== "countdown") {
        bad.push(`${entry.id}: non-countdown timer ${entry.timer.kind}`);
      }
      const secs = statedSeconds(entry.rules);
      if (secs !== null) {
        if (entry.timer?.kind !== "countdown") {
          bad.push(`${entry.id}: mentions ${secs}s without countdown timer`);
        } else if (entry.timer.seconds !== secs) {
          bad.push(
            `${entry.id}: rules say ${secs}s, timer has ${entry.timer.seconds}s`,
          );
        }
      }
    }
    expect(bad).toEqual([]);
  });

  it("keeps Pokémon League Won/Lost battles and phases clean", () => {
    const offenders = leagueEntries
      .filter((entry) => LEAGUE_UNSAFE.test(entry.rules))
      .map((entry) => `${entry.id}: ${entry.rules}`);
    expect(offenders).toEqual([]);
  });
});

describe("timed battle validation, boss beats, and save round-trip", () => {
  it("accepts countdown and hold timers on non-dice battle cards and phases", () => {
    expect(() =>
      validateCatalog(
        [
          sampleCard({ id: "test.sprint", battle: true, timer: clock(10, "Time!") }),
          sampleCard({ id: "test.hold", battle: true, timer: hold(15, "Time!") }),
          sampleCard({
            id: "test.boss",
            battle: true,
            hits: 3,
            dice: dicePair,
            phases: [
              { rules: "Sprint 10s.", timer: clock(10, "Time!") },
              { rules: "Hold 15s.", timer: hold(15, "Time!") },
            ],
          }),
        ],
        [],
      ),
    ).not.toThrow();
  });

  it("rejects invalid timer combinations", () => {
    expect(() =>
      validateCatalog(
        [sampleCard({ battle: true, timer: fuseTimer })],
        [],
      ),
    ).toThrow(/Invalid battle/);

    expect(() =>
      validateCatalog(
        [sampleCard({ battle: true, dice: dicePair, timer: clock(10, "Time!") })],
        [],
      ),
    ).toThrow(/Timer and dice/);

    expect(() =>
      validateCatalog([sampleCard({ timer: hold(10, "Time!") })], []),
    ).toThrow(/Hold timer on a non-battle/);

    expect(() =>
      validateTimer({ ...fuseTimer, hold: true } as unknown as TimerDefinition),
    ).toThrow(/Invalid fuse/);

    expect(() =>
      validateCatalog(
        [
          sampleCard({
            id: "test.boss-bad-dice",
            battle: true,
            hits: 2,
            dice: dicePair,
            phases: [
              { rules: "Bad.", dice: dicePair, timer: clock(10, "Time!") },
            ],
          }),
        ],
        [],
      ),
    ).toThrow(/Invalid phases/);

    expect(() =>
      validateCatalog(
        [
          sampleCard({
            id: "test.boss-bad-fuse",
            battle: true,
            hits: 2,
            dice: dicePair,
            phases: [{ rules: "Bad.", timer: fuseTimer }],
          }),
        ],
        [],
      ),
    ).toThrow(/Invalid phases/);
  });

  it("swaps timer in atBeat and strips base dice and timer", () => {
    const baseTimer = clock(20, "Base done");
    const phaseTimer = hold(12, "Phase done");
    const boss = sampleCard({
      battle: true,
      hits: 3,
      dice: dicePair,
      timer: undefined,
      phases: [
        { rules: "Beat two.", timer: phaseTimer },
        { rules: "Beat three." },
      ],
    });
    const beat2 = atBeat(boss, 1);
    expect(beat2.rules).toBe("Beat two.");
    expect(beat2.dice).toBeUndefined();
    expect(beat2.timer).toEqual(phaseTimer);

    const beat3 = atBeat(boss, 2);
    expect(beat3.rules).toBe("Beat three.");
    expect(beat3.dice).toBeUndefined();
    expect(beat3.timer).toBeUndefined();

    const timedBase = sampleCard({
      battle: true,
      hits: 2,
      timer: baseTimer,
      phases: [{ rules: "Untimed beat." }],
    });
    expect(atBeat(timedBase, 1).timer).toBeUndefined();
    expect(atBeat(timedBase, 0).timer).toEqual(baseTimer);
  });

  it("round-trips a crawl session containing timed battles and phases", () => {
    const session = createSession(
      { version: 1, packIds: ["dungeon"], limit: null, quest: "dungeon" },
      cards,
      packs,
      () => 0.42,
    );
    const serialized = JSON.stringify(session);
    const parsed = parseSession(serialized);
    expect(parsed).not.toBeNull();
    expect(parsed!.quest?.stages.length).toBeGreaterThan(0);
  });
});
