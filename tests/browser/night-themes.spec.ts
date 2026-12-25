import { test, expect } from "./support";

test("picking a Night or Seasonal Theme previews its table live and matches card back and front into play", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Auto deck/i }).click();
  const dialog = page.getByRole("dialog", { name: "Table and deck" });
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Speakeasy" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "speakeasy");

  await dialog.getByRole("button", { name: "Autumn" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "autumn");

  await dialog.getByRole("button", { name: "VIP" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "vip");

  await dialog.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Play", exact: true }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "vip");
  await expect(page.locator(".card-back")).toBeVisible();
  const backBg = await page
    .locator(".card-back")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(backBg).toContain("card-back-vip.webp");

  // Flipping the card reveals the matching VIP painted front (not Tavern teal).
  await page.getByRole("button", { name: "Reveal card" }).click();
  await expect(page.locator(".card-stage")).not.toHaveClass(/flip/);
  const frontBg = await page
    .locator(".study-face")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(frontBg).toContain("vip-front");

  // Reloading keeps the exact same theme and matched front on the resumed game.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-table", "vip");
  const reloadedFront = await page
    .locator(".study-face")
    .evaluate((el) => getComputedStyle(el).backgroundImage);
  expect(reloadedFront).toContain("vip-front");
});

test("each mode has its own exclusive Theme Studio and saves its theme independently", async ({
  page,
}) => {
  await page.goto("./");

  // 1. Pick Spring in Standard mode.
  await page.getByRole("button", { name: /Auto deck/i }).click();
  const stdDialog = page.getByRole("dialog", { name: "Table and deck" });
  await stdDialog.getByRole("button", { name: "Spring" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "spring");
  await stdDialog.getByRole("button", { name: "Done" }).click();

  // 2. Switch to The Quest -> exclusive Quest Theme Studio (3 themes + Auto).
  await page.getByRole("button", { name: /The Quest/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "dragonhold");
  await page.getByRole("button", { name: /Auto deck/i }).click();
  const questDialog = page.getByRole("dialog", { name: "Quest theme" });
  await expect(questDialog).toBeVisible();
  await expect(questDialog.getByRole("button", { name: "Spring" })).toHaveCount(0);
  await questDialog.getByRole("button", { name: "Arcane Sanctum" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "arcane-sanctum",
  );
  await questDialog.getByRole("button", { name: "Done" }).click();

  // 3. Switch to Pokémon League -> exclusive League Theme Studio.
  await page.getByRole("button", { name: /Pokémon League/i }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "ancient-temple",
  );
  await page.getByRole("button", { name: /Auto deck/i }).click();
  const leagueDialog = page.getByRole("dialog", { name: "League theme" });
  await expect(leagueDialog).toBeVisible();
  await expect(
    leagueDialog.getByRole("button", { name: "Arcane Sanctum" }),
  ).toHaveCount(0);
  await leagueDialog.getByRole("button", { name: "Shadow Syndicate" }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "shadow-syndicate",
  );
  await leagueDialog.getByRole("button", { name: "Done" }).click();

  // 4. Switching back to Standard & The Quest preserves every mode's chosen theme.
  await page.getByRole("button", { name: /Standard/i }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "spring");
  await page.getByRole("button", { name: /The Quest/i }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "arcane-sanctum",
  );
  await page.getByRole("button", { name: /Pokémon League/i }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "shadow-syndicate",
  );

  // 5. Reloading preserves the selected mode & theme.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute(
    "data-table",
    "shadow-syndicate",
  );
});
