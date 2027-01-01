import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  _resetHapticsForTests,
  cancelHaptics,
  haptic,
  hapticBounce,
  hasSwitchSupport,
  hasVibrationSupport,
  isHapticsEnabled,
  needsDirectTapOverlay,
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

function stubNavigator(
  vibrate?: (pattern: VibratePattern) => boolean,
  userAgent = "",
) {
  Object.defineProperty(globalThis, "navigator", {
    configurable: true,
    value: {
      userAgent,
      ...(vibrate ? { vibrate } : {}),
    },
  });
}

function stubDocument(hidden = false) {
  const classes = new Set<string>();
  const clickSpies: (() => void)[] = [];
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
      body: {
        append: () => {},
      },
      createElement: () => {
        const el = {
          className: "",
          id: "",
          type: "",
          tabIndex: 0,
          isConnected: true,
          setAttribute: () => {},
          append: () => {},
          remove: () => {
            el.isConnected = false;
          },
          click: () => {
            for (const fn of clickSpies) fn();
          },
        };
        return el;
      },
      querySelectorAll: () => [],
    },
  });
  return { classes, onSwitchClick: (fn: () => void) => clickSpies.push(fn) };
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
  const originalInput = Object.getOwnPropertyDescriptor(
    globalThis,
    "HTMLInputElement",
  );
  const originalWindow = Object.getOwnPropertyDescriptor(globalThis, "window");

  beforeEach(() => {
    vi.useFakeTimers();
    _resetHapticsForTests();
    stubNavigator(undefined);
    stubDocument(false);
    Object.defineProperty(globalThis, "window", {
      configurable: true,
      value: {
        setTimeout: globalThis.setTimeout.bind(globalThis),
        clearTimeout: globalThis.clearTimeout.bind(globalThis),
      },
    });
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
    if (originalInput) {
      Object.defineProperty(globalThis, "HTMLInputElement", originalInput);
    } else {
      delete (globalThis as { HTMLInputElement?: unknown }).HTMLInputElement;
    }
    if (originalWindow) {
      Object.defineProperty(globalThis, "window", originalWindow);
    } else {
      delete (globalThis as { window?: unknown }).window;
    }
    vi.useRealTimers();
  });

  it("reports capability flags and iOS 26.5+ direct-tap detection accurately", () => {
    expect(hasSwitchSupport()).toBe(false);
    expect(hasVibrationSupport()).toBe(false);
    expect(supportsHaptics()).toBe(false);
    expect(needsDirectTapOverlay()).toBe(false);

    stubNavigator(vi.fn(() => true));
    expect(hasVibrationSupport()).toBe(true);
    expect(supportsHaptics()).toBe(true);

    // Mock Safari switch support across iOS 26.4, 26.5, and 27.0.
    class FakeInput {
      get switch() {
        return false;
      }
    }
    Object.defineProperty(globalThis, "HTMLInputElement", {
      configurable: true,
      value: FakeInput,
    });
    expect(hasSwitchSupport()).toBe(true);

    stubNavigator(
      undefined,
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_4 like Mac OS X) AppleWebKit/605.1.15 Version/26.4 Mobile/15E148 Safari/604.1",
    );
    expect(needsDirectTapOverlay()).toBe(false);

    stubNavigator(
      undefined,
      "Mozilla/5.0 (iPhone; CPU iPhone OS 26_5 like Mac OS X) AppleWebKit/605.1.15 Version/26.5 Mobile/15E148 Safari/604.1",
    );
    expect(needsDirectTapOverlay()).toBe(true);

    stubNavigator(
      undefined,
      "Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X) AppleWebKit/605.1.15 Version/27.0 Mobile/15E148 Safari/604.1",
    );
    expect(needsDirectTapOverlay()).toBe(true);
  });

  it("dispatches punchy calibrated Web Vibration API patterns for every semantic cue", () => {
    const vibrate = vi.fn(() => true);
    stubNavigator(vibrate);

    for (const pattern of ALL_PATTERNS) {
      haptic(pattern);
    }
    expect(vibrate).toHaveBeenCalledTimes(ALL_PATTERNS.length);
    expect(vibrate).toHaveBeenNthCalledWith(1, 12); // tick
    expect(vibrate).toHaveBeenNthCalledWith(2, 18); // tap
    expect(vibrate).toHaveBeenNthCalledWith(3, [16, 20, 12]); // select
    expect(vibrate).toHaveBeenNthCalledWith(4, [20, 210, 26, 200, 14]); // 3-beat flip
    expect(vibrate).toHaveBeenNthCalledWith(6, [12, 34, 12, 34, 14, 34, 20]); // 4-card deal riffle
    expect(vibrate).toHaveBeenNthCalledWith(12, [18, 34, 22, 34, 28, 42, 54]); // fanfare
    expect(vibrate).toHaveBeenNthCalledWith(13, [75, 32, 55, 28, 38]); // boom
  });

  it("scales physics bounce vibrations by energy and rate-limits clustered impacts on Android", () => {
    const vibrate = vi.fn(() => true);
    stubNavigator(vibrate);

    hapticBounce(0);
    expect(vibrate).toHaveBeenLastCalledWith(12);

    // Clustered impact within 26ms is rate-limited to keep tactile hits crisp.
    vi.advanceTimersByTime(15);
    hapticBounce(0.9);
    expect(vibrate).toHaveBeenCalledTimes(1);

    // After the gap, out-of-range energy clamps smoothly to 38ms.
    vi.advanceTimersByTime(20);
    hapticBounce(1.5);
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(vibrate).toHaveBeenLastCalledWith(38);

    vi.advanceTimersByTime(35);
    hapticBounce(0.5);
    expect(vibrate).toHaveBeenLastCalledWith(25);
  });

  it("fires switch ticks for card flips, deals, and every dice bounce on iOS Safari", () => {
    class FakeInput {
      get switch() {
        return false;
      }
    }
    Object.defineProperty(globalThis, "HTMLInputElement", {
      configurable: true,
      value: FakeInput,
    });
    const doc = stubDocument(false);
    let ticks = 0;
    doc.onSwitchClick(() => {
      ticks++;
    });

    // 3-beat card flip choreography: 0ms, 220ms, 450ms.
    haptic("flip");
    expect(ticks).toBe(1);
    vi.advanceTimersByTime(230);
    expect(ticks).toBe(2);
    vi.advanceTimersByTime(230);
    expect(ticks).toBe(3);

    // Light dice bounce fires 1 tick; heavy dice slam (>=0.72) fires a crisp double-tick.
    ticks = 0;
    hapticBounce(0.35);
    expect(ticks).toBe(1);
    vi.advanceTimersByTime(50);
    hapticBounce(0.85);
    expect(ticks).toBe(2);
    vi.advanceTimersByTime(40);
    expect(ticks).toBe(3);
  });

  it("honors setHapticsEnabled(false), cancelHaptics(), and document.hidden", () => {
    const vibrate = vi.fn(() => true);
    stubNavigator(vibrate);
    const { classes } = stubDocument(false);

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
    stubDocument(true);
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

describe("haptic overlay CSS safety", () => {
  it("never uses :last-child on direct button children that receive a trailing <label class='haptic-hit'>", () => {
    const themeCss = readFileSync(
      resolve("src/presentation/theme.css"),
      "utf8",
    );
    expect(themeCss).not.toMatch(/\.quest-mode\s*>\s*span:last-child\b/);
    expect(themeCss).not.toMatch(/\.pack-selector\s*>\s*span:last-child\b/);
    expect(themeCss).toMatch(/\.quest-mode\s*>\s*span:last-of-type\b/);
    expect(themeCss).toMatch(/\.pack-selector\s*>\s*span:last-of-type\b/);

    const houseCss = readFileSync(
      resolve("src/presentation/house-packs.css"),
      "utf8",
    );
    expect(houseCss).not.toMatch(/\.house-field\s+label\b/);
    expect(houseCss).toMatch(/\.house-field\s*>\s*label\b/);
  });
});

