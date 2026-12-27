import { describe, expect, it, beforeEach } from "vitest";
import {
  computeVelocity,
  dragToFlipAngle,
  evaluateDragFlip,
  evaluateSwipeDiscard,
} from "../src/presentation/card-physics";
import {
  getTilt,
  setPointerTilt,
  subscribeTilt,
} from "../src/presentation/gyro";
import {
  chooseLength,
  chooseQuest,
  defaults,
  loadPreferences,
  save,
  SETTINGS_KEY,
} from "../src/app/persistence";

describe("card gesture physics", () => {
  it("computes rolling pointer velocity over recent samples", () => {
    const v = computeVelocity([
      { x: 0, y: 0, t: 0 },
      { x: 30, y: 6, t: 50 },
      { x: 90, y: 12, t: 100 },
    ]);
    expect(v.vx).toBeCloseTo(0.9, 1);
    expect(v.vy).toBeCloseTo(0.12, 2);
  });

  it("commits swipe discard on far drag or fast flick in drag direction", () => {
    const far = evaluateSwipeDiscard(92, [
      { x: 0, y: 0, t: 0 },
      { x: 92, y: 0, t: 400 },
    ]);
    expect(far.commit).toBe(true);
    expect(far.dir).toBe(1);

    const flick = evaluateSwipeDiscard(-52, [
      { x: 0, y: 0, t: 0 },
      { x: -52, y: 0, t: 65 },
    ]);
    expect(flick.commit).toBe(true);
    expect(flick.dir).toBe(-1);

    const cancel = evaluateSwipeDiscard(34, [
      { x: 0, y: 0, t: 0 },
      { x: 34, y: 0, t: 300 },
    ]);
    expect(cancel.commit).toBe(false);
  });

  it("maps horizontal drag on a face-down card to 0..180 deg and commits cleanly", () => {
    expect(dragToFlipAngle(0, 300)).toBe(0);
    expect(dragToFlipAngle(108, 300)).toBeCloseTo(90, 0);
    expect(dragToFlipAngle(400, 300)).toBe(180);

    expect(evaluateDragFlip(60, 0.05)).toBe(true);
    expect(evaluateDragFlip(30, 0.6)).toBe(true);
    expect(evaluateDragFlip(28, 0.1)).toBe(false);
  });
});

describe("unified tilt bus", () => {
  it("clamps and broadcasts pointer tilt to subscribers", () => {
    const seen: { nx: number; ny: number }[] = [];
    const unsub = subscribeTilt((v) => seen.push(v));
    setPointerTilt({ nx: 1.8, ny: -2.4 });
    expect(getTilt()).toEqual({ nx: 1, ny: -1 });
    setPointerTilt(null);
    expect(getTilt()).toEqual({ nx: 0, ny: 0 });
    expect(seen.length).toBeGreaterThanOrEqual(3);
    unsub();
  });
});

describe("Preferences.gyro persistence", () => {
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

  it("omits gyro when off and preserves gyro: true across mode switches", () => {
    save(SETTINGS_KEY, defaults);
    expect("gyro" in loadPreferences()).toBe(false);

    const gyroPrefs = { ...defaults, gyro: true as const };
    save(SETTINGS_KEY, gyroPrefs);
    expect(loadPreferences().gyro).toBe(true);
    expect(chooseLength(gyroPrefs, "infinite").gyro).toBe(true);
    expect(chooseQuest(gyroPrefs, "pokemon").gyro).toBe(true);
  });
});
