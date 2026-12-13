import { test, expect } from "./support";
import { encodeSharedPack, type CustomPack } from "./custom-pack-helper";

test("create a House Rules deck, play its card, and render a scannable QR code", async ({
  page,
}) => {
  await page.goto("");
  await page.getByRole("button", { name: /Choose packs/ }).click();
  await page.getByRole("button", { name: /House Rules decks/ }).click();
  await page.getByRole("button", { name: "New House Deck" }).click();

  await page.getByLabel("Deck name").fill("Cabin Crew");
  await page.getByLabel("Card title").fill("Spencer Tax");
  await page.getByLabel("Rule").fill("Everyone wearing a hat takes 2.");
  await page.getByRole("button", { name: "Add card" }).click();

  await page.getByLabel("Card title").fill("Lucky Coin");
  await page.getByLabel("Rule").fill("Flip for drinks.");
  await page.getByRole("button", { name: "Coin", exact: true }).click();
  await page.getByRole("button", { name: "Add card" }).click();

  await page.getByRole("button", { name: "Save deck" }).click();
  await expect(page.getByText("Cabin Crew")).toBeVisible();

  // Open QR share view and confirm SVG QR renders with modules.
  await page.getByRole("button", { name: "QR" }).click();
  const qr = page.locator("svg.house-qr");
  await expect(qr).toBeVisible();
  const pathLen = await qr
    .locator("path")
    .evaluate((el) => (el.getAttribute("d") ?? "").length);
  expect(pathLen).toBeGreaterThan(200);

  await page.getByRole("button", { name: "Back" }).click();
  await page.getByRole("button", { name: "Done" }).click();

  // Deselect Core so only our House Rules deck is dealt.
  await page.getByRole("button", { name: /Choose packs/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: /Core/ }).click();
  await page.getByRole("button", { name: "Done" }).click();

  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator(".game-card")).toBeVisible();
  await page.locator(".game-card").click();
  await expect(page.locator(".card-front h2")).toHaveText(
    /Spencer Tax|Lucky Coin/,
  );

  // Reloading keeps the custom-deck game alive from its saved snapshot.
  await page.reload();
  await expect(page.locator(".card-front h2")).toHaveText(
    /Spencer Tax|Lucky Coin/,
  );
});

test("opening a #import= link previews and imports a shared House Rules deck", async ({
  page,
}) => {
  const shared: CustomPack = {
    version: 1,
    id: "house-beach-trip",
    title: "Beach Trip",
    cards: [
      {
        id: "sunscreen",
        title: "Sunscreen Check",
        rules: "Most sunburned player drinks 2.",
        kind: "plain",
      },
      {
        id: "secret-vote",
        title: "Beach Secret",
        rules: "Read alone, then point.",
        kind: "secret",
        secret: "Who forgot their towel?",
      },
    ],
  };
  const payload = await encodeSharedPack(shared);
  await page.goto(`#import=${payload}`);

  await expect(
    page.getByRole("heading", { name: "House Deck Shared" }),
  ).toBeVisible();
  await expect(page.getByText("Beach Trip")).toBeVisible();
  await expect(page.getByText("Sunscreen Check")).toBeVisible();

  await page.getByRole("button", { name: "Add deck" }).click();
  await expect(
    page.getByRole("heading", { name: "House Deck Shared" }),
  ).toBeHidden();

  // Hash is cleaned up and deck is now saved & selectable in Card packs.
  expect(new URL(page.url()).hash).toBe("");
  await page.getByRole("button", { name: /Choose packs/ }).click();
  await expect(
    page.getByRole("dialog").getByRole("button", { name: /Beach Trip/ }),
  ).toBeVisible();
});
