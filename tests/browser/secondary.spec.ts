import { type Page } from "@playwright/test";
import { test, expect, seed as seedSession, rng } from "./support";
import { createSession } from "../../src/game/engine";
import { cards, packs } from "../../src/content/catalog";
const key = "side-quest.session.v1";
const diceCard = cards.find((c) => c.dice)!;
async function seedDice(page: Page) {
  const session = createSession(
    { version: 1, packIds: ["core"], limit: 1 },
    [diceCard],
    [{ ...packs[0], cardIds: [diceCard.id] }],
    rng("secondary:8"),
  );
  session.phase = "revealed";
  await seedSession(page, session);
}
test("unselected packs stay readable and selection is unambiguous", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Choose packs" }).click();
  const dialog = page.getByRole("dialog");
  const core = dialog.getByRole("button", { name: /The Core deck/ });
  const other = dialog.getByRole("button", { name: "VIP night", exact: true });
  await expect(core).toHaveAttribute("aria-pressed", "true");
  const unselected = await other.evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      opacity: Number(style.opacity),
      filter: style.filter,
      mark: el.querySelector(".checkbox")!.textContent,
    };
  });
  // An available-but-unselected pack must not look disabled.
  expect(unselected.opacity).toBe(1);
  expect(unselected.filter).toBe("none");
  expect(unselected.mark).toBe("+");
  // The pack's own mark leads the tile; there is no shared tankard art.
  expect(
    await other.evaluate(
      (el) =>
        el.firstElementChild!.classList.contains("pack-logo") &&
        !el.querySelector("img, .pack-art"),
    ),
  ).toBe(true);
  await other.click();
  await expect(other).toHaveAttribute("aria-pressed", "true");
  await expect(other.locator(".checkbox")).toHaveText("✓");
  // Core is an ordinary opt-in pack now, too.
  await core.click();
  await expect(core).toHaveAttribute("aria-pressed", "false");
  await expect(dialog).not.toContainText("Always included");
});
test("the pack dialog carries no prose and closes on a tap outside it", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Choose packs" }).click();
  const dialog = page.getByRole("dialog");
  for (const name of ["VIP night", "Pokémon night"])
    await dialog.getByRole("button", { name, exact: true }).click();
  await expect(dialog.locator("p")).toHaveCount(0);
  // A tap on the panel's own frame is inside it and must not dismiss.
  const box = (await dialog.boundingBox())!;
  await page.mouse.click(box.x + 6, box.y + box.height / 2);
  await expect(dialog).toBeVisible();
  await page.mouse.click(box.x + box.width / 2, box.y / 2);
  await expect(dialog).toHaveCount(0);
});
test("the pack count stays readable with every pack selected", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.getByRole("button", { name: "Choose packs" }).click();
  const dialog = page.getByRole("dialog");
  for (const name of [
    "VIP night",
    "Pokémon night",
    "Most Likely To",
    "Secrets & surprises",
  ]) {
    const pack = dialog.getByRole("button", { name, exact: true });
    await pack.click();
    // Each tap toggles its pack and leaves the picker open.
    await expect(pack, name).toHaveAttribute("aria-pressed", "true");
    await expect(dialog, name).toBeVisible();
  }
  await dialog.getByRole("button", { name: "Done" }).click();
  const row = page.locator(".pack-selector");
  await expect(row.locator(".pack-logo")).toHaveCount(5);
  // Core and the four packs picked, read from the catalog (a hard-coded 925
  // went stale when the 2026-11-25 review retired 3 cards). Last Call
  // closers and callbacks are not deck cards, so they are not counted.
  const total = ["core", "vip", "pokemon", "likely", "secrets"]
    .map((id) => packs.find((p) => p.id === id)!.cardIds.length)
    .reduce((a, b) => a + b);
  await expect(row).toHaveAttribute(
    "aria-label",
    new RegExp(`${total} cards$`),
  );
  expect(
    await row.evaluate((el) => {
      const box = el.getBoundingClientRect();
      const logos = [...el.querySelectorAll(".pack-logo")];
      return (
        el.scrollWidth <= el.clientWidth + 1 &&
        logos.every((logo) => logo.getBoundingClientRect().right <= box.right + 1)
      );
    }),
  ).toBe(true);
  await row.screenshot({ path: test.info().outputPath("five-packs.png") });
});
test("VIP is a selectable add-on and Core can be deselected", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto("./");
  await page.getByRole("button", { name: "Choose packs" }).click();
  const dialog = page.getByRole("dialog");
  const vip = dialog.getByRole("button", { name: "VIP night", exact: true });
  await expect(vip).toHaveAttribute("aria-pressed", "false");
  expect(
    await dialog.evaluate((dialogEl) => {
      const rect = dialogEl.getBoundingClientRect();
      return rect.left >= 0 && rect.right <= innerWidth;
    }),
  ).toBe(true);
  await vip.click();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".progress")).toBeVisible();
  const session = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    key,
  );
  expect(session.config.packIds).toEqual(["core", "vip"]);
  // Core (the house sheet and Cabin weekend too) and VIP night, plus the one
  // Last Call card a Standard game ends on. Read from the catalog: a
  // hard-coded 374 went stale when the 2026-11-25 review retired 3 cards.
  const deck = (id: string) => packs.find((p) => p.id === id)!.cardIds.length;
  expect(session.cards).toHaveLength(deck("core") + deck("vip") + 1);
  expect(
    session.cards.some((card: { id: string }) => card.id === "core.house-091"),
  ).toBe(true);
  expect(
    session.cards.some((card: { id: string }) => card.id === "core.house-106"),
  ).toBe(false);
});
test("the card is the only dice control and keeps a generous target", async ({
  page,
}) => {
  await seedDice(page);
  await expect(page.locator(".roll-cta")).toHaveCount(0);
  const card = page.locator(".game-card");
  await expect(card).toHaveAccessibleName(/^Roll /);
  const box = await card.boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
});
test("dialog copy sits on a quiet panel surface", async ({ page }) => {
  await page.goto("./");
  await page.getByRole("button", { name: "Add to Home Screen help" }).click();
  await page.locator("dialog[open]").waitFor();
  const surface = await page.locator("dialog[open]").evaluate((el) => {
    const style = getComputedStyle(el);
    return {
      borderWidth: parseFloat(style.borderTopWidth),
      radius: parseFloat(style.borderRadius),
      background: style.backgroundImage,
    };
  });
  expect(surface.borderWidth).toBeGreaterThanOrEqual(1);
  expect(surface.radius).toBeGreaterThanOrEqual(12);
  // The panel interior uses a quiet semantic gradient rather than retired chrome art.
  expect(surface.background).toContain("linear-gradient");
  expect(surface.background).not.toContain("panel.webp");
});
test("leaving a quest mode takes its pack back out of the deck", async ({
  page,
}) => {
  await page.goto("./");
  for (const mode of [/^The Quest/, /^Pokémon League/]) {
    await page.getByRole("button", { name: mode }).click();
    await page.getByRole("button", { name: /^Standard/ }).click();
  }
  // A quest mode picked and left before a reload is remembered as left.
  await page.reload();
  await expect(page.getByRole("button", { name: /^Standard/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".progress")).toBeVisible();
  const session = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)!),
    key,
  );
  expect(session.config.packIds).toEqual(["core"]);
  // The deck and its Last Call card (2026-11-23).
  expect(session.cards).toHaveLength(packs[0].cardIds.length + 1);
});
test("a quest mode chosen before a reload is still chosen", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: /^The Quest/ }).click();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /^The Quest/ }),
  ).toHaveAttribute("aria-pressed", "true");
});
