import { describe, expect, it } from "vitest";
import {
  BALL_PAUSE_MS,
  ballStageDurationMs,
  wobbleCountFor,
} from "../src/presentation/ball/stage";
import { tableShake, vignettePulse } from "../src/presentation/juice";
import { impulseAmbient } from "../src/components/AmbientCanvas";

describe("3D Poké Ball capture wobble choreography", () => {
  it("uses 1-wobble Critical Capture on Nat 20 or Master Ball", () => {
    expect(wobbleCountFor({ face: 20, need: 14, caught: true })).toBe(1);
    expect(
      wobbleCountFor({ face: 20, need: 1, caught: true, ball: "master", master: true }),
    ).toBe(1);
  });

  it("uses 3 tense wobbles on standard catches and near-miss escapes", () => {
    expect(wobbleCountFor({ face: 15, need: 14, caught: true })).toBe(3);
    expect(wobbleCountFor({ face: 13, need: 14, caught: false })).toBe(3);
    expect(wobbleCountFor({ face: 12, need: 14, caught: false })).toBe(3);
  });

  it("scales wobbles down for wider misses", () => {
    expect(wobbleCountFor({ face: 9, need: 14, caught: false })).toBe(2);
    expect(wobbleCountFor({ face: 3, need: 14, caught: false })).toBe(1);
  });

  it("paces multi-shake captures with suspenseful pauses between shakes", () => {
    expect(BALL_PAUSE_MS).toBeGreaterThanOrEqual(700);
    const threeShake = ballStageDurationMs({ face: 15, need: 14, caught: true });
    const twoShake = ballStageDurationMs({ face: 9, need: 14, caught: false });
    const oneShake = ballStageDurationMs({ face: 20, need: 14, caught: true });
    expect(threeShake).toBeGreaterThanOrEqual(5000);
    expect(threeShake).toBeGreaterThan(twoShake);
    expect(twoShake).toBeGreaterThan(oneShake);
  });
});

describe("unified juice and ambient wakes", () => {
  it("are safe no-ops in headless/non-DOM environments", () => {
    expect(() => tableShake(4)).not.toThrow();
    expect(() => vignettePulse("crit")).not.toThrow();
    expect(() => impulseAmbient(100, 100, 140, -40)).not.toThrow();
  });
});
