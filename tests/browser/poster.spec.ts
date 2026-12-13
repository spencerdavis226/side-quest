import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test, expect, seed } from "./support";

function loadFixture(name: string) {
  return JSON.parse(
    readFileSync(resolve("tests/fixtures/saves", name), "utf8"),
  );
}

async function interceptShare(page: import("@playwright/test").Page) {
  await page.addInitScript(() => {
    const win = window as unknown as {
      __sharedPosters?: { name: string; type: string; size: number }[];
    };
    win.__sharedPosters = [];
    Object.defineProperty(navigator, "canShare", {
      configurable: true,
      value: (data?: ShareData) => !!data?.files?.length,
    });
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: async (data?: ShareData) => {
        for (const f of data?.files ?? []) {
          win.__sharedPosters!.push({
            name: f.name,
            type: f.type,
            size: f.size,
          });
        }
      },
    });
  });
}

test("Plain Party completion renders and shares a PNG Run Poster", async ({
  page,
}) => {
  await interceptShare(page);
  await seed(page, loadFixture("2026-11-23-standard-last-call-complete.json"));

  const btn = page.getByRole("button", { name: "Share poster" });
  await expect(btn).toBeVisible();
  await btn.click();

  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __sharedPosters?: { name: string; type: string; size: number }[];
            }
          ).__sharedPosters ?? [],
      ),
    )
    .toEqual([
      expect.objectContaining({
        name: "side-quest-night.png",
        type: "image/png",
      }),
    ]);
  const size = await page.evaluate(
    () =>
      (
        window as unknown as {
          __sharedPosters?: { size: number }[];
        }
      ).__sharedPosters?.[0]?.size ?? 0,
  );
  expect(size).toBeGreaterThan(20_000);
});

test("Pokémon League Hall of Fame completion renders and shares a PNG Run Poster", async ({
  page,
}) => {
  await interceptShare(page);
  await seed(page, loadFixture("2026-10-18-league-hall-of-fame.json"));

  const btn = page.getByRole("button", { name: "Share poster" });
  await expect(btn).toBeVisible();
  await btn.click();

  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __sharedPosters?: { name: string; type: string; size: number }[];
            }
          ).__sharedPosters ?? [],
      ),
    )
    .toEqual([
      expect.objectContaining({
        name: "side-quest-hall-of-fame.png",
        type: "image/png",
      }),
    ]);
  const size = await page.evaluate(
    () =>
      (
        window as unknown as {
          __sharedPosters?: { size: number }[];
        }
      ).__sharedPosters?.[0]?.size ?? 0,
  );
  expect(size).toBeGreaterThan(20_000);
});

test("The Quest completion renders and shares a PNG Run Poster", async ({
  page,
}) => {
  await interceptShare(page);
  await seed(page, loadFixture("2026-11-14-realms-ballad-won.json"));

  const btn = page.getByRole("button", { name: "Share poster" });
  await expect(btn).toBeVisible();
  await btn.click();

  await expect
    .poll(async () =>
      page.evaluate(
        () =>
          (
            window as unknown as {
              __sharedPosters?: { name: string; type: string; size: number }[];
            }
          ).__sharedPosters ?? [],
      ),
    )
    .toEqual([
      expect.objectContaining({
        name: "side-quest-ballad.png",
        type: "image/png",
      }),
    ]);
  const size = await page.evaluate(
    () =>
      (
        window as unknown as {
          __sharedPosters?: { size: number }[];
        }
      ).__sharedPosters?.[0]?.size ?? 0,
  );
  expect(size).toBeGreaterThan(20_000);
});
