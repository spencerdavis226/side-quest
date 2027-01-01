// Tactile haptics engine (upgraded 2026-12-31).
//
// Delivers prevalent, weight-calibrated physical feedback across platforms:
// 1. Android / Chromium (`navigator.vibrate`): rich, punchy millisecond
//    choreography for UI taps, 3-beat card flips (lift -> mid-flip snap ->
//    tabletop land), 4-card deal riffles, physics-synced 3D dice/coin/ball
//    bounces (12–38 ms), fuse heartbeats & explosions, and hero fanfares.
// 2. iOS Safari 18–26.4 (`<input type="checkbox" switch>`): synchronous
//    Taptic Engine ticks on every tap plus choreographed multi-pulse rhythms
//    (3-beat card flips, 4-beat deal riffles, double/triple pulses) AND live
//    physics-synced dice/coin/ball bounce ticks inside the gesture window.
// 3. iOS Safari 26.5+ / iOS 27 (WebKit bug 309082): Apple restricted Taptic
//    ticks to direct physical user taps on a switch or its `<label>`. On
//    Safari 26.5+, eligible leaf buttons and `.card-back` receive a transparent
//    `<label for="sq-haptic-direct" class="haptic-hit">` overlay whose click
//    listener runs on the `<label>` itself (never blocked in `window` capture)
//    so WebKit's native switch activation fires on every real tap, while active
//    `CardFace` renders as `<label for="sq-haptic-direct" class="haptic-card-face">`
//    preserving native scrolling on long rules.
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

/** Shared ID for the hidden programmatic switch (`.haptic input[switch]`). */
export const HAPTIC_SWITCH_ID = "sq-haptic-switch";

/** Separate ID for the iOS 26.5+ direct-tap `<label>` switch so direct taps
 * and programmatic multi-pulse ticks never fight or double-cancel each other. */
export const HAPTIC_DIRECT_SWITCH_ID = "sq-haptic-direct";

const VIBRATE_PATTERNS: Readonly<Record<HapticPattern, number | number[]>> = {
  tick: 12,
  tap: 18,
  select: [16, 20, 12],
  // 3-beat choreography synced to the 560ms card flip: lift -> 50% snap -> land.
  flip: [20, 210, 26, 200, 14],
  discard: [18, 48, 12],
  // 4-card riffle matching the procedural deal foley.
  deal: [12, 34, 12, 34, 14, 34, 20],
  roll: [22, 24, 18],
  success: [18, 38, 32],
  heavy: [38, 30, 22],
  warning: [22, 42, 22],
  error: [30, 40, 30, 40, 46],
  fanfare: [18, 34, 22, 34, 28, 42, 54],
  boom: [75, 32, 55, 28, 38],
};

/** Additional follow-up tick delays (ms) on iOS 18–26.4 after the initial tick. */
const IOS_FOLLOWUPS: Readonly<Partial<Record<HapticPattern, readonly number[]>>> = {
  flip: [220, 450],
  discard: [56],
  deal: [55, 110, 170],
  roll: [52],
  success: [58],
  heavy: [50],
  warning: [62],
  error: [54, 110],
  fanfare: [54, 112],
  boom: [50, 106],
};

/** Minimum spacing (ms) between consecutive physics bounce vibrations. */
const MIN_BOUNCE_GAP_VIBRATE_MS = 26;
const MIN_BOUNCE_GAP_SWITCH_MS = 42;

/** Safari 18+ exposes the `switch` property on `HTMLInputElement`. */
export function hasSwitchSupport(): boolean {
  return (
    typeof HTMLInputElement !== "undefined" &&
    "switch" in HTMLInputElement.prototype
  );
}

/** True on Safari/iOS 26.5+ (including iOS 27+), where Apple requires a real
 * direct tap on a switch or its `<label>` to fire the Taptic Engine. */
export function needsDirectTapOverlay(): boolean {
  if (!hasSwitchSupport() || typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const ver =
    /Version\/(\d+)\.(\d+)/.exec(ua) ?? /OS (\d+)_(\d+)/.exec(ua);
  if (!ver) return false;
  const major = Number(ver[1]);
  const minor = Number(ver[2]);
  return major > 26 || (major === 26 && minor >= 5);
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
let directLabel: HTMLLabelElement | null = null;
let pendingTimers: number[] = [];
let lastBounceAt = -Infinity;

let guardsInstalled = false;
let observer: MutationObserver | null = null;

function clearScheduled(): void {
  if (!pendingTimers.length) return;
  for (const id of pendingTimers) window.clearTimeout(id);
  pendingTimers = [];
}

function createHiddenSwitch(className: string, id: string): HTMLLabelElement {
  const lbl = document.createElement("label");
  lbl.className = className;
  lbl.setAttribute("aria-hidden", "true");
  const input = document.createElement("input");
  input.id = id;
  input.type = "checkbox";
  input.setAttribute("switch", "");
  input.tabIndex = -1;
  lbl.append(input);
  document.body.append(lbl);
  return lbl;
}

function hiddenSwitchHost(): HTMLLabelElement {
  if (hiddenLabel && hiddenLabel.isConnected) return hiddenLabel;
  hiddenLabel = createHiddenSwitch("haptic", HAPTIC_SWITCH_ID);
  return hiddenLabel;
}

function directSwitchHost(): HTMLLabelElement {
  if (directLabel && directLabel.isConnected) return directLabel;
  directLabel = createHiddenSwitch("haptic haptic-direct", HAPTIC_DIRECT_SWITCH_ID);
  return directLabel;
}

/** Whether a button should receive an invisible iOS 26.5+ direct-tap overlay. */
function isOverlayEligible(el: Element): el is HTMLButtonElement {
  if (!(el instanceof HTMLButtonElement)) return false;
  if (
    el.classList.contains("game-card") ||
    el.classList.contains("card-hold") ||
    el.hasAttribute("data-haptic-skip")
  )
    return false;
  if (el.querySelector(":scope > .haptic-hit")) return false;
  if (el.querySelector("button, a, input, select, textarea, label"))
    return false;
  return true;
}

/** Attach a direct-tap `<label>` listener directly on the overlay element so
 * the trusted tap reaches `<label>` cleanly (firing iOS 26.5+'s Taptic Engine
 * on default activation) before forwarding the click to the host `<button>`. */
function bindOverlayClick(overlay: HTMLLabelElement): void {
  overlay.addEventListener("click", (event) => {
    const host = overlay.closest<HTMLElement>("button");
    if (!enabled || !host) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    // Stop bubbling past the overlay so the host button doesn't fire twice,
    // while leaving defaultPrevented=false so WebKit toggles `#sq-haptic-direct`.
    event.stopPropagation();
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
  });
}

function attachButtonOverlay(btn: HTMLButtonElement): void {
  if (!isOverlayEligible(btn)) return;
  directSwitchHost();
  btn.classList.add("haptic-host");
  const overlay = document.createElement("label");
  overlay.htmlFor = HAPTIC_DIRECT_SWITCH_ID;
  overlay.className = "haptic-hit";
  overlay.setAttribute("aria-hidden", "true");
  bindOverlayClick(overlay);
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

  // Capture listener registered at module load (before any moment-swallow or
  // dice-overlay listener): silently absorbs synthetic clicks on the hidden
  // switch hosts so they never leak to game handlers.
  window.addEventListener(
    "click",
    (event) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        (hiddenLabel && hiddenLabel.contains(target)) ||
        (directLabel && directLabel.contains(target))
      ) {
        event.stopImmediatePropagation();
      }
    },
    true,
  );

  // Bubble guard for `.haptic-card-face` & `.haptic-card-back`: prevents the
  // direct-tap switch toggle whenever haptics are disabled.
  window.addEventListener(
    "click",
    (event) => {
      if (enabled) return;
      const target = event.target;
      if (
        target instanceof Element &&
        target.closest("label.haptic-card-face, label.haptic-card-back")
      ) {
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

// Install capture guard immediately on module load (before any React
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

/** Prepare switch hosts and (on Safari 26.5+) attach direct-tap switch
 * overlays to interactive buttons. */
export function initHaptics(): void {
  installGuards();
  if (typeof document === "undefined" || !hasSwitchSupport()) return;
  hiddenSwitchHost();
  if (!needsDirectTapOverlay()) return;
  directSwitchHost();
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

function triggerSwitchPulses(pattern: HapticPattern): void {
  if (typeof document === "undefined") return;
  const host = hiddenSwitchHost();
  clearScheduled();
  host.click();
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
 * - On Android/Chromium: fires the full calibrated vibration choreography.
 * - On iOS 18–26.4: fires the synchronous switch tick + multi-beat follow-ups.
 * - On iOS 26.5+: direct-tap overlays fire the native Taptic tick while this
 *   still fires cleanly for any gesture-permitted follow-ups. */
export function haptic(pattern: HapticPattern = "tap"): void {
  if (!enabled) return;
  if (typeof document !== "undefined" && document.hidden) return;

  if (hasSwitchSupport()) {
    triggerSwitchPulses(pattern);
    return;
  }

  if (hasVibrationSupport()) {
    try {
      navigator.vibrate(VIBRATE_PATTERNS[pattern]);
    } catch {
      /* blocked before gesture or unsupported */
    }
  }
}

/** Energy-scaled physics bounce vibration for every 3D dice bounce, wall
 * rebound, die-to-die clack, coin bounce/spiral, and Poké Ball landing/wobble.
 * Fires on BOTH Android (`navigator.vibrate`, 12–38 ms) and iOS Safari
 * (switch tick + double-tick on heavy slams `energy >= 0.72`). */
export function hapticBounce(energy: number): void {
  if (!enabled) return;
  if (typeof document !== "undefined" && document.hidden) return;
  const clamped = Math.max(0, Math.min(1, energy));
  const now =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  if (hasSwitchSupport()) {
    if (now - lastBounceAt < MIN_BOUNCE_GAP_SWITCH_MS) return;
    lastBounceAt = now;
    if (typeof document === "undefined") return;
    const host = hiddenSwitchHost();
    host.click();
    if (clamped >= 0.72) {
      const id = window.setTimeout(() => {
        if (!enabled || document.hidden) return;
        host.click();
      }, 38);
      pendingTimers.push(id);
    }
    return;
  }

  if (hasVibrationSupport()) {
    if (now - lastBounceAt < MIN_BOUNCE_GAP_VIBRATE_MS) return;
    lastBounceAt = now;
    const ms = Math.round(12 + clamped * 26);
    try {
      navigator.vibrate(ms);
    } catch {
      /* blocked or unsupported */
    }
  }
}

/** Reset internal state (for unit tests only). */
export function _resetHapticsForTests(): void {
  clearScheduled();
  observer?.disconnect();
  observer = null;
  hiddenLabel?.remove();
  hiddenLabel = null;
  directLabel?.remove();
  directLabel = null;
  enabled = true;
  lastBounceAt = -Infinity;
  if (typeof document !== "undefined") {
    document.documentElement.classList.remove("haptics-off");
    document.querySelectorAll(".haptic-hit").forEach((el) => el.remove());
    document
      .querySelectorAll(".haptic-host")
      .forEach((el) => el.classList.remove("haptic-host"));
  }
}
