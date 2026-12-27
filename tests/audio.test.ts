import { describe, expect, it, beforeEach } from "vitest";
import {
  isMuted,
  playSfx,
  resolveSurface,
  setMuted,
  unlockAudio,
} from "../src/presentation/audio";
import {
  detectDiceImpacts,
  type SimplePose,
} from "../src/presentation/dice/trajectory";
import {
  chooseLength,
  chooseQuest,
  defaults,
  loadPreferences,
  save,
  SETTINGS_KEY,
} from "../src/app/persistence";

describe("procedural audio & surface mapping", () => {
  beforeEach(() => {
    setMuted(false);
  });

  it("maps every tabletop theme to its acoustic surface material", () => {
    expect(resolveSurface("tavern")).toBe("wood");
    expect(resolveSurface("cabin")).toBe("wood");
    expect(resolveSurface("dragonhold")).toBe("wood");
    expect(resolveSurface("speakeasy")).toBe("felt");
    expect(resolveSurface("vip")).toBe("felt");
    expect(resolveSurface("spring")).toBe("felt");
    expect(resolveSurface("arcane-sanctum")).toBe("stone");
    expect(resolveSurface("gilded-crusade")).toBe("stone");
    expect(resolveSurface("championship-gold")).toBe("stone");
    expect(resolveSurface("winter")).toBe("ice");
    expect(resolveSurface("observatory")).toBe("ice");
    expect(resolveSurface("summer")).toBe("sand");
    expect(resolveSurface("shadow-syndicate")).toBe("metal");
    expect(resolveSurface(null)).toBe("wood");
  });

  it("handles mute state and safe no-ops when Web Audio is unavailable", () => {
    expect(isMuted()).toBe(false);
    expect(() => unlockAudio()).not.toThrow();
    expect(() => playSfx({ kind: "flip" })).not.toThrow();
    setMuted(true);
    expect(isMuted()).toBe(true);
    expect(() => playSfx({ kind: "deal" })).not.toThrow();
    setMuted(false);
  });
});

describe("detectDiceImpacts", () => {
  const pose = (x: number, y: number, z: number): SimplePose => ({
    position: { x, y, z },
  });

  it("detects a floor bounce when vz reverses sharply near the table", () => {
    const frames: SimplePose[][] = [
      [pose(0, 0, 50)],
      [pose(0, 0, 38)], // vz = -12
      [pose(0, 0, 44)], // vz = +6 -> dvz = +18
      [pose(0, 0, 48)],
    ];
    const hits = detectDiceImpacts(frames);
    expect(hits).toHaveLength(1);
    expect(hits[0].hit).toBe("table");
    expect(hits[0].frame).toBe(1);
    expect(hits[0].energy).toBeGreaterThan(0.5);
  });

  it("detects a wall rebound when horizontal velocity flips sharply", () => {
    const frames: SimplePose[][] = [
      [pose(180, 0, 40)],
      [pose(194, 0, 40)], // vx = +14
      [pose(184, 0, 40)], // vx = -10 -> dvx = -24
      [pose(174, 0, 40)],
    ];
    const hits = detectDiceImpacts(frames);
    expect(hits).toHaveLength(1);
    expect(hits[0].hit).toBe("wall");
    expect(hits[0].frame).toBe(1);
  });

  it("detects a die-to-die clack when two nearby dice exchange momentum", () => {
    const frames: SimplePose[][] = [
      [pose(-30, 0, 40), pose(30, 0, 40)],
      [pose(-18, 0, 40), pose(18, 0, 40)], // distance = 36 (<130)
      [pose(-14, 2, 40), pose(14, -2, 40)], // impulse without wall sign flip
      [pose(-10, 4, 40), pose(10, -4, 40)],
    ];
    const hits = detectDiceImpacts(frames);
    expect(hits.some((h) => h.hit === "die")).toBe(true);
  });
});

describe("Preferences.muted persistence", () => {
  beforeEach(() => {
    const store = new Map<string, string>();
    Object.defineProperty(globalThis, "localStorage", {
      value: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
      configurable: true,
    });
  });

  it("omits muted when unmuted and preserves muted: true across mode switches", () => {
    save(SETTINGS_KEY, defaults);
    expect(loadPreferences()).toEqual(defaults);
    expect("muted" in loadPreferences()).toBe(false);

    const mutedPrefs = { ...defaults, muted: true as const };
    save(SETTINGS_KEY, mutedPrefs);
    expect(loadPreferences().muted).toBe(true);
    expect(chooseLength(mutedPrefs, "infinite").muted).toBe(true);
    expect(chooseQuest(mutedPrefs, "dungeon").muted).toBe(true);
  });
});
