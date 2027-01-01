import { describe, expect, it, beforeEach } from "vitest";
import {
  computeVelocity,
  dragToFlipAngle,
  evaluateDragFlip,
  evaluateSwipeDiscard,
} from "../src/presentation/card-physics";
import {
  _resetGyroForTests,
  getTilt,
  getTiltSource,
  hasGyroPermission,
  mapOrientationAngles,
  recenterGyro,
  requestGyroPermission,
  requestGyroPermissionOnStart,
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

  it("never binds click interceptors on boot, prompts at most once on Play tap, and allows explicit Pause opt-in", async () => {
    const handlers: Record<string, Set<(e: unknown) => void>> = {};
    const prevWindow = globalThis.window;
    let promptCalls = 0;
    let nextResult: "granted" | "denied" = "denied";
    const MockDOE = Object.assign(function DeviceOrientationEvent() {}, {
      requestPermission: async () => {
        promptCalls++;
        return nextResult;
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
      _resetGyroForTests();
      setGyroEnabled(true);
      // Must never register a window click interceptor or call requestPermission automatically.
      expect(handlers["click"]?.size ?? 0).toBe(0);
      expect(promptCalls).toBe(0);
      expect(hasGyroPermission()).toBe(false);

      // First Play tap prompts once; if user declines, a second Play tap in the same session does not nag.
      expect(await requestGyroPermissionOnStart()).toBe(false);
      expect(promptCalls).toBe(1);
      expect(await requestGyroPermissionOnStart()).toBe(false);
      expect(promptCalls).toBe(1);

      // Explicit tap on Motion tilt in Pause menu still lets the user grant permission.
      nextResult = "granted";
      expect(await requestGyroPermission()).toBe(true);
      expect(promptCalls).toBe(2);
      expect(hasGyroPermission()).toBe(true);
      // Once granted, subsequent Play taps resolve true without re-prompting.
      expect(await requestGyroPermissionOnStart()).toBe(true);
      expect(promptCalls).toBe(2);
    } finally {
      _resetGyroForTests();
      Object.defineProperty(globalThis, "window", {
        value: prevWindow,
        configurable: true,
      });
    }
  });
});

describe("Preferences.gyroOff persistence", () => {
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

  it("omits gyroOff when enabled by default and preserves gyroOff: true across mode switches", () => {
    save(SETTINGS_KEY, defaults);
    expect("gyroOff" in loadPreferences()).toBe(false);

    const offPrefs = { ...defaults, gyroOff: true as const };
    save(SETTINGS_KEY, offPrefs);
    expect(loadPreferences().gyroOff).toBe(true);
    expect(chooseLength(offPrefs, "infinite").gyroOff).toBe(true);
    expect(chooseQuest(offPrefs, "pokemon").gyroOff).toBe(true);
  });
});
