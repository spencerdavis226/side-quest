import { describe, expect, it } from "vitest";
import { curlFlow, rimBokehWeight } from "../src/components/AmbientCanvas";
import {
  burst,
  clearParticles,
  cubicBezierPoint,
  stream,
} from "../src/components/moments/particles";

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
    // Portrait iPhone viewport
    expect(rimBokehWeight(195, 422, 390, 844)).toBe(0);
    expect(rimBokehWeight(195, 360, 390, 844)).toBe(0);
    // Outer corners reach full opacity
    expect(rimBokehWeight(8, 12, 390, 844)).toBe(1);
    expect(rimBokehWeight(382, 830, 390, 844)).toBe(1);
    // Landscape viewport keeps center clean and corners bright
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
