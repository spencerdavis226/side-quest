import { describe, expect, it, vi } from "vitest";
import {
  NIGHT_THEMES,
  isNightThemeChoice,
  resolveNightTheme,
} from "../src/presentation/night-themes";
import { contrast, diceColors } from "../src/presentation/dice/palette";
import { createSession } from "../src/game/engine";
import { cards, packs } from "../src/content/catalog";
import {
  chooseLength,
  chooseQuest,
  defaults,
  loadPreferences,
  SETTINGS_KEY,
} from "../src/app/persistence";

const corePack = packs.find((p) => p.id === "core")!;
const coreCards = cards.filter((c) => corePack.cardIds.includes(c.id));

function seeded(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

describe("Night Themes (Phase 6)", () => {
  it("validates theme choices and preserves them across mode switches", () => {
    expect(isNightThemeChoice("auto")).toBe(true);
    expect(isNightThemeChoice("speakeasy")).toBe(true);
    expect(isNightThemeChoice("bogus")).toBe(false);

    const vipPrefs = { ...defaults, theme: "vip" as const };
    expect(chooseLength(vipPrefs, "infinite").theme).toBe("vip");
    expect(chooseQuest(vipPrefs, "dungeon").theme).toBe("vip");

    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(vipPrefs));
      expect(loadPreferences().theme).toBe("vip");

      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ...defaults, theme: "unknown" }),
      );
      expect(loadPreferences().theme).toBeUndefined();
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it("rotates themes automatically across distinct games while staying stable for the same game", () => {
    const seen = new Set<string>();
    for (let i = 1; i <= 40; i++) {
      const session = createSession(
        { version: 1, packIds: ["core"], limit: 50 },
        coreCards,
        packs,
        seeded(i * 97 + 13),
      );
      const first = resolveNightTheme("auto", session);
      const reload = resolveNightTheme("auto", { ...session });
      expect(reload.id).toBe(first.id);
      seen.add(first.id);
    }
    expect(seen.size).toBe(NIGHT_THEMES.length);
  });

  it("honors explicit theme selection and ensures >= 4.5:1 3D dice contrast", () => {
    for (const theme of NIGHT_THEMES) {
      expect(resolveNightTheme(theme.id, null).id).toBe(theme.id);
      const skin = diceColors(theme.dice);
      expect(contrast(skin.ink, skin.body[1])).toBeGreaterThanOrEqual(4.5);
    }
  });
});
