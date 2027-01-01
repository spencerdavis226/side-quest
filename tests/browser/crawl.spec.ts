import { type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { test, expect, seed, reseed, saved, rng } from "./support";
import {
  advance,
  createSession,
  currentCard,
  finaleStage,
  takeOffer,
} from "../../src/game/engine";
import { returnToCard, rollDice } from "../../src/game/dice";
import type { SessionState } from "../../src/game/types";
import { cards, packs } from "../../src/content/catalog";
import {
  DRAGON_HEALTH,
  PARTY_HEARTS as H,
} from "../../src/content/dungeon/shared";
import { STEP, crawlAt } from "./sessions";

/** The choice sheet (2026-11-15): open it from the card's Choose plaque,
 * and its rows, one a way. */
async function choices(page: Page) {
  await page.locator(".choice-plaque").click();
  const rows = page.locator(".choice-sheet .choice-row");
  await expect(rows.first()).toBeVisible();
  return rows;
}
const reveal = (s: SessionState) => advance(s);
const rolled = (s: SessionState, face: number) =>
  returnToCard(rollDice(s, () => (face - 0.5) / currentCard(s).dice!.sides));
const meter = (page: Page) => page.locator(".crawl-meter");

test("@release The Quest opens on an adventurer, the omen and the summons, then the gate", async ({
  page,
}, info) => {
  await page.goto("./");
  await page.getByRole("button", { name: /^The Quest/ }).click();
  await expect(page.locator(".crawl-brief")).toContainText("Realms");
  await expect(page.locator(".crawl-brief")).toContainText("3 regions");
  await expect(page.getByRole("button", { name: /^Choose packs/ })).toHaveCount(
    0,
  );
  await page.screenshot({ path: info.outputPath("setup.png") });
  await page.getByRole("button", { name: "Play", exact: true }).click();
  // The prologue (2026-11-15): each opening card in a scene of its own, off
  // the table, while the phone stays put.
  const scene = page.locator(".prologue");
  const kicker = scene.locator(".pro-kicker");
  await expect(kicker).toHaveText("Your adventurer");
  await expect(page.locator(".game-card")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("adventurer.png") });
  await page.getByRole("button", { name: "Read the omen" }).click();
  await expect(kicker).toHaveText("Tonight's omen");
  await page.screenshot({ path: info.outputPath("omen.png") });
  await page.getByRole("button", { name: "Open the summons" }).click();
  // The King's Summons names the run's dragon (Realms, 2026-11-03).
  await expect(kicker).toHaveText("The King's Summons");
  const run = await saved(page);
  const dragon = cards.find(
    (c) => c.id === run.quest.finale[run.quest.finale.length - 1],
  )!;
  await expect(scene.locator(".pro-rules")).toContainText(dragon.title);
  await expect(scene).not.toContainText("{dragon}");
  await page.screenshot({ path: info.outputPath("summons.png") });
  await page.getByRole("button", { name: "Take the road" }).click();
  await expect(kicker).toHaveText("The Road Out");
  const s = await saved(page);
  expect(s.config.packIds).toEqual(["dungeon"]);
  expect(s.quest.party.omen).toBe(s.quest.finale[0]);
  // The class's starting gear (2026-10-25), if it has one, then the omen.
  const kit = cards.find((c) => c.id === s.quest.finale[0])?.kit;
  expect(s.quest.party.boons).toEqual([
    ...(kit ? [`${s.quest.finale[0]}#k`] : []),
    s.quest.finale[1],
  ]);
});

test("@release a monster shows its stakes; a smoke bomb flees it", async ({
  page,
}, info) => {
  const goblin = crawlAt("dungeon.goblin-scouts", STEP.floor1, {
    loot: ["smoke"],
  });
  // The encounter after it is an ordinary one: an ambush would read
  // "Ambush in encounter 2 of 8" instead.
  const q = goblin.quest!;
  const next = q.stages[finaleStage(q).stage].cards.find(
    (c) => !c.hits && c.id !== currentCard(goblin).id,
  )!;
  const finale = [...q.finale];
  const at = finale.indexOf(next.id);
  if (at >= 0) finale[at] = finale[STEP.floor1 + 1];
  finale[STEP.floor1 + 1] = next.id;
  await seed(page, reveal({ ...goblin, quest: { ...q, finale } }));
  const face = page.locator(".game-card .study-face");
  await expect(face.locator(".stake-loss")).toHaveAccessibleName(
    "Losing costs 1 heart",
  );
  await expect(face.locator(".stake-loot")).toHaveAccessibleName(
    "Winning finds a Smoke Bomb",
  );
  const flee = page.getByRole("button", { name: /^Use the Smoke Bomb/ });
  await expect(flee).toBeVisible();
  await expect(page.locator(".tag-satchel")).toHaveAccessibleName(
    "Satchel: Smoke Bomb",
  );
  await page.screenshot({ path: info.outputPath("monster.png") });
  await flee.click();
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    /^Encounter 2 of 8/,
  );
  const s = await saved(page);
  expect(s.quest.party).toMatchObject({ hearts: H, loot: [] });
  expect(s.quest.step).toBe(STEP.floor1 + 1);
});

// A levelled Rogue's five-slot satchel and a jinx on the narrowest phones:
// every chip stays on screen.
for (const width of [320, 375])
  test(`a full strip fits at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 700 });
    const s = crawlAt(
      "dungeon.skeleton-butler",
      STEP.floor2 + 1,
      {
        loot: ["draught", "shield", "die", "smoke", "draught"],
        // The Shadow, the Rogue's second level.
        form: 2,
      },
      { adventurer: "rogue" },
    );
    const q = s.quest!;
    const finale = [...q.finale];
    const at = finale.indexOf("dungeon.hedge-witch");
    if (at >= 0) finale[at] = finale[STEP.floor1];
    finale[STEP.floor1] = "dungeon.hedge-witch";
    await seed(page, {
      ...s,
      quest: {
        ...q,
        finale,
        party: { ...q.party!, jinx: "dungeon.hedge-witch" },
      },
    });
    // The status line (the party, the satchel and the lore) and the curse's
    // mark (the HUD, 2026-11-16).
    const chips = page.locator(".hud-strip .hud-stat");
    await expect(chips).toHaveCount(4);
    for (const box of await chips.evaluateAll((els) =>
      els.map((e) => e.getBoundingClientRect().toJSON()),
    )) {
      expect(box.left).toBeGreaterThanOrEqual(8);
      expect(box.right).toBeLessThanOrEqual(width - 8);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
  });

test("a lucky coin rerolls a lost fight", async ({ page }, info) => {
  await seed(
    page,
    rolled(
      reveal(crawlAt("dungeon.left-on-read", STEP.floor2, { loot: ["die"] })),
      2,
    ),
  );
  await expect(page.locator(".study-face")).toHaveClass(/battle-lost/);
  const reroll = page.getByRole("button", { name: /^Use the Lucky Coin/ });
  await page.screenshot({ path: info.outputPath("lost-roll.png") });
  await reroll.click();
  await expect(page.locator(".game-card")).toHaveAccessibleName(/^Roll 1d20/);
  const s = await saved(page);
  expect(s.roll).toBeNull();
  expect(s.quest.party.loot).toEqual([]);
});

test("pushing your luck: cash out, or go again for the next prize", async ({
  page,
}, info) => {
  const won = rolled(
    reveal(crawlAt("dungeon.shell-game", STEP.floor1 + 1)),
    15,
  );
  await seed(page, won);
  const plaques = page.locator(".card-choice.press .card-choice-option");
  await expect(plaques).toHaveCount(2);
  await expect(plaques.nth(0)).toHaveAccessibleName("Cash out: Lucky Coin");
  await expect(page.locator(".game-card .stake-prizes")).toHaveAccessibleName(
    "Prizes, one a win: Lucky Coin, then Healing Potion, then Tower Shield; 0 banked",
  );
  await page.screenshot({ path: info.outputPath("press.png") });
  await plaques.nth(1).click();
  await expect(page.locator(".game-card")).toHaveAccessibleName(/^Roll 1d20/);
  expect((await saved(page)).quest.party.press).toBe(1);
  // Cashing out takes the prize and moves on.
  await seed(page, won);
  await plaques.nth(0).click();
  await expect(page.locator(".tag-satchel")).toHaveAccessibleName(
    "Satchel: Lucky Coin",
  );
  const s = await saved(page);
  expect(s.quest.party.loot).toEqual(["die"]);
  expect(s.quest.step).toBe(STEP.floor1 + 2);
});

test("a Hired Sword passes a lost fight's drinks to someone else", async ({
  page,
}, info) => {
  await seed(
    page,
    rolled(
      reveal(crawlAt("dungeon.left-on-read", STEP.floor2, { loot: ["round"] })),
      2,
    ),
  );
  const pass = page.getByRole("button", { name: /^Use the Hired Sword/ });
  await expect(pass).toHaveText("Pass it");
  await page.screenshot({ path: info.outputPath("bar-tab.png") });
  await pass.click();
  await expect(page.locator(".news-banner")).toHaveText(
    /Hired Sword\s*Point at someone\s*This fight's drinks are theirs\./,
  );
  await expect(pass).toHaveCount(0);
  const s = await saved(page);
  expect(s.quest.party).toMatchObject({ loot: [], passed: STEP.floor2 });
});

test("a trial is settled with plaques; a loss costs hearts", async ({
  page,
}, info) => {
  await seed(page, reveal(crawlAt("dungeon.lichs-scribe", STEP.floor2 + 1)));
  await expect(
    page.getByRole("button", { name: "Won", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: info.outputPath("trial.png") });
  await page.getByRole("button", { name: "Lost", exact: true }).click();
  await expect(meter(page)).toHaveAccessibleName(
    new RegExp(`^Hearts: ${H - 2} of ${H}`),
  );
  await expect(page.locator(".crawl-meter .qh-hp-num b")).toHaveText(
    `${H - 2}`,
  );
});

test("a boss shows its wounds, its trinket, and comes back until it falls", async ({
  page,
}, info) => {
  let s = reveal(
    crawlAt("dungeon.bone-golem", STEP.boss2, { hits: 1, rounds: 1 }),
  );
  s = { ...s, discarded: STEP.boss2 + 1 };
  await seed(page, s);
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    "Boss: 1 of 2 hits",
  );
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "Haunted Crypt · Boss",
  );
  await expect(page.locator(".game-card .stake-trinket")).toHaveAccessibleName(
    "Felling it offers a trinket: Golem's Knuckle or Bone Plate",
  );
  await page.screenshot({ path: info.outputPath("boss.png") });
  // The last swing lands: the spoils sheet opens by itself (2026-10-25).
  // The party wears the Queen's Dagger, a weapon from the King's Road's Bandit
  // Queen, dealt on the first floor.
  const finale = [...s.quest!.finale];
  const queen = "dungeon.bandit-queen";
  const at = finale.indexOf(queen);
  if (at >= 0) finale[at] = finale[STEP.floor1 + 1];
  finale[STEP.floor1 + 1] = queen;
  const won = rolled(
    {
      ...s,
      quest: {
        ...s.quest!,
        finale,
        party: { ...s.quest!.party!, boons: [`${queen}#1`] },
      },
    },
    18,
  );
  await seed(page, won);
  const sheet = page.getByRole("dialog", { name: "Spoils" });
  const rows = sheet.locator(".spoils-row");
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toHaveAccessibleName(
    "Take the Golem's Knuckle, Weapon: +2 to boss d20s. Replaces Queen's Dagger: +1 to monster d20s.",
  );
  // What it would replace shows as its own small card: its name and what
  // it does now (its Healing Potion was handed out when it was taken).
  await expect(rows.nth(0).locator(".spoils-worn")).toHaveText(
    "ReplacesQueen's Dagger+1 to monster d20s.",
  );
  await expect(rows.nth(1).locator(".spoils-worn")).toHaveCount(0);
  await expect(rows.nth(1)).toHaveAccessibleName(
    "Take the Bone Plate, Armor: +2 max hearts.",
  );
  await expect(sheet.locator(".spoils-keep")).toHaveText("Keep my gear");
  await page.screenshot({ path: info.outputPath("spoils.png") });
  // Closed, it waits on the card's one plaque; a stray tap does nothing.
  await page.keyboard.press("Escape");
  await expect(sheet).toHaveCount(0);
  await page.locator(".game-card").click({ force: true });
  expect((await saved(page)).quest.step).toBe(STEP.boss2);
  const plaque = page.locator(".card-choice.spoils .card-choice-option");
  await expect(plaque).toHaveCount(1);
  await plaque.click();
  await rows.nth(0).click();
  await expect(page.locator(".still-plaque")).toHaveText(
    /Gear found\s*Golem's Knuckle\s*\+2 to boss d20s\./,
  );
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    "The Last Inn",
  );
  await page.screenshot({ path: info.outputPath("trinket.png") });
  // The Knuckle replaced the Dagger.
  expect((await saved(page)).quest.party.boons).toEqual([
    "dungeon.bone-golem#0",
  ]);
  // The satchel's page shows it worn, in its slot (the tray, 2026-11-16).
  await page.locator(".tag-satchel").click();
  const bag = page.getByRole("dialog", { name: "Satchel" });
  const worn = bag.locator(".tray-page.shown .crawl-gear .qt-socket.worn");
  await expect(worn.locator(".bag-name")).toHaveText("Golem's Knuckle");
  await expect(worn.locator(".qt-socket-slot")).toHaveText("Weapon");
  await page.keyboard.press("Escape");
  await meter(page).click();
  await expect(
    page
      .getByRole("dialog", { name: "The party" })
      .locator(".tray-page.shown .crawl-gear"),
  ).toHaveCount(0);
});

test("a lost fight can lay a jinx, shown on the meter and as a moment", async ({
  page,
}, info) => {
  await seed(
    page,
    rolled(reveal(crawlAt("dungeon.hedge-witch", STEP.floor1)), 2),
  );
  await expect(page.locator(".game-card .stake-jinx")).toHaveAccessibleName(
    "Losing lays a curse: Toad Voice",
  );
  await page.locator(".game-card").click();
  // The jinx's moment (2026-11-01; a banner before), read under Reduced
  // Motion on its still plaque.
  await expect(page.locator(".still-plaque")).toHaveText(
    /Cursed!\s*Toad Voice\s*The cursed player croaks after every sentence/,
  );
  await expect(page.locator(".tag-jinx")).toBeVisible();
  await expect(meter(page)).toHaveAccessibleName(/Curse: Toad Voice/);
  await page.screenshot({ path: info.outputPath("jinx.png") });
});

test("with Reduce Motion a moment's plaque fades and goes, and the splat stays centred", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seed(
    page,
    rolled(reveal(crawlAt("dungeon.hedge-witch", STEP.floor1)), 2),
  );
  await page.locator(".game-card").click();
  const banner = page.locator(".still-plaque");
  await expect(banner).toHaveText(/Cursed!\s*Toad Voice/);
  // The plaque fades rather than vanishing at once: still shown a moment
  // in. Every running animation is held at 400 ms in (rather than sleeping
  // 400 ms, which a slow runner can overshoot), then let go.
  const held = await page.evaluate(() => {
    const running = document
      .getAnimations()
      .filter(
        (a) =>
          a.playState === "running" &&
          Number(a.effect?.getComputedTiming().endTime) > 400,
      );
    for (const a of running) {
      a.pause();
      a.currentTime = 400;
    }
    (window as unknown as { __held: Animation[] }).__held = running;
    return running.length;
  });
  expect(held).toBeGreaterThan(0);
  await expect(banner).not.toHaveCSS("opacity", "0");
  // The lost hearts float off the heart, centred on it.
  const [splat, heart] = await Promise.all([
    page.locator(".heart-splat").boundingBox(),
    // The heart it floats off (the HUD, 2026-11-16).
    page.locator('[data-fly="hearts"]').boundingBox(),
  ]);
  await page.evaluate(() => {
    for (const a of (window as unknown as { __held: Animation[] }).__held)
      a.play();
  });
  expect(
    Math.abs(splat!.x + splat!.width / 2 - (heart!.x + heart!.width / 2)),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(splat!.y + splat!.height / 2 - (heart!.y + heart!.height / 2)),
  ).toBeLessThanOrEqual(1);
  // Before 2026-10-18 no animation ran at all, so a banner never left.
  await expect(banner).toHaveCount(0, { timeout: 8000 });
  await expect(page.locator(".tag-jinx")).toBeVisible();
});

// Owner, 2026-11-15: a heal shows its net value, the run's heal bonus in.
test("a Cleric's inn rest says it heals one more", async ({ page }) => {
  await seed(
    page,
    reveal(
      crawlAt(
        "dungeon.inn-crooked-lantern",
        STEP.landing1,
        { hearts: H - 5 },
        { adventurer: "cleric" },
      ),
    ),
  );
  const rest = (await choices(page)).nth(0);
  await expect(rest).toHaveAccessibleName(/^Rest: 4 hearts back/);
});

// Realms (2026-11-03): an inn rests or stocks up; ranks come from bosses.
// The plaques read at a glance on a 320px phone.
test("an inn rests or stocks up, and its plaques read at 320px", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await seed(
    page,
    reveal(
      crawlAt(
        "dungeon.inn-crooked-lantern",
        STEP.landing1,
        { hearts: H - 4 },
        { adventurer: "barbarian" },
      ),
    ),
  );
  // The choice sheet (2026-11-15): one Choose plaque on the card, a row
  // for each way saying what it costs and brings.
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(3);
  await expect(plaques.nth(0)).toHaveAccessibleName(/^Rest: 3 hearts back/);
  await expect(plaques.nth(1)).toHaveAccessibleName(/^Stock up, drink 3: A /);
  // The first inn hires a blade (Phase 4).
  await expect(plaques.nth(2)).toHaveAccessibleName(
    /^Hire, drink 3: .* joins as an ally/,
  );
  // Every row fits the phone, and each is a full touch target.
  for (let i = 0; i < 3; i++) {
    const box = (await plaques.nth(i).boundingBox())!;
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(320);
    const clipped = await plaques
      .nth(i)
      .locator("*")
      .evaluateAll((els) =>
        els.some((el) => el.scrollWidth > el.clientWidth + 1),
      );
    expect(clipped, `row ${i}`).toBe(false);
  }
  await page.screenshot({ path: info.outputPath("inn-320.png") });
  await plaques.nth(0).click();
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    "A Side Quest",
  );
  const s = await saved(page);
  expect(s.quest.party.hearts).toBe(H - 1);
  expect(s.quest.party.form ?? 0).toBe(0);
});

test("a region's boss ranks the adventurer up, and a side quest can be walked past", async ({
  page,
}, info) => {
  // The Bridge Troll's second beat, a duel; the felling Won ranks up. The
  // swing already landed was a draw too.
  await seed(page, {
    ...reveal(
      crawlAt(
        "dungeon.bridge-troll",
        STEP.boss1,
        { hits: 1, rounds: 1 },
        { adventurer: "barbarian" },
      ),
    ),
    discarded: STEP.boss1 + 1,
  });
  await page.getByRole("button", { name: "Won", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Spoils" });
  await sheet.locator(".spoils-row").nth(1).click();
  const spoken = page.locator("#banner-announcer");
  await expect(spoken).toContainText(
    "Barbarian ranks up! Roid Rager. +2 max hearts. +1 to monster d20s. +2 to elite and boss d20s. Everyone rips off an invisible shirt and roars.",
  );
  await page.screenshot({ path: info.outputPath("rank-up.png") });
  await expect.poll(async () => (await saved(page)).quest.party.form).toBe(1);
  expect((await saved(page)).quest.step).toBe(STEP.rival);
  // The side quest's plea: walk on, and its dungeon leaves the run.
  await seed(
    page,
    reveal(
      crawlAt("dungeon.quest-miller", STEP.plea, {}, { adventurer: "rogue" }),
    ),
  );
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(2);
  await expect(plaques.nth(0)).toHaveAccessibleName(/^Take the quest/);
  await expect(plaques.nth(1)).toHaveAccessibleName(/^Walk on/);
  await page.screenshot({ path: info.outputPath("side-quest.png") });
  await plaques.nth(1).click();
  // The Signpost comes next (The Quest 2.0 Phase 5).
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    "The Signpost",
  );
  const walked = await saved(page);
  expect(
    walked.quest.stages.map((st: { label: string }) => st.label),
  ).not.toContain("The Witch's Cottage");
  expect(walked.quest.step).toBe(STEP.plea + 1);
});

// Mishaps (2026-10-31): Pub Crawl's rooms with no roll read one line and
// cost no hearts.
test("a mishap reads its one line and costs no hearts", async ({ page }) => {
  const barback = cards.find((c) => c.id === "dungeon.wanted-poster")!;
  expect(barback.strike).toBeUndefined();
  await seed(
    page,
    reveal(
      crawlAt(barback.id, STEP.floor1, { hearts: 8 }, { adventurer: "rogue" }),
    ),
  );
  await expect(page.locator(".game-card .study-rules")).toContainText(
    barback.rules,
  );
  await expect(page.locator(".game-card .stake-loss")).toHaveCount(0);
  await page.locator(".game-card").click();
  await expect
    .poll(async () => (await saved(page)).quest.step)
    .toBe(STEP.floor1 + 1);
  expect((await saved(page)).quest.party.hearts).toBe(8);
});

test("a Tome of Training ranks the adventurer up from the satchel", async ({
  page,
}) => {
  await seed(
    page,
    reveal(
      crawlAt(
        "dungeon.goblin-scouts",
        STEP.floor1,
        { loot: ["candy"] },
        { adventurer: "wizard" },
      ),
    ),
  );
  await page.locator(".tag-satchel").click();
  const read = page.getByRole("dialog").locator(".satchel-use");
  await expect(read).toHaveCount(1);
  await expect(read).toHaveText("Read");
  await read.click();
  await expect.poll(async () => (await saved(page)).quest.party.form).toBe(1);
});

test("the party dialog lays out the run: adventurer, boons and jinx", async ({
  page,
}, info) => {
  const s = crawlAt(
    "dungeon.skeleton-butler",
    STEP.floor2 + 1,
    {
      hearts: 5,
      loot: ["draught", "shield"],
    },
    { adventurer: "rogue" },
  );
  // Tonight's omen, kept, and a jinx from a fight on the first floor.
  const q = s.quest!;
  const finale = [...q.finale];
  const swap = (id: string, step: number) => {
    const at = finale.indexOf(id);
    if (at >= 0) finale[at] = finale[step];
    finale[step] = id;
  };
  swap("dungeon.hedge-witch", STEP.floor1);
  // An omen that leaves the satchel alone.
  swap("dungeon.omen-wank-hand", STEP.omen);
  await seed(page, {
    ...s,
    quest: {
      ...q,
      finale,
      party: {
        ...q.party!,
        boons: [finale[STEP.omen]],
        jinx: "dungeon.hedge-witch",
      },
    },
  });
  // The strip under the top row carries the party's things at a glance:
  // the status line (the party, the satchel, the dragon lore) and the
  // curse's mark.
  await expect(page.locator(".hud-strip .hud-stat")).toHaveCount(4);
  await page.screenshot({ path: info.outputPath("strip.png") });
  // The hearts open the party: hearts, adventurer, boons, and nothing else.
  await meter(page).click();
  const dialog = page
    .getByRole("dialog", { name: "The party" })
    .locator(".tray-page.shown");
  await expect(dialog.locator(".crawl-omen").first()).toContainText("Rogue");
  await expect(dialog.locator(".crawl-boons li")).toHaveCount(1);
  await expect(dialog.locator(".satchel, .crawl-floors")).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("party.png") });
  await page.keyboard.press("Escape");
  // The jinx chip opens the jinx, and only that.
  await page.locator(".tag-jinx").click();
  const one = page.getByRole("dialog", { name: "Curse" });
  await expect(one.locator(".crawl-curse")).toHaveCount(1);
  await expect(one.locator(".crawl-curse")).toContainText("Toad Voice");
  await page.screenshot({ path: info.outputPath("jinx.png") });
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  // The satchel chip opens the satchel; the Rogue's holds four.
  await page.locator(".tag-satchel").click();
  const satchel = page.getByRole("dialog", { name: "Satchel" });
  await expect(satchel.locator(".satchel-slot")).toHaveCount(4);
  await satchel.getByRole("button", { name: "Drink" }).click();
  await expect(meter(page)).toHaveAccessibleName(/^Hearts: 7 of /);
  await expect(satchel.getByRole("button", { name: "Drink" })).toHaveCount(0);
  // How to play lives in the pause menu, not in these dialogs.
  await expect(
    satchel.getByRole("button", { name: "How to play" }),
  ).toHaveCount(0);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Open game menu" }).click();
  await page.getByRole("button", { name: "How to play" }).click();
  const guide = page.getByRole("dialog", { name: "How to play" });
  // One row a system (2026-10-31): hearts, fights, bosses, the dragon (The
  // Quest 2.0), lore and allies (its Phase 4), ranks (Realms), inns and side
  // quests, the satchel and gear, curses.
  await expect(guide.locator(".guide-rows li")).toHaveCount(10);
  // The seals, the naturals, the roll-to-beat gem, and the roll modifier seal.
  await expect(guide.locator(".crawl-legend dd")).toHaveCount(9);
  await expect(guide.locator(".crawl-legend")).toContainText(
    "A natural 1 doubles a loss",
  );
  await guide.screenshot({ path: info.outputPath("guide.png") });
  await guide.locator(".guide-basics").scrollIntoViewIfNeeded();
  await guide.screenshot({ path: info.outputPath("guide-end.png") });
});

test("losing the last heart wipes the party", async ({ page }, info) => {
  await seed(
    page,
    rolled(
      // The Giant Spider, a d20 fight (the Tax Collector is a table duel since
      // 2026-10-31).
      reveal(crawlAt("dungeon.giant-spider", STEP.floor1 + 2, { hearts: 1 })),
      1,
    ),
  );
  await page.locator(".game-card").click();
  await expect(page.locator(".crawl-end.wiped h1")).toHaveText(
    /The party\s*has fallen\./,
  );
  await expect(page.locator(".crawl-verdict")).toHaveText(
    "Everyone finishes their drink.",
  );
  // Three regions (the third closed by its dragon), the side quest and
  // the crossroads (the summons, the rival's introduction and their card
  // at the door are no fights, so they are not listed).
  await expect(page.locator(".crawl-floors li").first()).toContainText(
    "The King's Road",
  );
  await expect(page.locator(".crawl-floors li")).toHaveCount(5);
  await page.screenshot({ path: info.outputPath("wiped.png") });
  await page.getByRole("button", { name: "Play again" }).click();
  // A new run opens on its prologue (2026-11-15), off the table.
  await expect(page.locator(".prologue .pro-kicker")).toHaveText(
    "Your adventurer",
  );
});

test("felling the dragon wins the quest", async ({ page }, info) => {
  let s = reveal(
    crawlAt("dungeon.dragon-mother-brine", STEP.lastCall, {
      // Its scales (the dragon battle, 2026-11-13): one left.
      hits: DRAGON_HEALTH - 1,
      rounds: DRAGON_HEALTH - 1,
    }),
  );
  s = rolled({ ...s, discarded: STEP.lastCall + DRAGON_HEALTH - 1 }, 18);
  await seed(page, s);
  await page.locator(".game-card").click();
  // The Quest 2.1: the title names the dragon slain.
  await expect(page.locator(".crawl-end h1")).toHaveText(
    new RegExp(`${currentCard(s).title}\\s*is slain\\.`),
  );
  await expect(page.locator(".crawl-verdict")).toHaveText(
    "Half the kingdom is yours: make a rule for the rest of the night.",
  );
  await page.screenshot({ path: info.outputPath("won.png") });
});

// The dragon battle (The Quest 2.0, 2026-11-13): a round shows the
// dragon's move on its ribbon and its scales on the strip; the last scale
// wins the quest, the last heart loses it.
test("the dragon battle: a round's move, the scales, the kill and the wipe", async ({
  page,
}, info) => {
  const left = DRAGON_HEALTH - 1;
  const round = { move: 0, swings: left, enraged: true as const };
  let s = reveal(
    crawlAt("dungeon.dragon-mother-brine", STEP.lastCall, {
      hits: left,
      rounds: left,
      duel: round,
    }),
  );
  s = { ...s, discarded: STEP.lastCall + left };
  const dragon = currentCard(s);
  await seed(page, s);
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    dragon.ribbon!,
  );
  await expect(page.locator(".hud-scales")).toHaveAccessibleName(
    `${dragon.title}: 1 of ${DRAGON_HEALTH} scales`,
  );
  await expect(page.locator(".hud-scales .scale.broken")).toHaveCount(left);
  // A hit fells it: the card says so.
  await expect(page.locator(".game-card .card-stands")).toHaveText(
    "Everyone stands.",
  );
  await page.screenshot({ path: info.outputPath("lair-round.png") });
  await reseed(page, rolled(s, 18));
  await page.locator(".game-card").click();
  // The Quest 2.1: the title names the dragon slain.
  await expect(page.locator(".crawl-end h1")).toHaveText(
    new RegExp(`${currentCard(s).title}\\s*is slain\\.`),
  );
  // The ballad (Phase 3): the run as a verse, ending on the dragon slain.
  const verse = page.locator(".crawl-ballad span");
  await expect(verse.last()).toContainText(`slew ${dragon.title}`);
  expect(await verse.count()).toBeGreaterThanOrEqual(3);
  await page.screenshot({ path: info.outputPath("ballad.png") });
  // On the last heart, a miss loses the quest.
  const last = {
    ...s,
    quest: { ...s.quest!, party: { ...s.quest!.party!, hearts: 1 } },
  };
  await reseed(page, rolled(last, 2));
  await page.locator(".game-card").click();
  await expect(page.locator(".crawl-end h1")).toHaveText(
    /The party\s*has fallen\./,
  );
  await expect(page.locator(".crawl-ballad span").last()).toContainText(
    `${dragon.title} picks its teeth`,
  );
});

// A landmark (The Quest 2.0 Phase 3, M5): a violet banner names the place
// as it is dealt, fifth in the region; its plaques read at 320px.
test("a landmark is named as it is dealt, and its plaques choose", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const at = crawlAt("dungeon.landmark-toll-keep", STEP.floor1 + 4);
  await seed(page, at);
  await expect(page.locator(".stage-banner")).toContainText("Landmark");
  await expect(page.locator(".stage-banner")).toContainText("The Toll Keep");
  await page.locator(".game-card").click();
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "King's Road · Landmark",
  );
  await expect(page.locator(".game-card")).toHaveAccessibleName(
    /The Toll Keep/,
  );
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("landmark.png") });
  // Sneak round: the loud door, so the region's next card is an elite.
  await plaques.nth(1).click();
  await expect
    .poll(async () => (await saved(page)).quest.step)
    .toBe(STEP.floor1 + 5);
  const s: SessionState = await saved(page);
  const region = s.quest!.stages.find((st) => st.inserts)!;
  expect(region.elite!.map((c) => c.id)).toContain(
    s.quest!.finale[STEP.floor1 + 5],
  );
});

// The end screen (2026-10-25): the trophies (one medallion a boss and the
// lair's door, gold when felled, a socket otherwise) and the ballad (the
// adventurer's line, the omen, encounters, gear, hearts), both
// screenshot-ready on a phone.
for (const width of [320, 390])
  test(`the end screen hangs the trophies and the tab at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 844 });
    // A Barbarian at its second rank (the Warlord), with the Harvest
    // Festival and a trinket kept, fells the dragon.
    let s = crawlAt(
      "dungeon.dragon-mother-brine",
      STEP.lastCall,
      { hits: DRAGON_HEALTH - 1, rounds: DRAGON_HEALTH - 1, form: 2 },
      { adventurer: "barbarian" },
    );
    const q = s.quest!;
    const finale = [...q.finale];
    const swap = (id: string, step: number) => {
      const at = finale.indexOf(id);
      if (at >= 0) finale[at] = finale[step];
      finale[step] = id;
    };
    swap("dungeon.omen-harvest-orgy", STEP.omen);
    swap("dungeon.bridge-troll", STEP.boss1);
    s = {
      ...s,
      quest: {
        ...q,
        finale,
        party: {
          ...q.party!,
          boons: ["dungeon.omen-harvest-orgy", "dungeon.bridge-troll#0"],
        },
      },
    };
    s = rolled(
      { ...reveal(s), discarded: STEP.lastCall + DRAGON_HEALTH - 1 },
      18,
    );
    await seed(page, s);
    await page.locator(".game-card").click();
    const wall = page.locator(".trophy-wall");
    // The seeded run still holds the rival's duel, so it hangs too.
    await expect(wall).toHaveAccessibleName("Trophies: 5 of 5");
    await expect(wall.locator("li.won")).toHaveCount(5);
    await expect(wall.locator("li").first()).toContainText("The Bridge Troll");
    await expect(wall.locator("li").last()).toContainText("Old Mother Brine");
    const tab = page.locator(".run-tab");
    await expect(tab).toContainText("Barbarian → Roid Rager → Warlord");
    await expect(tab).toContainText("Harvest Orgy");
    await expect(tab).toContainText("Troll Hide");
    // No trophy's name breaks inside a word.
    const broken = await wall
      .locator(".trophy-name")
      .evaluateAll((els) =>
        els.some((el) => el.scrollWidth > el.clientWidth + 1),
      );
    expect(broken).toBe(false);
    // Nothing on either runs off the side of the phone.
    for (const el of [wall, tab]) {
      const box = (await el.boundingBox())!;
      expect(box.x).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width);
    }
    // The tab stands in for the adventurer's and trinkets' panels.
    await expect(page.locator(".crawl-end .crawl-boons")).toHaveCount(0);
    await page.screenshot({ path: info.outputPath(`end-${width}.png`) });
  });

test("a wiped run's wall shows the bosses felled and empty sockets", async ({
  page,
}) => {
  await seed(
    page,
    rolled(
      reveal(crawlAt("dungeon.wedding-ghosts", STEP.floor2 + 2, { hearts: 1 })),
      1,
    ),
  );
  await page.locator(".game-card").click();
  await expect(page.locator(".crawl-end.wiped h1")).toBeVisible();
  const wall = page.locator(".trophy-wall");
  // The King's Road's boss and the side quest's keeper fell; two wait
  // (the rival's duel hangs only once it has been fought).
  await expect(wall).toHaveAccessibleName("Trophies: 2 of 4");
  await expect(wall.locator("li.empty .trophy-name")).toHaveText(["?", "?"]);
});

for (const width of [320, 390])
  test(`the header's row and its strip fit a ${width}px phone with everything showing`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 640 });
    const s = crawlAt("dungeon.cursed-idol", STEP.floor2, {
      hearts: 3,
      loot: ["draught", "die", "shield"],
    });
    const finale = [...s.quest!.finale];
    finale[STEP.floor1] = "dungeon.hedge-witch";
    await seed(
      page,
      reveal({
        ...s,
        quest: {
          ...s.quest!,
          finale: finale.map((id, i) =>
            i !== STEP.floor1 && id === "dungeon.hedge-witch"
              ? s.quest!.finale[STEP.floor1]
              : id,
          ),
          party: { ...s.quest!.party!, jinx: "dungeon.hedge-witch" },
        },
      }),
    );
    const [left, middle, menu, card, stakes] = await Promise.all([
      page.locator(".crawl-meter").boundingBox(),
      page.locator(".crawl-progress").boundingBox(),
      page.getByRole("button", { name: "Open game menu" }).boundingBox(),
      page.locator(".game-card").boundingBox(),
      page.locator(".game-card .card-stakes").boundingBox(),
    ]);
    // One row: the hearts, the plaque and the menu, left to right.
    expect(left!.x).toBeGreaterThanOrEqual(0);
    expect(left!.x + left!.width).toBeLessThanOrEqual(middle!.x);
    expect(middle!.x + middle!.width).toBeLessThanOrEqual(menu!.x);
    expect(menu!.x + menu!.width).toBeLessThanOrEqual(width);
    const centre = (b: { y: number; height: number }) => b.y + b.height / 2;
    expect(Math.abs(centre(left!) - centre(middle!))).toBeLessThan(2);
    expect(Math.abs(centre(menu!) - centre(middle!))).toBeLessThan(2);
    // The status line: the party, the satchel and the lore, and the curse's
    // mark, under the bar, inside the screen, above the card.
    const chips = page.locator(".hud-strip .hud-stat");
    await expect(chips).toHaveCount(4);
    for (const chip of await chips.all()) {
      const b = (await chip.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(0);
      expect(b.x + b.width).toBeLessThanOrEqual(width);
      expect(b.y).toBeGreaterThan(middle!.y + middle!.height);
      expect(b.y + b.height).toBeLessThan(card!.y);
    }
    expect(stakes!.x).toBeGreaterThan(card!.x);
    expect(stakes!.x + stakes!.width).toBeLessThan(card!.x + card!.width);
    await page.screenshot({ path: info.outputPath(`meter-${width}.png`) });
  });

test("a merchant sells on plaques, and a price in hearts needs a spare heart", async ({
  page,
}, info) => {
  const at = STEP.floor1 + 1;
  await seed(page, reveal(crawlAt("dungeon.peddler", at, { hearts: 1 })));
  // A stray tap on the card does nothing; the choice decides.
  await page.locator(".game-card").click({ force: true });
  expect((await saved(page)).quest.step).toBe(at);
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(3);
  await expect(plaques.nth(1)).toBeDisabled();
  // Greyed but solid, with the reason it can't be taken.
  await expect(plaques.nth(1)).toHaveCSS("opacity", "1");
  await expect(plaques.nth(1)).toContainText("or more");
  await expect(plaques.nth(0)).toHaveAccessibleName(
    /^Haggle, drink 3: A Healing Potion/,
  );
  await page.screenshot({ path: info.outputPath("merchant.png") });
  await plaques.nth(0).click();
  await expect(page.locator(".tag-satchel")).toHaveAccessibleName(
    "Satchel: Healing Potion",
  );
  const s = await saved(page);
  expect(s.quest.party).toMatchObject({ hearts: 1, loot: ["draught"] });
  expect(s.quest.step).toBe(at + 1);
});

test("a fork's loud door deals one of the floor's elites, which drops a trinket", async ({
  page,
}, info) => {
  await seed(
    page,
    reveal(
      crawlAt("dungeon.shortcut-forest", STEP.floor1, {}, { other: true }),
    ),
  );
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "Old Forest · Fork",
  );
  await page.screenshot({ path: info.outputPath("fork.png") });
  // The choice sheet (2026-11-15): the loud door says what it brings.
  const doors = await choices(page);
  await expect(doors.nth(1)).toHaveAccessibleName(
    /^The shortcut: The next fight is an elite/,
  );
  await doors.nth(1).click();
  await page.locator(".game-card").click();
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "Old Forest · Elite",
  );
  await expect(page.locator(".game-card .stake-loss")).toHaveAccessibleName(
    "Losing costs 2 hearts",
  );
  await expect(page.locator(".game-card .stake-trinket")).toHaveAccessibleName(
    /^Winning offers a trinket: .+ or .+$/,
  );
  await page.screenshot({ path: info.outputPath("elite.png") });
});

test("an ambush shows its two swings in the medallion", async ({
  page,
}, info) => {
  await seed(page, {
    ...reveal(
      crawlAt(
        "dungeon.kobold-conga",
        STEP.floor2 + 2,
        { hits: 1, rounds: 1 },
        { other: true },
      ),
    ),
    // The swing already landed was a draw too.
    discarded: STEP.floor2 + 3,
  });
  await expect(page.locator(".crawl-progress")).toHaveAccessibleName(
    "Ambush in encounter 3 of 8: 1 of 2 hits",
  );
  await page.screenshot({ path: info.outputPath("ambush.png") });
});

test("the lair's door: the rival asks, and the table answers", async ({
  page,
}, info) => {
  await seed(page, reveal(crawlAt("dungeon.rival-chad-door", STEP.closing)));
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "The Lair's Door · Rival",
  );
  await expect(page.locator(".game-card")).toContainText("Sir Chad");
  const rows = await choices(page);
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Take him");
  await expect(rows.nth(1)).toContainText("Kick his ass");
  await page.screenshot({ path: info.outputPath("door.png") });
});

test("the rival: a chip on the strip, a ledger, and a cut-in on the card", async ({
  page,
}, info) => {
  let s = crawlAt("dungeon.wedding-ghosts", STEP.floor2, {
    deeds: ["rival-chad"],
    rival: {
      who: "chad",
      took: ["shield"],
      won: 0,
      lost: 1,
      cut: "meddle",
    },
  });
  // Their introduction was dealt after the first boss.
  const finale = [...s.quest!.finale];
  const was = finale.indexOf("dungeon.rival-chad");
  if (was >= 0) finale[was] = finale[STEP.rival];
  finale[STEP.rival] = "dungeon.rival-chad";
  s = reveal({ ...s, quest: { ...s.quest!, finale } });
  await seed(page, s);
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "Sir Chad · Meddling",
  );
  const chip = page.locator(".tag-rival");
  await expect(chip).toHaveAccessibleName(
    "Your rival, Sir Chad: holding 1 of your items",
  );
  await chip.click();
  const dialog = page.getByRole("dialog", { name: "Your rival" });
  await expect(dialog).toContainText("everyone flexes");
  await expect(dialog).toContainText("Roll twice, keep the worse.");
  await expect(dialog.locator(".rival-ledger")).toContainText("Tower Shield");
  await page.screenshot({ path: info.outputPath("rival.png") });
});

test("the rival's news banner speaks in their own voice", async ({ page }) => {
  // Rivals Phase 1: the introduction takes the newest item, and the
  // banner reads Sir Chad's own line with the item's name filled in.
  const s = reveal(
    crawlAt("dungeon.rival-chad", STEP.rival, {
      loot: ["draught", "shield"],
    }),
  );
  await seed(page, s);
  // The introduction is shown in its own scene (2026-11-15).
  await page.getByRole("button", { name: "Back to the table" }).click();
  const banner = page.locator(".news-banner");
  await expect(banner).toContainText("took your Tower Shield");
  await expect(banner).toContainText(
    "Sir Chad pockets your Tower Shield. 'For the highlight reel, Champ.'",
  );
});

test("the rival's Do-Over holds a won roll: roll again, or pay them off", async ({
  page,
}, info) => {
  // Rivals Phase 2: Sir Chad cuts in with a Do-Over and the table wins.
  let s = crawlAt("dungeon.wedding-ghosts", STEP.floor2, {
    deeds: ["rival-chad"],
    loot: ["shield"],
    rival: { who: "chad", took: [], won: 0, lost: 0, cut: "redo" },
  });
  const finale = [...s.quest!.finale];
  const was = finale.indexOf("dungeon.rival-chad");
  if (was >= 0) finale[was] = finale[STEP.rival];
  finale[STEP.rival] = "dungeon.rival-chad";
  s = rolled(reveal({ ...s, quest: { ...s.quest!, finale } }), 20);
  await seed(page, s);
  await expect(page.locator(".game-card .card-ribbon")).toHaveText(
    "Sir Chad · Do-Over",
  );
  const hold = page.getByRole("group", { name: "Your rival" });
  await expect(hold.locator(".card-choice-option")).toHaveCount(2);
  await expect(hold).toContainText("Ugh, again");
  await expect(hold).toContainText("Pay off");
  await expect(hold).toContainText("give Tower Shield");
  await page.screenshot({ path: info.outputPath("redo.png") });
  // Rolled again: the card waits for a new roll, with no pay-off left.
  await hold.getByRole("button", { name: /^Ugh, again/ }).click();
  await expect(hold).toHaveCount(0);
  await expect
    .poll(async () => (await saved(page))?.quest?.party?.rival?.redone)
    .toBe(true);
});

test("the rival's duel shows the tricks they will fight with", async ({
  page,
}, info) => {
  // Rivals Phase 2: Sensei holds a Tower Shield (a swing more), a Lucky
  // Coin and a Smoke Bomb.
  let s = crawlAt("dungeon.rival-sensei-duel", STEP.duel, {
    deeds: ["rival-sensei", "rival-refused"],
    rival: { who: "sensei", took: ["shield", "die", "smoke"], won: 0, lost: 0 },
  });
  const finale = [...s.quest!.finale];
  const was = finale.indexOf("dungeon.rival-sensei");
  if (was >= 0) finale[was] = finale[STEP.rival];
  finale[STEP.rival] = "dungeon.rival-sensei";
  s = reveal({ ...s, quest: { ...s.quest!, finale } });
  await seed(page, s);
  await expect(page.locator(".stake-arsenal")).toHaveAccessibleName(
    "They fight with your Lucky Coin, Smoke Bomb",
  );
  // Two swings to land, and one more for the shield.
  await expect(page.locator(".stake-hits .stake-pips i")).toHaveCount(3);
  await page.screenshot({ path: info.outputPath("arsenal.png") });
});

test("Gary's door: settle the debt in drinks, or be audited", async ({
  page,
}, info) => {
  // Rivals Phase 3: Gary holds three items; paying costs a drink each.
  let s = crawlAt("dungeon.rival-gary-door", STEP.closing, {
    deeds: ["rival-gary"],
    rival: { who: "gary", took: ["die", "smoke", "shield"], won: 0, lost: 0 },
  });
  const finale = [...s.quest!.finale];
  const was = finale.indexOf("dungeon.rival-gary");
  if (was >= 0) finale[was] = finale[STEP.rival];
  finale[STEP.rival] = "dungeon.rival-gary";
  s = reveal({ ...s, quest: { ...s.quest!, finale } });
  await seed(page, s);
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(2);
  await expect(plaques.first()).toHaveAccessibleName(
    /^Pay up, drink 3: Everything they took comes back/,
  );
  await expect(plaques.nth(1)).toContainText("Refuse");
  await page.screenshot({ path: info.outputPath("gary-door.png") });
});

test("Sensei beaten twice is pinned at the door: save him for a heart", async ({
  page,
}, info) => {
  // Rivals Phase 4: the door's pinned variant.
  let s = crawlAt("dungeon.rival-sensei-pinned", STEP.closing, {
    deeds: ["rival-sensei", "rival-won-twice"],
    rival: { who: "sensei", took: [], won: 2, lost: 0 },
  });
  const finale = [...s.quest!.finale];
  const was = finale.indexOf("dungeon.rival-sensei");
  if (was >= 0) finale[was] = finale[STEP.rival];
  finale[STEP.rival] = "dungeon.rival-sensei";
  s = reveal({ ...s, quest: { ...s.quest!, finale } });
  await seed(page, s);
  await expect(page.locator(".game-card")).toContainText("Pinned!");
  const plaques = await choices(page);
  await expect(plaques).toHaveCount(2);
  await expect(plaques.first()).toContainText("Save him");
  await expect(plaques.first().locator(".offer-cost")).toContainText("1");
  await page.screenshot({ path: info.outputPath("pinned.png") });
});

test("the end screen's Nemesis panel: Sir Chad slew it, allegedly", async ({
  page,
}, info) => {
  // Rivals Phase 5: a won run with Sir Chad on the team (a frozen save).
  const won = JSON.parse(
    readFileSync(
      "tests/fixtures/saves/2026-11-15-realms-rival-chad-credit.json",
      "utf8",
    ),
  ) as SessionState;
  await seed(page, won);
  const panel = page.getByRole("region", { name: "Your nemesis" });
  await expect(panel).toContainText("Sir Chad");
  await expect(panel).toContainText("Joined the party");
  await expect(panel.locator(".nemesis-credit")).toHaveText(
    "Slain by Sir Chad Thundercock (allegedly)",
  );
  // The medallion (a lazy chunk) is struck in.
  await expect(panel.locator("svg.nemesis-medal")).toBeVisible();
  await panel.scrollIntoViewIfNeeded();
  await page.screenshot({ path: info.outputPath("nemesis.png") });
});

test("the omen is kept in the party dialog", async ({ page }, info) => {
  // Past the prologue (2026-11-15): the summons and the road put aside,
  // so the party dialog is on the table.
  let s = reveal(crawlAt("dungeon.omen-grounded", STEP.omen));
  s = advance(reveal(advance(s)));
  s = takeOffer(reveal(s), 0);
  await seed(page, s);
  await page.getByRole("button", { name: "Deal the first card" }).click();
  await meter(page).click();
  const dialog = page.getByRole("dialog", { name: "The party" });
  await expect(dialog.locator(".crawl-boons")).toContainText("Grounded");
  await expect(dialog.locator(".crawl-boons")).toContainText(
    "Bosses take 1 more hit.",
  );
  // Grounded's Lucky Coin and shield are in the satchel, on the strip.
  await expect(page.locator(".tag-satchel")).toHaveAccessibleName(
    "Satchel: Lucky Coin, Tower Shield",
  );
  await page.screenshot({ path: info.outputPath("omen-party.png") });
});

// The 2026-10-25 overhaul at 320px: a boss's second beat as a duel with Won
// and Lost, and its spoils on the felling win.
test("a boss's next beat is a duel, and its felling win brings spoils", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await seed(
    page,
    rolled(
      reveal(
        crawlAt(
          "dungeon.bridge-troll",
          STEP.boss1,
          {},
          { adventurer: "barbarian" },
        ),
      ),
      18,
    ),
  );
  await page.locator(".game-card").click();
  await expect.poll(async () => (await saved(page)).quest.party.hits).toBe(1);
  // The troll climbs back up: a solo binary balance challenge.
  await page.locator(".game-card").click();
  await expect(page.locator(".game-card")).toHaveAccessibleName(
    /Drink 3 on one foot.*Choose Won or Lost/,
  );
  await page.screenshot({ path: info.outputPath("duel-beat.png") });
  await page.getByRole("button", { name: "Won", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Spoils" });
  await expect(sheet).toBeVisible();
  await sheet.locator(".spoils-row").first().click();
  const s = await saved(page);
  expect(s.quest.party.boons).toContain("dungeon.bridge-troll#0");
  expect(s.quest.step).toBe(STEP.rival);
});

// Lore and allies (The Quest 2.0 Phase 4): the strip's runes open the lore
// found; an ally is sent into a fight of its calling with a plaque, and the
// bag lists it with what it does.
test("the lore runes and an ally sent in", async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 700 });
  const inn = (s: SessionState) => s.quest!.finale[STEP.landing1];
  let s = crawlAt("dungeon.dragon-mother-brine", STEP.lastCall, { lore: 2 });
  s = {
    ...s,
    quest: {
      ...s.quest!,
      party: { ...s.quest!.party!, team: [inn(s)] },
    },
  };
  // An elite on the lair's road: the hired blade's calling.
  const region = s.quest!.stages[finaleStage(s.quest!, STEP.floor3).stage];
  const elite = region.elite!.find(
    (c) => c.dice?.count === 1 && c.dice.sides === 20 && !c.dice.choice,
  )!;
  const step = STEP.floor3 + 1;
  const finale = [...s.quest!.finale];
  finale[step] = elite.id;
  s = reveal({
    ...s,
    discarded: step,
    previousId: finale[step - 1],
    quest: { ...s.quest!, finale, step },
  });
  await seed(page, s);
  const runes = page.locator(".hud-strip .tag-lore");
  await expect(runes).toHaveAccessibleName("Dragon lore: 2 of 3");
  // The status line shows the lore as one rune and its count.
  await expect(runes).toHaveText("2");
  await runes.click();
  const dialog = page.getByRole("dialog", { name: "Dragon lore" });
  await expect(dialog.locator(".lore-lines li.found")).toHaveCount(2);
  await page.screenshot({ path: info.outputPath("lore.png") });
  await page.keyboard.press("Escape");
  // The send-in sits on the card or behind "Use".
  const go = page.getByRole("button", { name: /^Go, A Hired Blade!/ });
  const use = page.getByRole("button", { name: /ready$/ });
  if (await use.isVisible()) await use.click();
  await go.click();
  await expect
    .poll(async () => (await saved(page)).quest.party.assist)
    .toBe(inn(s));
  await expect(page.locator(".hud-strip .tag-assist")).toHaveAccessibleName(
    "A Hired Blade sent in: +3 to the roll",
  );
  await page.screenshot({ path: info.outputPath("ally-sent.png") });
});

// The road (The Quest 2.0 Phase 5): the Road Out offers two regions on
// plaques; taking one drops the other, and the map in the party dialog
// lights the road taken.
test("the road out: two regions, one taken, the map", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 700 });
  let s = createSession(
    { version: 1, packIds: ["dungeon"], limit: null, quest: "dungeon" },
    cards,
    packs,
    rng("the road out"),
  );
  s = {
    ...s,
    discarded: STEP.road,
    previousId: s.quest!.finale[STEP.road - 1],
    quest: { ...s.quest!, step: STEP.road },
  };
  await seed(page, reveal(s));
  // The Road Out is the prologue's last scene (2026-11-15): its two roads
  // as choices, and since The Quest 2.1 a coin for a split vote.
  const roads = page.locator(".prologue button.pro-road");
  await expect(roads).toHaveCount(2);
  await expect(page.getByRole("button", { name: "Flip for it" })).toBeVisible();
  const first = currentCard(reveal(s)).offers![0].label;
  await expect(roads.nth(0).locator("strong")).toHaveText(first);
  await page.screenshot({ path: info.outputPath("road-out.png") });
  await roads.nth(0).click();
  await expect
    .poll(async () => (await saved(page)).quest.step)
    .toBe(STEP.road + 1);
  await page.getByRole("button", { name: "Deal the first card" }).click();
  const after: SessionState = await saved(page);
  expect(after.quest!.dropped).toHaveLength(2);
  expect(after.quest!.stages.some((st) => st.label === first)).toBe(true);
  // The map is the tray's own page (2026-11-16).
  await meter(page).click();
  await page.getByRole("tab", { name: /Map/ }).click();
  const map = page.locator(".tray-page.shown .quest-map");
  await expect(map).toBeVisible();
  await expect(map).toHaveAccessibleName(new RegExp(first));
  await expect(map.locator(".map-region.current")).toHaveCount(1);
  await page.screenshot({ path: info.outputPath("map.png") });
});
// Haptics (app/haptics.ts, an experiment): on iOS 18+ a tap that decides a
// card clicks a hidden switch's label, which plays the system tick. Here
// the switch attribute is faked so Chromium takes that path; the device
// itself is the only proof of the tick. What this holds: the switch
// toggles, and its click reaches no other listener (a moment's "swallow
// the next click", the dice overlay's "any click finishes the roll").
test("a decision taps the hidden haptic switch, and only it", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(HTMLInputElement.prototype, "switch", {
      configurable: true,
      get() {
        return this.hasAttribute("switch");
      },
    });
    const w = window as unknown as { seen: string[] };
    w.seen = [];
    // Registered after the app's own guard, as a moment's swallow is.
    addEventListener("load", () =>
      addEventListener(
        "click",
        (e) => w.seen.push((e.target as Element).tagName),
        true,
      ),
    );
  });
  await seed(
    page,
    reveal(crawlAt("dungeon.bridge-troll", STEP.boss1, { hits: 1 })),
  );
  await page.getByRole("button", { name: "Won", exact: true }).click();
  const toggle = page.locator(".haptic input[switch]");
  await expect(toggle).toBeChecked();
  const seen = await page.evaluate(
    () => (window as unknown as { seen: string[] }).seen,
  );
  expect(seen.every((tag) => tag !== "LABEL" && tag !== "INPUT")).toBe(true);
  expect(seen.length).toBeGreaterThan(0);
});

test("a hold trial hides Won and Skip until the clock finishes, and Lost settles early", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await seed(
    page,
    reveal(crawlAt("dungeon.tomb-of-silence", STEP.floor2 + 1)),
  );
  const startClock = page
    .locator(".card-choice")
    .getByRole("button", { name: /Start the clock/ });
  // Idle: Start the clock only (no Won, no Skip).
  await expect(startClock).toBeVisible();
  await expect(page.getByRole("button", { name: "Won", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Skip/ })).toHaveCount(0);
  await startClock.click();

  // Running: countdown + Lost only (Won locked).
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.getByRole("button", { name: "Won", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Lost", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Skip/ })).toHaveCount(0);
  await page.screenshot({ path: info.outputPath("hold-trial-running.png") });

  // Finish the 25s hold: step cleanly so the 1.6s TIME blast is still mounted.
  for (let i = 0; i < 70; i++) {
    if ((await page.getByRole("timer").count()) === 0) break;
    await page.clock.runFor(400);
  }
  await expect(page.locator(".timer-blast.time")).toBeVisible();
  await expect(page.locator(".game-card")).toHaveAccessibleName(
    /Time! Held all 25 seconds\?.*Choose Won or Lost/,
  );
  await expect(page.getByRole("button", { name: "Won", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Lost", exact: true })).toBeVisible();

  // Reload to verify Lost settles immediately while running.
  await seed(
    page,
    reveal(crawlAt("dungeon.tomb-of-silence", STEP.floor2 + 1)),
  );
  await startClock.click();
  await page.getByRole("button", { name: "Lost", exact: true }).click();
  await expect(meter(page)).toHaveAccessibleName(
    new RegExp(`^Hearts: ${H - 2} of ${H}`),
  );
});

test("a sprint trial fits 3 plaques cleanly at 320px and settles Won early", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.clock.install();
  await seed(page, reveal(crawlAt("dungeon.sphinx", STEP.floor1 + 1)));
  await page
    .locator(".card-choice")
    .getByRole("button", { name: /Start the clock/ })
    .click();

  const group = page.locator(".card-choice.verdict.timed-running.plaques-3");
  await expect(group).toBeVisible();
  const timerBox = await page.getByRole("timer").boundingBox();
  const wonBox = await page
    .getByRole("button", { name: "Won", exact: true })
    .boundingBox();
  const lostBox = await page
    .getByRole("button", { name: "Lost", exact: true })
    .boundingBox();
  const cardBox = await page.locator(".game-card").boundingBox();
  expect(timerBox && wonBox && lostBox && cardBox).toBeTruthy();
  for (const box of [timerBox!, wonBox!, lostBox!]) {
    expect(box.x).toBeGreaterThanOrEqual(cardBox!.x - 2);
    expect(box.x + box.width).toBeLessThanOrEqual(cardBox!.x + cardBox!.width + 2);
    expect(box.y + box.height).toBeLessThanOrEqual(cardBox!.y + cardBox!.height + 2);
  }
  await page.screenshot({ path: info.outputPath("sprint-trial-320.png") });

  await page.getByRole("button", { name: "Won", exact: true }).click();
  await expect.poll(async () => (await saved(page)).quest.step).toBe(
    STEP.floor1 + 2,
  );
});

test("winning a timed sprint boss beat early pauses the clock and hides Skip", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.install();
  await seed(
    page,
    reveal(crawlAt("dungeon.robber-baron", STEP.boss1, { hits: 1 })),
  );
  await page
    .locator(".card-choice")
    .getByRole("button", { name: /Start the clock/ })
    .click();
  await expect(page.getByRole("timer")).toBeVisible();

  await page.getByRole("button", { name: "Won", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Spoils" });
  await expect(sheet).toBeVisible();
  await expect(page.getByRole("button", { name: /Skip/ })).toHaveCount(0);

  // Advance well past 15s while SpoilsSheet is open: clock must stay paused.
  await page.clock.runFor(20_000);
  await expect(page.locator(".timer-blast.time")).toHaveCount(0);
  await expect(sheet).toBeVisible();
  await sheet.locator(".spoils-row").first().click();
  const s = await saved(page);
  expect(s.quest.party.boons).toContain("dungeon.robber-baron#0");
});

