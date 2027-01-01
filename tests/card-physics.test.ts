import { describe, expect, it, beforeEach } from "vitest";
import {
  computeVelocity,
  dragToFlipAngle,
  evaluateDragFlip,
  evaluateSwipeDiscard,
} from "../src/presentation/card-physics";
import {
  getTilt,
  getTiltSource,
  hasGyroPermission,
  mapOrientationAngles,
  recenterGyro,
  requestGyroPermission,
  setGyroEnabled,
  setPointerTilt,
  subscribeTilt,
  type TiltSource,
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
  it("clamps and broadcasts pointer tilt and source to subscribers", () => {
    const seen: { nx: number; ny: number; source: TiltSource }[] = [];
    const unsub = subscribeTilt((v, source) => seen.push({ ...v, source }));
    setPointerTilt({ nx: 1.8, ny: -2.4 });
    expect(getTilt()).toEqual({ nx: 1, ny: -1 });
    expect(getTiltSource()).toBe("pointer");
    setPointerTilt(null);
    expect(getTilt()).toEqual({ nx: 0, ny: 0 });
    expect(getTiltSource()).toBe("none");
    expect(seen.length).toBeGreaterThanOrEqual(3);
    expect(seen.some((e) => e.source === "pointer")).toBe(true);
    unsub();
  });

  it("maps portrait and landscape device orientation axes to screen roll/pitch", () => {
    expect(mapOrientationAngles(45, 12, 0)).toEqual({ roll: 12, pitch: 45 });
    expect(mapOrientationAngles(45, 12, 90)).toEqual({ roll: 45, pitch: -12 });
    expect(mapOrientationAngles(45, 12, 270)).toEqual({ roll: -45, pitch: 12 });
    expect(mapOrientationAngles(45, 12, 180)).toEqual({
      roll: -12,
      pitch: -45,
    });
  });

  it("responds strongly to modest wrist tilts and holds deflection without drifting flat", () => {
    const handlers: Record<string, Set<(e: unknown) => void>> = {};
    const prevWindow = globalThis.window;
    const prevDoc = globalThis.document;
    Object.defineProperty(globalThis, "document", {
      value: { hidden: false },
      configurable: true,
    });
    Object.defineProperty(globalThis, "window", {
      value: {
        DeviceOrientationEvent: function DeviceOrientationEvent() {},
        screen: { orientation: { angle: 0 } },
        matchMedia: () => ({ matches: false }),
        addEventListener: (type: string, fn: (e: unknown) => void) => {
          (handlers[type] ??= new Set()).add(fn);
        },
        removeEventListener: (type: string, fn: (e: unknown) => void) => {
          handlers[type]?.delete(fn);
        },
      },
      configurable: true,
    });
    try {
      setGyroEnabled(true);
      const emitOrient = (beta: number, gamma: number) => {
        for (const fn of handlers["deviceorientation"] ?? []) {
          fn({ beta, gamma });
        }
      };
      // Establish resting baseline at beta=45, gamma=0.
      emitOrient(45, 0);
      expect(getTiltSource()).toBe("gyro");
      // A modest 14-degree wrist tilt stays calm (~half deflection) after smoothing.
      for (let i = 0; i < 60; i++) emitOrient(45, 14);
      expect(getTilt().nx).toBeGreaterThan(0.35);
      expect(getTilt().nx).toBeLessThan(0.6);
      // A full 28-degree wrist tilt reaches strong deflection and holds steady.
      recenterGyro();
      emitOrient(45, 0);
      for (let i = 0; i < 60; i++) emitOrient(45, 28);
      expect(getTilt().nx).toBeGreaterThan(0.85);
      for (let i = 0; i < 60; i++) emitOrient(45, 28);
      expect(getTilt().nx).toBeGreaterThan(0.75);
      // Recentering zeroes out the new posture cleanly.
      recenterGyro();
      emitOrient(45, 28);
      expect(getTilt()).toEqual({ nx: 0, ny: 0 });
    } finally {
      setGyroEnabled(false);
      Object.defineProperty(globalThis, "window", {
        value: prevWindow,
        configurable: true,
      });
      Object.defineProperty(globalThis, "document", {
        value: prevDoc,
        configurable: true,
      });
    }
  });

  it("never binds click interceptors or auto-prompts DeviceOrientationEvent.requestPermission on iOS", async () => {
    const handlers: Record<string, Set<(e: unknown) => void>> = {};
    const prevWindow = globalThis.window;
    let promptCalls = 0;
    const MockDOE = Object.assign(function DeviceOrientationEvent() {}, {
      requestPermission: async () => {
        promptCalls++;
        return "granted" as const;
      },
    });
    Object.defineProperty(globalThis, "window", {
      value: {
        DeviceOrientationEvent: MockDOE,
        screen: { orientation: { angle: 0 } },
        matchMedia: () => ({ matches: false }),
        addEventListener: (type: string, fn: (e: unknown) => void) => {
          (handlers[type] ??= new Set()).add(fn);
        },
        removeEventListener: (type: string, fn: (e: unknown) => void) => {
          handlers[type]?.delete(fn);
        },
      },
      configurable: true,
    });
    try {
      setGyroEnabled(true);
      // Must never register a window click interceptor or call requestPermission automatically.
      expect(handlers["click"]?.size ?? 0).toBe(0);
      expect(promptCalls).toBe(0);
      // Explicit opt-in via requestGyroPermission prompts once and marks session permitted.
      expect(await requestGyroPermission()).toBe(true);
      expect(promptCalls).toBe(1);
      expect(hasGyroPermission()).toBe(true);
    } finally {
      setGyroEnabled(false);
      Object.defineProperty(globalThis, "window", {
        value: prevWindow,
        configurable: true,
      });
    }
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
