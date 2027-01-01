import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  _resetHapticsForTests,
  cancelHaptics,
  haptic,
  hapticBounce,
  hasSwitchSupport,
  hasVibrationSupport,
  isHapticsEnabled,
  setHapticsEnabled,
  supportsHaptics,
  type HapticPattern,
} from "../src/app/haptics";
import {
  chooseLength,
  chooseQuest,
  defaults,
  loadPreferences,
  save,
  SETTINGS_KEY,
} from "../src/app/persistence";

const ALL_PATTERNS: readonly HapticPattern[] = [
  "tick",
  "tap",
  "select",
  "flip",
  "discard",
  "deal",
  "roll",
  "success",
  "heavy",
  "warning",
  "error",
  "fanfare",
  "boom",
];

function stubNavigatorVibrate(fn: ((pattern: VibratePattern) => boolean) | undefined) {
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: fn ? { vibrate: fn } : {},
  });
}

function stubDocumentHidden(hidden: boolean) {
  const classes = new Set<string>();
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: {
      hidden,
      documentElement: {
        classList: {
          toggle: (name: string, force?: boolean) => {
            if (force === undefined) {
              if (classes.has(name)) classes.delete(name);
              else classes.add(name);
            } else if (force) {
              classes.add(name);
            } else {
              classes.delete(name);
            }
          },
          remove: (name: string) => classes.delete(name),
          contains: (name: string) => classes.has(name),
        },
      },
      querySelectorAll: () => [],
    },
  });
  return classes;
}

describe("haptics engine", () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(
    globalThis,
    "navigator",
  );
  const originalDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    "document",
  );

  beforeEach(() => {
    vi.useFakeTimers();
    _resetHapticsForTests();
    stubNavigatorVibrate(undefined);
    stubDocumentHidden(false);
  });

  afterEach(() => {
    _resetHapticsForTests();
    if (originalNavigator) {
      Object.defineProperty(globalThis, "navigator", originalNavigator);
    }
    if (originalDocument) {
      Object.defineProperty(globalThis, "document", originalDocument);
    } else {
      delete (globalThis as { document?: unknown }).document;
    }
    vi.useRealTimers();
  });

  it("reports capability flags accurately", () => {
    expect(hasSwitchSupport()).toBe(false);
    expect(hasVibrationSupport()).toBe(false);
    expect(supportsHaptics()).toBe(false);

    stubNavigatorVibrate(vi.fn(() => true));
    expect(hasVibrationSupport()).toBe(true);
    expect(supportsHaptics()).toBe(true);
  });

  it("dispatches calibrated Web Vibration API patterns for every semantic cue", () => {
    const vibrate = vi.fn(() => true);
    stubNavigatorVibrate(vibrate);

    for (const pattern of ALL_PATTERNS) {
      haptic(pattern);
    }
    expect(vibrate).toHaveBeenCalledTimes(ALL_PATTERNS.length);
    expect(vibrate).toHaveBeenNthCalledWith(1, 8); // tick
    expect(vibrate).toHaveBeenNthCalledWith(2, 10); // tap
    expect(vibrate).toHaveBeenNthCalledWith(3, 14); // select
    expect(vibrate).toHaveBeenNthCalledWith(4, [14, 28, 10]); // flip
    expect(vibrate).toHaveBeenNthCalledWith(5, [12, 24, 9]); // discard
    expect(vibrate).toHaveBeenNthCalledWith(6, [9, 34, 9, 34, 14]); // deal
    expect(vibrate).toHaveBeenNthCalledWith(7, [16, 26, 12]); // roll
    expect(vibrate).toHaveBeenNthCalledWith(8, [14, 42, 26]); // success
    expect(vibrate).toHaveBeenNthCalledWith(9, [30, 32, 16]); // heavy
    expect(vibrate).toHaveBeenNthCalledWith(10, [16, 46, 16]); // warning
    expect(vibrate).toHaveBeenNthCalledWith(11, [24, 44, 24, 44, 38]); // error
    expect(vibrate).toHaveBeenNthCalledWith(12, [14, 36, 14, 36, 20, 44, 42]); // fanfare
    expect(vibrate).toHaveBeenNthCalledWith(13, [60, 34, 42, 28, 26]); // boom
  });

  it("scales physics bounce vibrations by energy and rate-limits clustered impacts", () => {
    const vibrate = vi.fn(() => true);
    stubNavigatorVibrate(vibrate);

    vi.setSystemTime(1000);
    hapticBounce(0);
    expect(vibrate).toHaveBeenLastCalledWith(8);

    // Clustered impact within 32ms is rate-limited to keep tactile hits crisp.
    vi.advanceTimersByTime(15);
    hapticBounce(0.9);
    expect(vibrate).toHaveBeenCalledTimes(1);

    // After the gap, out-of-range energy clamps smoothly to 26ms.
    vi.advanceTimersByTime(30);
    hapticBounce(1.5);
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(vibrate).toHaveBeenLastCalledWith(26);

    vi.advanceTimersByTime(40);
    hapticBounce(0.5);
    expect(vibrate).toHaveBeenLastCalledWith(17);
  });

  it("honors setHapticsEnabled(false), cancelHaptics(), and document.hidden", () => {
    const vibrate = vi.fn(() => true);
    stubNavigatorVibrate(vibrate);
    const classes = stubDocumentHidden(false);

    expect(isHapticsEnabled()).toBe(true);
    setHapticsEnabled(false);
    expect(isHapticsEnabled()).toBe(false);
    expect(classes.has("haptics-off")).toBe(true);
    expect(vibrate).toHaveBeenCalledWith(0);

    vibrate.mockClear();
    haptic("fanfare");
    hapticBounce(0.8);
    expect(vibrate).not.toHaveBeenCalled();

    setHapticsEnabled(true);
    expect(classes.has("haptics-off")).toBe(false);
    cancelHaptics();
    expect(vibrate).toHaveBeenCalledWith(0);

    vibrate.mockClear();
    stubDocumentHidden(true);
    haptic("boom");
    hapticBounce(0.9);
    expect(vibrate).not.toHaveBeenCalled();
  });
});

describe("Preferences.hapticsOff persistence", () => {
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

  it("omits hapticsOff when enabled by default and preserves hapticsOff: true across mode switches", () => {
    save(SETTINGS_KEY, defaults);
    expect(loadPreferences()).toEqual(defaults);
    expect("hapticsOff" in loadPreferences()).toBe(false);

    const offPrefs = { ...defaults, hapticsOff: true as const };
    save(SETTINGS_KEY, offPrefs);
    expect(loadPreferences().hapticsOff).toBe(true);
    expect(chooseLength(offPrefs, "infinite").hapticsOff).toBe(true);
    expect(chooseQuest(offPrefs, "dungeon").hapticsOff).toBe(true);
  });
});
