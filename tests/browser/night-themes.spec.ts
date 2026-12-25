import { test, expect } from "./support";

test("picking a Night Theme previews its table live and matches card back and front into play", async ({
  page,
}) => {
  await page.goto("./");
  await page.getByRole("button", { name: /Auto deck/i }).click();
  const dialog = page.getByRole("dialog", { name: "Table and deck" });
  await expect(dialog).toBeVisible();

  await dialog.getByRole("button", { name: "Speakeasy" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-table", "speakeasy");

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
