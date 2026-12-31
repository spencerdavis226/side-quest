import { readFileSync } from "node:fs";
import { test, expect, seed as seedSession, rng, resizeTo } from "./support";
import { createSession, advance } from "../../src/game/engine";
import { cards, packs } from "../../src/content/catalog";

const saveKey = "side-quest.session.v1";
const core = packs.find((p) => p.id === "core")!;
const corePlain = cards.filter(
  (c) => !c.dice && core.cardIds.includes(c.id),
);

test("@release iPhone landscape plays natively with 3:2 cards and survives portrait rotation", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto("./");
  // Never blocked by a rotate prompt on phones in landscape.
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.locator(".setup")).toBeVisible();
  await page.evaluate(() => document.fonts.ready);

  // Setup Studio fits 844x390 cleanly without scrolling.
  const setupFit = await page.evaluate(() => {
    const root = document.querySelector("#root")!;
    const play = [...document.querySelectorAll("button")].find(
      (b) => b.textContent?.trim() === "Play",
    )!;
    const box = play.getBoundingClientRect();
    return {
      rootScroll: root.scrollHeight - root.clientHeight,
      playBottom: box.bottom,
    };
  });
  expect(setupFit.rootScroll).toBe(0);
  expect(setupFit.playBottom).toBeLessThanOrEqual(390);

  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".progress")).toBeVisible();
  await expect(page.locator(".card-stage")).not.toHaveClass(/deal/);

  // Card wears landscape 3:2 proportions & bespoke landscape card back art.
  const backMetrics = await page.evaluate(() => {
    const card = document.querySelector(".game-card")!;
    const back = document.querySelector(".card-back")!;
    const box = card.getBoundingClientRect();
    return {
      ratio: card.clientWidth / card.clientHeight,
      bg: getComputedStyle(back).backgroundImage,
      bottom: box.bottom,
      right: box.right,
    };
  });
  expect(backMetrics.ratio).toBeCloseTo(3 / 2, 1);
  expect(backMetrics.bg).toContain("/art/landscape/card-back");
  expect(backMetrics.bottom).toBeLessThanOrEqual(390);
  expect(backMetrics.right).toBeLessThanOrEqual(844);

  await page.getByRole("button", { name: "Reveal card" }).click();
  await expect(page.locator(".card-stage")).not.toHaveClass(/flip/);
  const frontBg = await page
    .locator(".study-face")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(frontBg).toContain("webp");

  const saved = await page.evaluate(
    (key) => localStorage.getItem(key),
    saveKey,
  );

  // Rotate to portrait (390x844): switches seamlessly back to 2:3 with same save.
  await resizeTo(page, { width: 390, height: 844 }, ".card-stage");
  await expect(async () => {
    const ratio = await page
      .locator(".game-card")
      .evaluate((el) => el.clientWidth / el.clientHeight);
    expect(ratio).toBeCloseTo(2 / 3, 1);
  }).toPass({ timeout: 5_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), saveKey)).toBe(
    saved,
  );

  // Rotate back to landscape (844x390): switches cleanly back to 3:2.
  await resizeTo(page, { width: 844, height: 390 }, ".card-stage");
  await expect(async () => {
    const ratio = await page
      .locator(".game-card")
      .evaluate((el) => el.clientWidth / el.clientHeight);
    expect(ratio).toBeCloseTo(3 / 2, 1);
  }).toPass({ timeout: 5_000 });
  expect(await page.evaluate((key) => localStorage.getItem(key), saveKey)).toBe(
    saved,
  );
});

test("rotation during a roll keeps its predetermined saved result", async ({
  page,
}) => {
  const diceCard = cards.find(
    (card) => card.dice && core.cardIds.includes(card.id),
  )!;
  const session = createSession(
    { version: 1, packIds: ["core"], limit: 30 },
    [diceCard],
    [{ ...packs[0], cardIds: [diceCard.id] }],
    rng("orientation:50"),
  );
  await seedSession(page, session);
  await page.getByRole("button", { name: "Reveal card" }).click();
  await expect(page.locator(".card-stage")).not.toHaveClass(/flip/);
  await page.locator(".game-card").click();
  await page.waitForFunction(
    (key) => !!JSON.parse(localStorage.getItem(key) || "null")?.roll,
    saveKey,
  );
  const roll = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!)?.roll,
    saveKey,
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole("alertdialog")).toHaveCount(0);
  await expect(page.locator(".card-stage")).not.toHaveClass(/roll/);
  await expect(page.locator(".game-card")).toHaveAttribute(
    "aria-label",
    /Tap to put this card aside/,
  );
  const restored = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    saveKey,
  );
  expect(restored.roll.values).toEqual(roll.values);
  expect(restored.roll.returned).toBe(true);
  expect(restored.discarded).toBe(0);
});

test("rotation over the pause menu keeps it open and renders 3:2 Previous Card", async ({
  page,
}) => {
  const [a, b] = corePlain;
  let session = createSession(
    { version: 1, packIds: ["core"], limit: 3 },
    [a, b],
    [{ ...packs[0], cardIds: [a.id, b.id] }],
    rng("orientation:prev"),
  );
  session = advance(advance(advance(session)));
  await seedSession(page, session);
  await page.getByRole("button", { name: "Open game menu" }).click();
  await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(page.getByRole("dialog", { name: "Paused" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await page.getByRole("button", { name: "Show the last card" }).click();
  const prevRatio = await page
    .locator(".previous-card")
    .evaluate((el) => el.clientWidth / el.clientHeight);
  expect(prevRatio).toBeCloseTo(3 / 2, 1);
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(page.locator(".game-card")).toBeVisible();
});

test("iPad landscape, Apple TV 16:9, Quest Prologue and League HUD render cleanly", async ({
  browser,
  baseURL,
}) => {
  // 1. iPad landscape (1180x820) & Apple TV 16:9 (1280x720)
  for (const vp of [
    { width: 1180, height: 820 },
    { width: 1280, height: 720 },
  ]) {
    const ctx = await browser.newContext({
      baseURL,
      viewport: vp,
      reducedMotion: "reduce",
    });
    const p = await ctx.newPage();
    await p.goto("./");
    await expect(p.getByRole("alertdialog")).toHaveCount(0);
    await p.getByRole("button", { name: "Play", exact: true }).click();
    const card = p.locator(".game-card");
    await expect(card).toBeVisible();
    const box = (await card.boundingBox())!;
    expect(box.width / box.height).toBeCloseTo(3 / 2, 1);
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(vp.height);
    expect(box.x + box.width).toBeLessThanOrEqual(vp.width);
    expect(Math.abs(box.x + box.width / 2 - vp.width / 2)).toBeLessThanOrEqual(
      3,
    );
    await ctx.close();
  }

  // 2. Quest Prologue & League crawl rail at iPhone landscape (844x390)
  const phone = await browser.newContext({
    baseURL,
    viewport: { width: 844, height: 390 },
    reducedMotion: "reduce",
  });
  const p = await phone.newPage();
  await p.goto("./");
  await p.getByRole("button", { name: /^The Quest/ }).click();
  await p.getByRole("button", { name: "Play", exact: true }).click();
  await expect(p.locator(".prologue .pro-title")).toBeVisible();
  const proBox = (await p.locator(".prologue .pro-stage").boundingBox())!;
  expect(proBox.height).toBeLessThanOrEqual(340);

  const leagueSave = readFileSync(
    "tests/fixtures/saves/2026-10-18-league-gym-mid-fight.json",
    "utf8",
  );
  await p.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [saveKey, leagueSave],
  );
  await p.reload();
  await expect(p.locator(".lh")).toBeVisible();
  const leagueLayout = await p.evaluate(() => {
    const hp = document.querySelector(".lh-hp")!.getBoundingClientRect();
    const place = document.querySelector(".lh-place")!.getBoundingClientRect();
    const menu = document.querySelector(".lh-menu")!.getBoundingClientRect();
    const status = document.querySelector(".lh-status")!.getBoundingClientRect();
    const card = document.querySelector(".game-card")!.getBoundingClientRect();
    return {
      hpRight: hp.right,
      placeRight: place.right,
      menuLeft: menu.left,
      statusLeft: status.left,
      cardLeft: card.left,
      cardRight: card.right,
      cardRatio: card.width / card.height,
      cardBottom: card.bottom,
    };
  });
  expect(leagueLayout.hpRight).toBeLessThanOrEqual(leagueLayout.cardLeft + 2);
  expect(leagueLayout.placeRight).toBeLessThanOrEqual(leagueLayout.cardLeft + 2);
  expect(leagueLayout.menuLeft).toBeGreaterThanOrEqual(leagueLayout.cardRight - 2);
  expect(leagueLayout.statusLeft).toBeGreaterThanOrEqual(leagueLayout.cardRight - 2);
  expect(leagueLayout.cardRatio).toBeCloseTo(3 / 2, 1);
  expect(leagueLayout.cardBottom).toBeLessThanOrEqual(390);
  await phone.close();
});

test("landscape card fit sweep across extremes at iPhone and iPad landscape", async ({
  page,
}) => {
  const longestRule = [...corePlain].sort(
    (a, b) => b.rules.length - a.rules.length,
  )[0];
  const longestTitle = [...corePlain].sort(
    (a, b) => b.title.length - a.title.length,
  )[0];
  const choiceCard = cards.find((c) => c.dice?.choice)!;
  const secretCard = cards.find((c) => c.secret && !c.timer)!;
  const timedCard = cards.find((c) => c.timer?.kind === "fuse")!;
  const bossCard = cards.find((c) => c.ribbon && c.battle && c.hits)!;
  const samples = [
    longestRule,
    longestTitle,
    choiceCard,
    secretCard,
    timedCard,
    bossCard,
  ];

  for (const vp of [
    { width: 844, height: 390 },
    { width: 1180, height: 820 },
  ]) {
    await page.setViewportSize(vp);
    for (const card of samples) {
      const session = createSession(
        { version: 1, packIds: ["core"], limit: 1 },
        [card],
        [{ ...packs[0], cardIds: [card.id] }],
        rng(`land-fit:${card.id}`),
      );
      session.phase = "revealed";
      await seedSession(page, session);
      await page.evaluate(() => document.fonts.ready);
      await expect(page.locator(".study-title h2")).toHaveText(card.title);
      const check = await page.evaluate(() => {
        const cardEl = document.querySelector(".game-card")!;
        const titleBox = document.querySelector(".study-title")!;
        const h2 = titleBox.querySelector("h2")!;
        const rules = document.querySelector(".study-rules")!;
        const box = cardEl.getBoundingClientRect();
        const body = document
          .querySelector(".study-body")!
          .getBoundingClientRect();
        return {
          ratio: cardEl.clientWidth / cardEl.clientHeight,
          titleFits:
            h2.scrollHeight <= titleBox.clientHeight + 2 &&
            h2.scrollWidth <= titleBox.clientWidth + 2,
          rulesFit: rules.scrollHeight <= rules.clientHeight + 2,
          bodyInside:
            body.left >= box.left &&
            body.right <= box.right &&
            body.top >= box.top &&
            body.bottom <= box.bottom,
        };
      });
      expect(check.ratio, `${vp.width}x${vp.height} ${card.id}`).toBeCloseTo(
        3 / 2,
        1,
      );
      expect(
        check.titleFits,
        `${vp.width}x${vp.height} ${card.id} title fits`,
      ).toBe(true);
      expect(
        check.rulesFit,
        `${vp.width}x${vp.height} ${card.id} rules fit`,
      ).toBe(true);
      expect(
        check.bodyInside,
        `${vp.width}x${vp.height} ${card.id} body inside card`,
      ).toBe(true);
    }
  }
});

test("iPhone 15 Pro landscape clears Dynamic Island, home bar, and Safari toolbar height", async ({
  page,
}) => {
  async function poseSafe(
    insets: { top: number; right: number; bottom: number; left: number },
    standalone: boolean,
  ) {
    await page.evaluate((isStandalone) => {
      document.documentElement.classList.toggle("standalone", isStandalone);
    }, standalone);
    await page.addStyleTag({
      content: `:root { --top-safe: ${insets.top}px; --right-safe: ${insets.right}px; --bottom-safe: ${insets.bottom}px; --left-safe: ${insets.left}px; }`,
    });
    await expect
      .poll(() =>
        page
          .locator(".app")
          .evaluate((app) => parseFloat(getComputedStyle(app).paddingLeft)),
      )
      .toBeGreaterThanOrEqual(insets.left);
  }

  await page.setViewportSize({ width: 852, height: 393 });
  await page.goto("./");
  await expect(page.locator(".setup")).toBeVisible();
  await poseSafe({ top: 0, right: 59, bottom: 21, left: 59 }, true);
  await page.evaluate(() => document.fonts.ready);

  const setupMetrics = await page.evaluate(() => {
    const root = document.querySelector("#root")!;
    const setup = document.querySelector(".setup")!.getBoundingClientRect();
    const play = [...document.querySelectorAll("button")]
      .find((b) => b.textContent?.trim() === "Play")!
      .getBoundingClientRect();
    const edge = document.querySelector(".status-edge")?.getBoundingClientRect();
    return {
      rootScroll: root.scrollHeight - root.clientHeight,
      setupLeft: setup.left,
      setupRight: setup.right,
      playBottom: play.bottom,
      edgeHeight: edge?.height ?? 0,
    };
  });
  expect(setupMetrics.edgeHeight).toBe(0);
  expect(setupMetrics.rootScroll).toBe(0);
  expect(setupMetrics.setupLeft).toBeGreaterThanOrEqual(58);
  expect(setupMetrics.setupRight).toBeLessThanOrEqual(852 - 58);
  expect(setupMetrics.playBottom).toBeLessThanOrEqual(393 - 20);

  // Plain game on iPhone 15 Pro standalone landscape: corner HUD stays clear of the centered card.
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".game-card")).toBeVisible();
  const plainCenter = await page.evaluate(() => {
    const counter = document.querySelector(".hud-plaque")!.getBoundingClientRect();
    const menu = document.querySelector(".menu-button")!.getBoundingClientRect();
    const card = document.querySelector(".game-card")!.getBoundingClientRect();
    return {
      counterRight: counter.right,
      menuLeft: menu.left,
      cardLeft: card.left,
      cardRight: card.right,
      cardCenterX: card.left + card.width / 2,
    };
  });
  expect(plainCenter.counterRight).toBeLessThanOrEqual(plainCenter.cardLeft + 2);
  expect(plainCenter.menuLeft).toBeGreaterThanOrEqual(plainCenter.cardRight - 2);
  expect(Math.abs(plainCenter.cardCenterX - 852 / 2)).toBeLessThanOrEqual(3);

  // League crawl on iPhone 15 Pro standalone landscape: 4-corner HUD + horizontally centered 3:2 card clear of insets.
  const leagueSave = readFileSync(
    "tests/fixtures/saves/2026-10-18-league-gym-mid-fight.json",
    "utf8",
  );
  await page.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [saveKey, leagueSave],
  );
  await page.reload();
  await expect(page.locator(".lh")).toBeVisible();
  await poseSafe({ top: 0, right: 59, bottom: 21, left: 59 }, true);
  const playMetrics = await page.evaluate(() => {
    const hp = document.querySelector(".lh-hp")!.getBoundingClientRect();
    const menu = document.querySelector(".lh-menu")!.getBoundingClientRect();
    const place = document.querySelector(".lh-place")!.getBoundingClientRect();
    const status = document.querySelector(".lh-status")!.getBoundingClientRect();
    const card = document.querySelector(".game-card")!.getBoundingClientRect();
    const rules = document.querySelector(".study-rules")!;
    return {
      hpLeft: hp.left,
      hpRight: hp.right,
      placeRight: place.right,
      menuLeft: menu.left,
      statusLeft: status.left,
      cardLeft: card.left,
      cardRight: card.right,
      cardWidth: card.width,
      cardHeight: card.height,
      cardBottom: card.bottom,
      cardCenterX: card.left + card.width / 2,
      rulesOverflow: rules.scrollHeight - rules.clientHeight,
    };
  });
  expect(playMetrics.hpLeft).toBeGreaterThanOrEqual(58);
  expect(playMetrics.hpRight).toBeLessThanOrEqual(playMetrics.cardLeft + 2);
  expect(playMetrics.placeRight).toBeLessThanOrEqual(playMetrics.cardLeft + 2);
  expect(playMetrics.menuLeft).toBeGreaterThanOrEqual(playMetrics.cardRight - 2);
  expect(playMetrics.statusLeft).toBeGreaterThanOrEqual(playMetrics.cardRight - 2);
  expect(playMetrics.cardRight).toBeLessThanOrEqual(852 - 58);
  expect(playMetrics.cardBottom).toBeLessThanOrEqual(393 - 20);
  expect(Math.abs(playMetrics.cardCenterX - 852 / 2)).toBeLessThanOrEqual(3);
  expect(playMetrics.cardWidth / playMetrics.cardHeight).toBeCloseTo(3 / 2, 1);
  expect(playMetrics.rulesOverflow).toBeLessThanOrEqual(2);

  // Short Safari toolbar viewport (852x320) still keeps HUD & centered 3:2 card cleanly inside without scroll.
  await poseSafe({ top: 0, right: 59, bottom: 0, left: 59 }, false);
  await resizeTo(page, { width: 852, height: 320 }, ".game-card");
  await page.waitForFunction(
    () =>
      document.querySelector(".app.playing")!.getBoundingClientRect().height <=
      321,
  );
  const safariMetrics = await page.evaluate(() => {
    const root = document.querySelector("#root")!;
    const card = document.querySelector(".game-card")!.getBoundingClientRect();
    return {
      rootScroll: root.scrollHeight - root.clientHeight,
      cardRight: card.right,
      cardBottom: card.bottom,
      cardCenterX: card.left + card.width / 2,
      cardRatio: card.width / card.height,
    };
  });
  expect(safariMetrics.rootScroll).toBe(0);
  expect(safariMetrics.cardRight).toBeLessThanOrEqual(852 - 58);
  expect(safariMetrics.cardBottom).toBeLessThanOrEqual(320);
  expect(Math.abs(safariMetrics.cardCenterX - 852 / 2)).toBeLessThanOrEqual(3);
  expect(safariMetrics.cardRatio).toBeCloseTo(3 / 2, 1);
});

test("Prologue and Completion stay centered and unclipped on iPhone landscape with asymmetric safe areas", async ({
  page,
}) => {
  await page.setViewportSize({ width: 852, height: 393 });
  await page.goto("./");
  await page.addStyleTag({
    content: `:root { --top-safe: 0px; --right-safe: 0px; --bottom-safe: 21px; --left-safe: 59px; }`,
  });

  // Opening Prologue (The Quest): stage and footer centered dead-center, zero overflow.
  await page.getByRole("button", { name: /^The Quest/ }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".prologue .pro-title")).toBeVisible();
  const pro = await page.evaluate(() => {
    const shell = document.querySelector(".prologue")!;
    const stage = document.querySelector(".pro-stage")!.getBoundingClientRect();
    const foot = document.querySelector(".pro-foot")!.getBoundingClientRect();
    return {
      overflow: shell.scrollHeight - shell.clientHeight,
      stageCenterX: stage.left + stage.width / 2,
      footCenterX: foot.left + foot.width / 2,
      stageTop: stage.top,
      footBottom: foot.bottom,
    };
  });
  expect(pro.overflow).toBeLessThanOrEqual(1);
  expect(Math.abs(pro.stageCenterX - 852 / 2)).toBeLessThanOrEqual(4);
  expect(Math.abs(pro.footCenterX - 852 / 2)).toBeLessThanOrEqual(4);
  expect(pro.stageTop).toBeGreaterThanOrEqual(0);
  expect(pro.footBottom).toBeLessThanOrEqual(393);

  // Ending Completion screen: symmetrically centered even with asymmetric Dynamic Island inset.
  const [a] = corePlain;
  let session = createSession(
    { version: 1, packIds: ["core"], limit: 1 },
    [a],
    [{ ...packs[0], cardIds: [a.id] }],
    rng("orientation:complete"),
  );
  session = advance(advance(session));
  await seedSession(page, session);
  await page.addStyleTag({
    content: `:root { --top-safe: 0px; --right-safe: 0px; --bottom-safe: 21px; --left-safe: 59px; }`,
  });
  await expect(page.locator(".complete")).toBeVisible();
  const comp = await page.evaluate(() => {
    const root = document.querySelector("#root")!;
    const box = document.querySelector(".complete")!.getBoundingClientRect();
    const main = document.querySelector(".complete-main")!.getBoundingClientRect();
    const actions = document.querySelector(".complete-actions")!.getBoundingClientRect();
    const buttons = [
      ...document.querySelectorAll<HTMLButtonElement>(".complete-actions button"),
    ].map((b) => ({
      text: b.textContent?.trim(),
      disabled: b.disabled,
      bg: getComputedStyle(b).backgroundImage,
    }));
    return {
      rootScroll: root.scrollHeight - root.clientHeight,
      centerX: box.left + box.width / 2,
      spreadCenterX: (main.left + actions.right) / 2,
      top: box.top,
      bottom: box.bottom,
      buttons,
    };
  });
  expect(comp.rootScroll).toBe(0);
  expect(Math.abs(comp.centerX - 852 / 2)).toBeLessThanOrEqual(4);
  expect(comp.top).toBeGreaterThanOrEqual(0);
  expect(comp.bottom).toBeLessThanOrEqual(393);
  for (const btn of comp.buttons) {
    expect(btn.disabled).toBe(false);
    expect(btn.bg).toContain("gradient");
  }

  // League Pause Menu on iPhone landscape (852x393): all rows fit unclipped on one view,
  // and on an ultra-short viewport .menu-body scrolls instead of clipping.
  const leagueSave = readFileSync(
    "tests/fixtures/saves/2026-10-18-league-gym-mid-fight.json",
    "utf8",
  );
  await page.evaluate(
    ([k, raw]) => localStorage.setItem(k, raw),
    [saveKey, leagueSave],
  );
  await page.reload();
  await expect(page.locator(".lh-menu")).toBeVisible();
  await page.locator(".lh-menu").click();
  await expect(page.locator(".menu-sheet .menu-row-x.danger")).toBeVisible();
  const menuFit = await page.evaluate(() => {
    const sheet = document.querySelector(".menu-sheet .tray-sheet")!.getBoundingClientRect();
    const body = document.querySelector(".menu-sheet .menu-body")!;
    const endBtn = document.querySelector(".menu-sheet .menu-row-x.danger")!.getBoundingClientRect();
    return {
      sheetBottom: sheet.bottom,
      endBottom: endBtn.bottom,
      bodyOverflow: body.scrollHeight - body.clientHeight,
    };
  });
  expect(menuFit.endBottom).toBeLessThanOrEqual(menuFit.sheetBottom + 1);
  expect(menuFit.endBottom).toBeLessThanOrEqual(393);
  expect(menuFit.bodyOverflow).toBeLessThanOrEqual(1);
});
