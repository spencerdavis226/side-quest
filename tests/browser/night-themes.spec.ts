import { test, expect } from "./support";

test("picking a Night Theme previews its table live and carries it into play", async ({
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

  // Reloading keeps the exact same theme on the resumed game.
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-table", "vip");
});
