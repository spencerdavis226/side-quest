// Tactile haptics engine (upgraded 2026-12-31).
//
// Delivers responsive, weight-calibrated physical feedback across platforms:
// 1. Android / Chromium (`navigator.vibrate`): full rhythmic millisecond
//    patterns for UI taps, card flips/swipes, physics-synced 3D dice/coin/ball
//    impacts, fuse heartbeats & explosions, countdowns, and milestone fanfares.
// 2. iOS Safari 18–26.4 (`<input type="checkbox" switch>`): synchronous
//    Taptic Engine ticks plus scheduled multi-pulse rhythms within the active
//    gesture window.
// 3. iOS Safari 26.5+ / iOS 27 (WebKit bug 309082): Apple restricted Taptic
//    ticks to direct physical user taps on a switch or its `<label>`. When
//    switch controls are supported, eligible leaf buttons receive an invisible
//    `<label for="sq-haptic-switch" class="haptic-hit">` overlay and active
//    card faces render as `<label for="sq-haptic-switch" class="haptic-card-face">`.
//    Taps land on the label, run the app's click handler synchronously, and
//    either ride the native trusted activation (when `haptic()` was requested)
//    or call `event.preventDefault()` so conditional/disabled taps stay silent.
//
// Import from `main.tsx` before any component registers a `window` click
// listener so our capture guard intercepts synthetic switch clicks first.

export type HapticPattern =
  | "tick"
  | "tap"
  | "select"
  | "flip"
  | "discard"
  | "deal"
  | "roll"
  | "success"
  | "heavy"
  | "warning"
  | "error"
  | "fanfare"
  | "boom";

/** Shared ID linking direct-tap `<label>` overlays to the hidden Safari switch. */
export const HAPTIC_SWITCH_ID = "sq-haptic-switch";

const VIBRATE_PATTERNS: Readonly<Record<HapticPattern, number | number[]>> = {
  tick: 8,
  tap: 10,
  select: 14,
  flip: [14, 28, 10],
  discard: [12, 24, 9],
  deal: [9, 34, 9, 34, 14],
  roll: [16, 26, 12],
  success: [14, 42, 26],
  heavy: [30, 32, 16],
  warning: [16, 46, 16],
  error: [24, 44, 24, 44, 38],
  fanfare: [14, 36, 14, 36, 20, 44, 42],
  boom: [60, 34, 42, 28, 26],
};

/** Additional follow-up tick delays (ms) on iOS 18–26.4 after the initial tick. */
const IOS_FOLLOWUPS: Readonly<Partial<Record<HapticPattern, readonly number[]>>> = {
  roll: [58],
  success: [60],
  heavy: [54],
  warning: [64],
  error: [56, 114],
  fanfare: [56, 116],
  boom: [54, 112],
};

/** Minimum spacing (ms) between consecutive physics bounce vibrations. */
const MIN_BOUNCE_GAP_MS = 32;

/** Safari 18+ exposes the `switch` property on `HTMLInputElement`. */
export function hasSwitchSupport(): boolean {
  return (
    typeof HTMLInputElement !== "undefined" &&
    "switch" in HTMLInputElement.prototype
  );
}

/** Android Chrome / Edge / Samsung Internet expose `navigator.vibrate`. */
export function hasVibrationSupport(): boolean {
  return (
    typeof navigator !== "undefined" && typeof navigator.vibrate === "function"
  );
}

/** True when the current browser exposes either Safari switch haptics or
 * the Web Vibration API. */
export function supportsHaptics(): boolean {
  return hasSwitchSupport() || hasVibrationSupport();
}

let enabled = true;
let hiddenLabel: HTMLLabelElement | null = null;
let pendingTimers: number[] = [];
let lastBounceAt = -Infinity;

// Direct-tap state: set synchronously while a trusted click on a `.haptic-hit`
// overlay or `.haptic-card-face` label runs the app's click handler.
let ridingDirectTap = false;
let directTapRequested = false;

let guardsInstalled = false;
let observer: MutationObserver | null = null;

function clearScheduled(): void {
  if (!pendingTimers.length) return;
  for (const id of pendingTimers) window.clearTimeout(id);
  pendingTimers = [];
}

function hiddenSwitchHost(): HTMLLabelElement {
  if (hiddenLabel && hiddenLabel.isConnected) return hiddenLabel;
  hiddenLabel = document.createElement("label");
  hiddenLabel.className = "haptic";
  hiddenLabel.setAttribute("aria-hidden", "true");
  const input = document.createElement("input");
  input.id = HAPTIC_SWITCH_ID;
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  hiddenLabel.append(input);
  document.body.append(hiddenLabel);
  return hiddenLabel;
}

/** Whether a button should receive an invisible iOS direct-tap `<label>` overlay. */
function isOverlayEligible(el: Element): el is HTMLButtonElement {
  if (!(el instanceof HTMLButtonElement)) return false;
  if (
    el.classList.contains("game-card") ||
    el.classList.contains("card-hold") ||
    el.hasAttribute("data-haptic-skip")
  )
    return false;
  if (el.querySelector(":scope > .haptic-hit")) return false;
  // Never overlay a container that already wraps another interactive control.
  if (el.querySelector("button, a, input, select, textarea, label"))
    return false;
  return true;
}

function attachButtonOverlay(btn: HTMLButtonElement): void {
  if (!isOverlayEligible(btn)) return;
  hiddenSwitchHost();
  btn.classList.add("haptic-host");
  const overlay = document.createElement("label");
  overlay.htmlFor = HAPTIC_SWITCH_ID;
  overlay.className = "haptic-hit";
  overlay.setAttribute("aria-hidden", "true");
  btn.append(overlay);
}

function scanSubtree(root: ParentNode): void {
  if (root instanceof Element && isOverlayEligible(root)) {
    attachButtonOverlay(root);
  }
  const buttons = root.querySelectorAll("button");
  for (const btn of buttons) {
    if (isOverlayEligible(btn)) attachButtonOverlay(btn);
  }
}

function installGuards(): void {
  if (guardsInstalled || typeof window === "undefined") return;
  guardsInstalled = true;

  // 1. Capture listener (registered at module load, BEFORE any component's
  //    click-swallow or dice-overlay listener):
  //    - Silences synthetic clicks inside `.haptic` (the hidden switch & its
  //      label) so they never reach moment-swallow or dice-finish handlers.
  //    - Bridges real user taps on `.haptic-hit` overlays onto their host
  //      button synchronously, allowing the label's trusted default action
  //      (iOS 26.5+ Taptic pulse) ONLY when the handler actually called
  //      `haptic()`.
  //    - Tracks trusted clicks inside `.haptic-card-face` labels so our bubble
  //      listener can cancel the switch toggle if scrolling/suppression blocked
  //      the tap.
  window.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;

      // Always absorb the hidden switch's own label/input clicks.
      if (hiddenLabel && hiddenLabel.contains(target)) {
        event.stopImmediatePropagation();
        return;
      }

      if (!(target instanceof Element)) return;

      // Leaf button / card-back overlay: stop the `<label>` click from
      // leaking as a `"LABEL"` target to any later capture listener (like
      // moment swallows or `crawl.spec.ts`), forward a real click to the host
      // button, and let the native `<label>` default action fire iff a haptic
      // was requested.
      if (target.classList.contains("haptic-hit")) {
        event.stopImmediatePropagation();
        const host = target.closest<HTMLElement>("button");
        if (!host) {
          event.preventDefault();
          return;
        }
        ridingDirectTap = true;
        directTapRequested = false;
        try {
          host.dispatchEvent(
            new MouseEvent("click", {
              bubbles: true,
              cancelable: true,
              view: window,
              detail: event.detail || 1,
              clientX: event.clientX,
              clientY: event.clientY,
              button: event.button,
            }),
          );
        } finally {
          ridingDirectTap = false;
        }
        if (!directTapRequested || !enabled) {
          event.preventDefault();
        }
        directTapRequested = false;
        return;
      }

      // Revealed card face (`<label class="study-face haptic-card-face">`):
      // let the click flow through CardFace's scroll guard and Play's card
      // handler; our bubble listener decides whether to permit the switch tick.
      if (target.closest("label.haptic-card-face")) {
        ridingDirectTap = true;
        directTapRequested = false;
      }
    },
    true,
  );

  // 2. Bubble listener for `.haptic-card-face`: runs after React's root
  //    delegation. Cancels the `<label>` default action whenever the card tap
  //    did not request a haptic (e.g. scrolled, suppressed, or haptics off).
  window.addEventListener(
    "click",
    (event) => {
      if (!ridingDirectTap) return;
      const shouldPulse = directTapRequested && enabled;
      ridingDirectTap = false;
      directTapRequested = false;
      if (!shouldPulse) {
        event.preventDefault();
      }
    },
    false,
  );

  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) cancelHaptics();
    });
  }
}

// Install capture/bubble guards immediately on module load (before any React
// component mounts or attaches window click listeners).
installGuards();

/** Whether haptics are currently enabled by user preference. */
export function isHapticsEnabled(): boolean {
  return enabled;
}

/** Enable or disable tactile haptics globally. Mirrors `.haptics-off` on
 * `<html>` so iOS direct-tap overlays become pointer-transparent when off. */
export function setHapticsEnabled(next: boolean): void {
  enabled = next;
  if (!next) cancelHaptics();
  if (typeof document !== "undefined") {
    document.documentElement.classList.toggle("haptics-off", !next);
  }
}

/** Start watching the DOM for interactive buttons to equip with iOS 26.5+
 * direct-tap switch overlays. Safe no-op on non-switch browsers (Android,
 * desktop Chrome/Firefox). */
export function initHaptics(): void {
  installGuards();
  if (typeof document === "undefined" || !hasSwitchSupport()) return;
  hiddenSwitchHost();
  scanSubtree(document.body);
  if (observer || typeof MutationObserver === "undefined") return;
  observer = new MutationObserver((records) => {
    for (const rec of records) {
      for (const node of rec.addedNodes) {
        if (node instanceof Element) scanSubtree(node);
      }
    }
  });
  observer.observe(document.body, { childList: true, subtree: true });
}

/** Stop any active vibration or scheduled follow-up haptic ticks. */
export function cancelHaptics(): void {
  clearScheduled();
  if (hasVibrationSupport()) {
    try {
      navigator.vibrate(0);
    } catch {
      /* blocked or unsupported */
    }
  }
}

function triggerSwitchPulses(
  pattern: HapticPattern,
  suppressFirstProgrammatic: boolean,
): void {
  if (typeof document === "undefined") return;
  const host = hiddenSwitchHost();
  clearScheduled();
  if (!suppressFirstProgrammatic) {
    host.click();
  }
  const followups = IOS_FOLLOWUPS[pattern];
  if (!followups) return;
  for (const delay of followups) {
    const id = window.setTimeout(() => {
      if (!enabled || document.hidden) return;
      host.click();
    }, delay);
    pendingTimers.push(id);
  }
}

/** Play a semantic tactile haptic pattern.
 * - On Android/Chromium: fires the full calibrated vibration pattern.
 * - On iOS 26.5+: rides the active direct-tap `<label>` switch activation.
 * - On iOS 18–26.4: fires the initial switch tick plus any multi-pulse rhythm.
 * Defaults to `"tap"` so legacy `haptic()` calls stay crisp and compatible. */
export function haptic(pattern: HapticPattern = "tap"): void {
  if (!enabled) return;
  if (typeof document !== "undefined" && document.hidden) return;

  // 1. iOS Safari switch backend (18–26.4 programmatic + 26.5+ direct tap).
  if (hasSwitchSupport()) {
    if (ridingDirectTap) {
      directTapRequested = true;
      // First pulse rides the trusted `<label>` default action; schedule any
      // multi-pulse follow-ups for iOS 18–26.4 (harmless no-op on 26.5+).
      triggerSwitchPulses(pattern, true);
    } else {
      triggerSwitchPulses(pattern, false);
    }
    return;
  }

  // 2. Android / Web Vibration API backend.
  if (hasVibrationSupport()) {
    try {
      navigator.vibrate(VIBRATE_PATTERNS[pattern]);
    } catch {
      /* blocked before gesture or unsupported */
    }
  }
}

/** Energy-scaled physics bounce micro-vibration for 3D dice impacts, coin
 * bounces/rim-spiral ticks, and Poké Ball capture wobbles. Rate-limited so
 * clustered physics contacts stay distinct and crisp. */
export function hapticBounce(energy: number): void {
  if (!enabled) return;
  if (typeof document !== "undefined" && document.hidden) return;
  // Physics callbacks run on rAF outside a user tap, so only the Vibration API
  // can deliver them; skip DOM switch work on iOS.
  if (!hasVibrationSupport() || hasSwitchSupport()) return;
  const now =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  if (now - lastBounceAt < MIN_BOUNCE_GAP_MS) return;
  lastBounceAt = now;
  const clamped = Math.max(0, Math.min(1, energy));
  const ms = Math.round(8 + clamped * 18);
  try {
    navigator.vibrate(ms);
  } catch {
    /* blocked or unsupported */
  }
}

/** Reset internal state (for unit tests only). */
export function _resetHapticsForTests(): void {
  clearScheduled();
  observer?.disconnect();
  observer = null;
  hiddenLabel?.remove();
  hiddenLabel = null;
  enabled = true;
  lastBounceAt = -Infinity;
  ridingDirectTap = false;
  directTapRequested = false;
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove("haptics-off");
    document.querySelectorAll(".haptic-hit").forEach((el) => el.remove());
    document
      .querySelectorAll(".haptic-host")
      .forEach((el) => el.classList.remove("haptic-host"));
  }
}
