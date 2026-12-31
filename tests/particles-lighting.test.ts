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
  getTableTension,
  MAX_DYNAMIC_LIGHTS,
  packActiveLights,
  setTableTension,
  themeLightFor,
} from "../src/presentation/lighting";
import { NIGHT_THEME_IDS } from "../src/presentation/night-themes";
import {
  LEAGUE_THEME_IDS,
  QUEST_THEME_IDS,
} from "../src/presentation/mode-themes";
import { resolveTheme3DPalette } from "../src/presentation/stage/env3d";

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

  it("handles new burst presets and homing streams safely in headless environments", () => {
    expect(() => burst("shockwave", { x: 100, y: 100, radius: 120 })).not.toThrow();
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
