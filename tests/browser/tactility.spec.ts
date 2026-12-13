import { test, expect, rng, seed, saved, withMotion } from "./support";
import { createSession } from "../../src/game/engine";
import { cards, packs } from "../../src/content/catalog";

const core = packs.find((p) => p.id === "core")!;
const plainCard = cards.find(
  (c) => !c.dice && !c.timer && !c.secret && core.cardIds.includes(c.id),
)!;
const diceCard = cards.find(
  (c) =>
    !!c.dice &&
    !c.dice.choice &&
    !c.timer &&
    !c.secret &&
    core.cardIds.includes(c.id),
)!;

test("physical deck stack thins as a Standard game reaches its last card", async ({
  page,
}) => {
  const s = createSession(
    { version: 1, packIds: ["core"], limit: 50 },
    cards,
    packs,
    rng("tactility deck depth"),
  );
  await seed(page, { ...s, phase: "revealed" });
  await expect(page.locator(".card-stage")).toHaveAttribute(
    "data-deck",
    "full",
  );

  // Last card of a 50-card run: deck stack vanishes so the card sits alone.
  await seed(page, {
    ...s,
    position: 49,
    discarded: 49,
    previousId: s.order[48],
    phase: "revealed",
  });
  await expect(page.locator(".card-stage")).toHaveAttribute(
    "data-deck",
    "last",
  );
  const underOpacity = await page
    .locator(".deck-under")
    .evaluate((el) => getComputedStyle(el).opacity);
  expect(Number(underOpacity)).toBe(0);
});

test("horizontal flick discards a dismissible face-up card", async ({
  page,
}) => {
  await withMotion(page);
  const s = createSession(
    { version: 1, packIds: ["core"], limit: 5 },
    [plainCard, diceCard],
    [{ ...core, cardIds: [plainCard.id, diceCard.id], lastCall: undefined }],
    rng("tactility flick"),
  );
  s.order = [plainCard.id, diceCard.id];
  s.phase = "revealed";
  await seed(page, s);

  const card = page.locator(".game-card");
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  const startX = box.x + box.width * 0.3;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX + 120, y, { steps: 6 });
  await page.mouse.up();

  await expect.poll(async () => (await saved(page)).discarded).toBe(1);
});

test("horizontal flick never discards an unrolled dice card", async ({
  page,
}) => {
  await withMotion(page);
  const s = createSession(
    { version: 1, packIds: ["core"], limit: 5 },
    [diceCard, plainCard],
    [{ ...core, cardIds: [diceCard.id, plainCard.id], lastCall: undefined }],
    rng("tactility dice blocked"),
  );
  s.order = [diceCard.id, plainCard.id];
  s.phase = "revealed";
  await seed(page, s);

  const card = page.locator(".game-card");
  await expect(card).toBeVisible();
  const box = (await card.boundingBox())!;
  const startX = box.x + box.width * 0.3;
  const y = box.y + box.height * 0.5;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX + 120, y, { steps: 6 });
  await page.mouse.up();

  // Still on card 0 and never rolled or discarded by the drag.
  const after = await saved(page);
  expect(after.discarded).toBe(0);
  expect(after.roll).toBeNull();
});
