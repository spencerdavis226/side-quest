import { describe, expect, it } from "vitest";
import {
  dramaForRoll,
  warpProgress,
} from "../src/presentation/dice/trajectory";
import { resolveDiceFinish } from "../src/presentation/dice/skin";

describe("crit bullet-time playback warp", () => {
  it("classifies Nat 20, Nat 1, and 2d6 doubles accurately", () => {
    expect(dramaForRoll(20, [20])).toBe("crit");
    expect(dramaForRoll(20, [1])).toBe("fumble");
    expect(dramaForRoll(20, [14])).toBeNull();
    expect(dramaForRoll(20, [20, 12])).toBeNull();
    expect(dramaForRoll(6, [6, 6])).toBe("doubles");
    expect(dramaForRoll(6, [3, 3])).toBe("doubles");
    expect(dramaForRoll(6, [3, 4])).toBeNull();
    expect(dramaForRoll(2, [2])).toBeNull();
  });

  it("is strictly linear without drama and monotonically warped with drama", () => {
    expect(warpProgress(0, false)).toBe(0);
    expect(warpProgress(0.5, false)).toBe(0.5);
    expect(warpProgress(1, false)).toBe(1);

    let prev = -1;
    for (let i = 0; i <= 100; i++) {
      const t = i / 100;
      const p = warpProgress(t, true);
      expect(p).toBeGreaterThanOrEqual(prev);
      expect(p).toBeGreaterThanOrEqual(0);
      expect(p).toBeLessThanOrEqual(1);
      prev = p;
    }
    // Reaches 82% of frames by 62% of wall-clock time, then decelerates smoothly.
    expect(warpProgress(0.62, true)).toBeCloseTo(0.82, 4);
    expect(warpProgress(1, true)).toBe(1);
  });
});

describe("PBR dice finish profiles", () => {
  it("returns distinct material profiles per tabletop theme with safe default", () => {
    const tavern = resolveDiceFinish("tavern");
    const winter = resolveDiceFinish("winter");
    const shadow = resolveDiceFinish("shadow-syndicate");
    expect(winter.clearcoat).toBeGreaterThan(tavern.clearcoat);
    expect(shadow.metalness).toBeGreaterThan(tavern.metalness);
    expect(resolveDiceFinish(null)).toEqual(tavern);
  });
});
