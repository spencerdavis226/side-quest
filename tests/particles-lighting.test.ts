import { describe, expect, it } from "vitest";
import { curlFlow, rimBokehWeight } from "../src/components/AmbientCanvas";
import {
  burst,
  clearParticles,
  cubicBezierPoint,
  stream,
} from "../src/components/moments/particles";
import {
  clearLights,
  computeTension,
  flashLight,
  flickerFactor,
  getTableTension,
  MAX_DYNAMIC_LIGHTS,
  MAX_PROP_LIGHTS,
  packActiveLights,
  packActiveLightsScreen,
  packPropLights,
  PROP_LIGHT_ANCHORS,
  propLightsFor,
  resolveLampRestDirection,
  setTableTension,
  subscribeFlashPulse,
  themeLightFor,
  type FlashPulse,
} from "../src/presentation/lighting";
import { NIGHT_THEME_IDS } from "../src/presentation/night-themes";
import {
  LEAGUE_THEME_IDS,
  QUEST_THEME_IDS,
} from "../src/presentation/mode-themes";
import { resolveTheme3DPalette } from "../src/presentation/stage/env3d";
import { resolveCardAura } from "../src/presentation/card-aura-fx";
import type { CardDefinition, SessionState } from "../src/game/types";

describe("Phase 1 bloom particle & foreground bokeh math", () => {
  it("keeps curlFlow finite, bounded, and smoothly varying over space and time", () => {
    const [fx0, fy0] = curlFlow(240, 420, 0);
    const [fx1, fy1] = curlFlow(240, 420, 1.5);
    const [fx2, fy2] = curlFlow(520, 180, 1.5);
    for (const v of [fx0, fy0, fx1, fy1, fx2, fy2]) {
      expect(Number.isFinite(v)).toBe(true);
      expect(Math.abs(v)).toBeLessThanOrEqual(2.5);
    }
    expect(fx0).not.toBe(fx1);
    expect(fy1).not.toBe(fy2);
  });

  it("masks foreground bokeh strictly to zero over the central card-reading zone", () => {
    expect(rimBokehWeight(195, 422, 390, 844)).toBe(0);
    expect(rimBokehWeight(195, 360, 390, 844)).toBe(0);
    expect(rimBokehWeight(8, 12, 390, 844)).toBe(1);
    expect(rimBokehWeight(382, 830, 390, 844)).toBe(1);
    expect(rimBokehWeight(426, 196, 852, 393)).toBe(0);
    expect(rimBokehWeight(12, 20, 852, 393)).toBe(1);
    // Card-rect-aware masking strictly protects the exact measured card bounds.
    const card = { left: 40, top: 180, width: 310, height: 465 };
    expect(rimBokehWeight(195, 412, 390, 844, card)).toBe(0);
    expect(rimBokehWeight(45, 190, 390, 844, card)).toBe(0);
    expect(rimBokehWeight(195, 40, 390, 844, card)).toBe(1);
    expect(rimBokehWeight(195, 760, 390, 844, card)).toBe(1);
  });

  it("evaluates cubic Bézier homing streams accurately at endpoints and midpoint", () => {
    const [sx, sy] = cubicBezierPoint(0, 10, 20, 40, 80, 90, 120, 200, 300);
    const [ex, ey] = cubicBezierPoint(1, 10, 20, 40, 80, 90, 120, 200, 300);
    const [mx, my] = cubicBezierPoint(0.5, 10, 20, 40, 80, 90, 120, 200, 300);
    expect(sx).toBeCloseTo(10, 5);
    expect(sy).toBeCloseTo(20, 5);
    expect(ex).toBeCloseTo(200, 5);
    expect(ey).toBeCloseTo(300, 5);
    expect(mx).toBeGreaterThan(10);
    expect(mx).toBeLessThan(200);
    expect(my).toBeGreaterThan(20);
    expect(my).toBeLessThan(300);
  });

  it("handles new burst presets, under-card layer, and homing streams safely in headless environments", () => {
    expect(() => burst("shockwave", { x: 100, y: 100, radius: 120 })).not.toThrow();
    expect(() =>
      burst("shockwave", { x: 100, y: 100, radius: 160, layer: "under" }),
    ).not.toThrow();
    expect(() => burst("flare", { x: 100, y: 100 })).not.toThrow();
    expect(() => burst("smoke", { x: 100, y: 100, count: 6 })).not.toThrow();
    expect(() =>
      stream({ fromX: 200, fromY: 400, toX: 40, toY: 40, count: 10 }),
    ).not.toThrow();
    expect(() => clearParticles()).not.toThrow();
  });
});

describe("Phase 2 unified dynamic lighting bus", () => {
  it("provides a valid light rig for all 15 tabletop themes", () => {
    const all15 = [...NIGHT_THEME_IDS, ...QUEST_THEME_IDS, ...LEAGUE_THEME_IDS];
    for (const id of all15) {
      const rig = themeLightFor(id, id);
      expect(rig.key).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rig.rim).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rig.bounce).toMatch(/^#[0-9a-f]{6}$/i);
      expect(rig.flicker).toBeGreaterThanOrEqual(0);
    }
  });

  it("clamps table tension cleanly and computes tension from session state", () => {
    setTableTension(1.8);
    expect(getTableTension()).toBe(1);
    setTableTension(-0.4);
    expect(getTableTension()).toBe(0);
    expect(computeTension(null)).toBe(0);
    expect(computeTension(undefined)).toBe(0);
  });

  it("is a safe no-op for flashLight in headless environments and packs empty slots cleanly", () => {
    clearLights();
    expect(() =>
      flashLight({ color: "#ffd868", normalized: true, x: 0.5, y: 0.5 }, 100),
    ).not.toThrow();
    const pos = new Float32Array(MAX_DYNAMIC_LIGHTS * 4);
    const col = new Float32Array(MAX_DYNAMIC_LIGHTS * 3);
    const count = packActiveLights(120, pos, col);
    expect(count).toBe(0);
    expect(pos[3]).toBe(0);
  });

  it("defines valid painted prop anchors, bounded flicker, packed prop lights, and unit lamp direction", () => {
    for (const id of NIGHT_THEME_IDS) {
      expect(PROP_LIGHT_ANCHORS[id], `${id} anchors`).toBeDefined();
      expect(PROP_LIGHT_ANCHORS[id].portrait, `${id}:portrait`).toHaveLength(2);
      expect(PROP_LIGHT_ANCHORS[id].landscape, `${id}:landscape`).toHaveLength(
        2,
      );
    }
    for (const [id, entry] of Object.entries(PROP_LIGHT_ANCHORS)) {
      for (const orient of ["portrait", "landscape"] as const) {
        expect(entry[orient].length, `${id}:${orient}`).toBeGreaterThan(0);
        for (const a of entry[orient]) {
          expect(a.u, `${id}:${orient}:u`).toBeGreaterThanOrEqual(0);
          expect(a.u, `${id}:${orient}:u`).toBeLessThanOrEqual(1);
          expect(a.yTop, `${id}:${orient}:yTop`).toBeGreaterThanOrEqual(0);
          expect(a.yTop, `${id}:${orient}:yTop`).toBeLessThanOrEqual(1);
          expect(a.color).toMatch(/^#[0-9a-f]{6}$/i);
        }
      }
    }
    expect(propLightsFor("tavern", "tavern", false)).toEqual(
      PROP_LIGHT_ANCHORS.tavern.portrait,
    );
    expect(propLightsFor("winter", "winter", true)).toEqual(
      PROP_LIGHT_ANCHORS.winter.landscape,
    );
    const fallback = propLightsFor("unmapped-theme", "unmapped-theme", true);
    expect(fallback).toHaveLength(1);
    expect(fallback[0].emitter).toBe("none");

    const f0 = flickerFactor(0, 0.2, 0);
    const f1 = flickerFactor(0.45, 0.2, 0);
    const fHi = flickerFactor(1.2, 0.9, 0);
    for (const f of [f0, f1, fHi]) {
      expect(Number.isFinite(f)).toBe(true);
      expect(f).toBeGreaterThanOrEqual(0.7);
      expect(f).toBeLessThanOrEqual(1.3);
    }
    expect(f0).not.toBe(f1);

    const pPos = new Float32Array(MAX_PROP_LIGHTS * 4);
    const pCol = new Float32Array(MAX_PROP_LIGHTS * 3);
    expect(packPropLights("cabin", "cabin", 1.2, 390, 844, false, pPos, pCol)).toBe(
      2,
    );
    expect(pPos[3]).toBeGreaterThan(0);
    expect(
      packPropLights("autumn", "autumn", 1.2, 844, 390, true, pPos, pCol),
    ).toBe(2);
    expect(pPos[3]).toBeGreaterThan(0);

    const dir = resolveLampRestDirection("tavern", "tavern", 390, 844, false);
    expect(Math.hypot(dir.dx, dir.dy)).toBeCloseTo(1, 5);
  });

  it("packs screen-space dynamic lights and notifies/cleans up flash pulse subscribers", () => {
    const prevDoc = Object.getOwnPropertyDescriptor(globalThis, "document");
    const prevWin = Object.getOwnPropertyDescriptor(globalThis, "window");
    const prevRaf = Object.getOwnPropertyDescriptor(
      globalThis,
      "requestAnimationFrame",
    );
    const prevCaf = Object.getOwnPropertyDescriptor(
      globalThis,
      "cancelAnimationFrame",
    );
    let nextId = 1;
    const rafQueue = new Map<number, FrameRequestCallback>();
    Object.defineProperty(globalThis, "document", {
      configurable: true,
      value: { hidden: false },
    });
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: { innerWidth: 400, innerHeight: 800, matchMedia: undefined },
    });
    Object.defineProperty(globalThis, "requestAnimationFrame", {
      configurable: true,
      value: (cb: FrameRequestCallback) => {
        const id = nextId++;
        rafQueue.set(id, cb);
        return id;
      },
    });
    Object.defineProperty(globalThis, "cancelAnimationFrame", {
      configurable: true,
      value: (id: number) => {
        rafQueue.delete(id);
      },
    });
    try {
      clearLights();
      const events: (FlashPulse | null)[] = [];
      const unsub = subscribeFlashPulse((p) => events.push(p));
      flashLight(
        { x: 100, y: 200, color: "#ffaa44", intensity: 0.9, radius: 0.3, duration: 500 },
        1000,
      );
      const out = new Float32Array(MAX_DYNAMIC_LIGHTS * 7);
      const packed = packActiveLightsScreen(1100, 400, 800, out);
      expect(packed).toBe(1);
      expect(out[0]).toBeCloseTo(100, 1);
      expect(out[1]).toBeCloseTo(200, 1);
      expect(out[2]).toBeCloseTo(240, 1);
      expect(out[3]).toBeGreaterThan(0.5);

      const cb = rafQueue.values().next().value;
      if (cb) cb(1150);
      expect(events.length).toBeGreaterThan(0);
      expect(events[0]?.color).toBe("#ffaa44");

      clearLights();
      expect(events.at(-1)).toBeNull();
      unsub();
    } finally {
      if (prevDoc) Object.defineProperty(globalThis, "document", prevDoc);
      else delete (globalThis as Record<string, unknown>).document;
      if (prevWin) Object.defineProperty(globalThis, "window", prevWin);
      else delete (globalThis as Record<string, unknown>).window;
      if (prevRaf)
        Object.defineProperty(globalThis, "requestAnimationFrame", prevRaf);
      else delete (globalThis as Record<string, unknown>).requestAnimationFrame;
      if (prevCaf)
        Object.defineProperty(globalThis, "cancelAnimationFrame", prevCaf);
      else delete (globalThis as Record<string, unknown>).cancelAnimationFrame;
    }
  });
});

describe("Phase 4 theme-matched 3D studio environments", () => {
  it("provides dark-floor PBR studio light palettes for all 15 tabletop themes", () => {
    const all15 = [...NIGHT_THEME_IDS, ...QUEST_THEME_IDS, ...LEAGUE_THEME_IDS];
    expect(all15).toHaveLength(15);
    for (const id of all15) {
      const p = resolveTheme3DPalette(id);
      expect(p.panelStrength).toBeGreaterThan(0.8);
      expect(p.panelStrength).toBeLessThanOrEqual(1.2);
      // Floor stays dark so Poké Ball, dice, and coin undersides stay rich.
      const r = (p.floor >> 16) & 0xff;
      const g = (p.floor >> 8) & 0xff;
      const b = p.floor & 0xff;
      expect(Math.max(r, g, b)).toBeLessThan(0x40);
      expect(p.key).toBeGreaterThan(0);
      expect(p.rim).toBeGreaterThan(0);
    }
    // Unknown themes fall back cleanly to default Tavern studio.
    expect(resolveTheme3DPalette("unknown-theme")).toEqual(
      resolveTheme3DPalette("tavern"),
    );
  });
});

describe("Persistent high-stakes card auras", () => {
  const baseCard: CardDefinition = {
    version: 1,
    id: "core.test",
    title: "Test",
    rules: "Drink one.",
    category: "group",
    artwork: "",
  };
  const baseSession = {
    phase: "revealed",
    press: 2,
    quest: undefined,
  } as unknown as SessionState;

  it("returns null for ordinary cards and prioritizes boss > pot > last-call > jinx", () => {
    expect(resolveCardAura(baseSession, baseCard)).toBeNull();

    const jinxSession = {
      ...baseSession,
      quest: { party: { jinx: "dungeon.jinx-1" } },
    } as unknown as SessionState;
    expect(resolveCardAura(jinxSession, baseCard)?.kind).toBe("jinx");

    const lastCallCard: CardDefinition = { ...baseCard, lastCall: true };
    expect(resolveCardAura(jinxSession, lastCallCard)?.kind).toBe("last-call");

    const potCard: CardDefinition = { ...baseCard, pot: [1, 2, 3] };
    const potAura = resolveCardAura(baseSession, potCard);
    expect(potAura?.kind).toBe("pot");
    expect(potAura?.level).toBe(3);

    const bossCard: CardDefinition = {
      ...baseCard,
      encounter: "boss",
      pot: [1, 2, 3],
      lastCall: true,
    };
    const enragedSession = {
      ...baseSession,
      quest: { party: { duel: { enraged: true } } },
    } as unknown as SessionState;
    const bossAura = resolveCardAura(enragedSession, {
      ...bossCard,
      lairFight: {
        calm: [],
        enraged: [],
        enrage: { rules: "Roar.", damage: 2 },
        lore: ["a", "b", "c"],
      },
    });
    expect(bossAura?.kind).toBe("boss");
    expect(bossAura?.enraged).toBe(true);
    expect(bossAura?.level).toBe(4);
  });
});
