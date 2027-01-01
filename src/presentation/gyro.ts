// Unified card tilt & lighting bus: combines pointer hover/press, optional
// mobile gyroscope (DeviceOrientationEvent), and a subtle Balatro-style
// organic idle float. Publishes normalized tilt (nx, ny) in [-1, 1] directly
// to subscribers (Play's card CSS vars + RareFoil WebGL2 uniform) with zero
// React re-renders.

import { stillMotion } from "./motion";

export interface TiltVector {
  /** Normalized horizontal tilt in [-1, 1] (right = +1). */
  nx: number;
  /** Normalized vertical tilt in [-1, 1] (down = +1). */
  ny: number;
}

export type TiltSource = "gyro" | "pointer" | "idle" | "none";

type TiltListener = (v: TiltVector, source: TiltSource) => void;

/** Degrees of wrist tilt needed for full normalized deflection (±1). */
const GYRO_FULL_SCALE_DEG = 28;
/** Time constant (seconds) for resting posture baseline drift. */
const GYRO_DRIFT_TAU_S = 12;
/** Low-pass smoothing time constant (seconds) for weighty, jitter-free 60fps tilt. */
const GYRO_SMOOTH_TAU_S = 0.1;

const listeners = new Set<TiltListener>();
let current: TiltVector = { nx: 0, ny: 0 };
let currentSource: TiltSource = "none";
let pointerTilt: TiltVector | null = null;
let gyroTilt: TiltVector | null = null;
let gyroEnabled = false;
let gyroZero: { roll: number; pitch: number } | null = null;
let gyroLastTime = 0;
let gyroBound = false;
let gyroEventSeen = false;
let iosPermissionGranted = false;
let iosAutoPrompted = false;
let floatFrame = 0;

function emit(nx: number, ny: number, source: TiltSource) {
  const cx = Math.max(-1, Math.min(1, nx));
  const cy = Math.max(-1, Math.min(1, ny));
  current = { nx: cx, ny: cy };
  currentSource = source;
  for (const fn of listeners) fn(current, currentSource);
}

/** Current normalized tilt vector in [-1, 1]. */
export function getTilt(): TiltVector {
  return current;
}

/** Active source driving the current tilt vector. */
export function getTiltSource(): TiltSource {
  return currentSource;
}

/** Subscribe to live tilt updates (Play card CSS vars + RareFoil WebGL2 uniform). */
export function subscribeTilt(fn: TiltListener): () => void {
  listeners.add(fn);
  fn(current, currentSource);
  return () => {
    listeners.delete(fn);
  };
}

/** Set active pointer tilt (`null` clears pointer override). */
export function setPointerTilt(v: TiltVector | null) {
  pointerTilt = v;
  if (v) emit(v.nx, v.ny, "pointer");
  else if (gyroTilt) emit(gyroTilt.nx, gyroTilt.ny, "gyro");
  else emit(0, 0, "none");
}

/** Whether this browser/device exposes DeviceOrientationEvent. */
export function supportsGyro(): boolean {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window;
}

type IOSOrientationEvent = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

function needsIOSPermission(): boolean {
  if (!supportsGyro()) return false;
  const DOE = window.DeviceOrientationEvent as IOSOrientationEvent;
  return typeof DOE.requestPermission === "function";
}

/** Whether gyroscope events are currently permitted for this page session
 * (always true on non-iOS browsers; on iOS true once explicitly granted or
 * once a sensor event arrives without prompting). */
export function hasGyroPermission(): boolean {
  if (!supportsGyro()) return false;
  return !needsIOSPermission() || iosPermissionGranted || gyroEventSeen;
}

/** Request iOS Safari permission if needed (must be called synchronously
 * inside a user tap). */
export async function requestGyroPermission(): Promise<boolean> {
  if (!supportsGyro()) return false;
  const DOE = window.DeviceOrientationEvent as IOSOrientationEvent;
  if (typeof DOE.requestPermission === "function") {
    try {
      const result = await DOE.requestPermission();
      const granted = result === "granted";
      if (granted) iosPermissionGranted = true;
      return granted;
    } catch {
      return false;
    }
  }
  return true;
}

/** Request iOS Safari motion permission at most once per page session when
 * starting a game (called synchronously inside the Play / Play again tap when
 * Motion tilt is enabled). Never prompts if already permitted or already asked. */
export function requestGyroPermissionOnStart(): Promise<boolean> {
  if (!supportsGyro() || hasGyroPermission()) {
    return Promise.resolve(hasGyroPermission());
  }
  if (iosAutoPrompted) return Promise.resolve(false);
  iosAutoPrompted = true;
  return requestGyroPermission().then((ok) => {
    if (ok && gyroEnabled) {
      if (gyroBound) unbindOrientationListener();
      bindOrientationListener();
    }
    return ok;
  });
}

/** Reset internal gyro permission/session flags (for unit tests only). */
export function _resetGyroForTests() {
  setGyroEnabled(false);
  gyroEventSeen = false;
  iosPermissionGranted = false;
  iosAutoPrompted = false;
}

/** Current screen rotation in degrees (0, 90, 180, 270). */
function screenAngle(): number {
  if (typeof window === "undefined") return 0;
  const so = window.screen?.orientation?.angle;
  if (typeof so === "number" && Number.isFinite(so)) {
    return ((Math.round(so / 90) * 90) % 360 + 360) % 360;
  }
  const legacy = (window as Window & { orientation?: number }).orientation;
  if (typeof legacy === "number" && Number.isFinite(legacy)) {
    return ((Math.round(legacy / 90) * 90) % 360 + 360) % 360;
  }
  return window.matchMedia?.("(orientation: landscape)").matches ? 90 : 0;
}

/** Map device-frame (beta, gamma) into screen-aligned (roll, pitch) degrees
 * so tilting left/right and top/bottom always match the visible card in both
 * portrait and landscape orientations. */
export function mapOrientationAngles(
  beta: number,
  gamma: number,
  angle: number,
): { roll: number; pitch: number } {
  const norm = ((Math.round(angle / 90) * 90) % 360 + 360) % 360;
  if (norm === 90) return { roll: beta, pitch: -gamma };
  if (norm === 270) return { roll: -beta, pitch: gamma };
  if (norm === 180) return { roll: -gamma, pitch: -beta };
  return { roll: gamma, pitch: beta };
}

/** Shortest signed angular difference (degrees) in [-180, 180]. */
function wrapDelta(value: number, base: number): number {
  let d = value - base;
  while (d > 180) d -= 360;
  while (d < -180) d += 360;
  return d;
}

/** Reset the gyroscope resting posture baseline (e.g. after rotating device). */
export function recenterGyro() {
  gyroZero = null;
  gyroLastTime = 0;
}

function onOrientationChange() {
  recenterGyro();
}

function bindOrientationListener() {
  if (gyroBound || typeof window === "undefined") return;
  gyroBound = true;
  window.addEventListener("deviceorientation", onOrientation, {
    passive: true,
  });
  window.addEventListener("orientationchange", onOrientationChange, {
    passive: true,
  });
  window.screen?.orientation?.addEventListener?.("change", onOrientationChange);
}

function unbindOrientationListener() {
  if (!gyroBound || typeof window === "undefined") return;
  gyroBound = false;
  window.removeEventListener("deviceorientation", onOrientation);
  window.removeEventListener("orientationchange", onOrientationChange);
  window.screen?.orientation?.removeEventListener?.(
    "change",
    onOrientationChange,
  );
}

function onOrientation(event: DeviceOrientationEvent) {
  if (!gyroEnabled || stillMotion()) return;
  const beta = event.beta;
  const gamma = event.gamma;
  if (beta === null || gamma === null) return;
  if (!gyroEventSeen) {
    gyroEventSeen = true;
  }
  const { roll, pitch } = mapOrientationAngles(beta, gamma, screenAngle());
  const now = performance.now();
  const dt =
    gyroLastTime > 0
      ? Math.min(0.1, Math.max(0.004, (now - gyroLastTime) / 1000))
      : 1 / 60;
  gyroLastTime = now;
  if (!gyroZero) {
    gyroZero = { roll, pitch };
    gyroTilt = { nx: 0, ny: 0 };
    if (!pointerTilt) emit(0, 0, "gyro");
    return;
  }
  const dRoll = wrapDelta(roll, gyroZero.roll);
  const dPitch = wrapDelta(pitch, gyroZero.pitch);
  const rawX = Math.max(-1, Math.min(1, dRoll / GYRO_FULL_SCALE_DEG));
  const rawY = Math.max(-1, Math.min(1, dPitch / GYRO_FULL_SCALE_DEG));
  // Very slow posture recentering, further damped while actively tilting so
  // holding a tilted angle to admire the card never drifts back to flat.
  const holding = Math.hypot(rawX, rawY) > 0.22;
  const driftAlpha =
    (1 - Math.exp(-dt / GYRO_DRIFT_TAU_S)) * (holding ? 0.2 : 1);
  gyroZero.roll += dRoll * driftAlpha;
  gyroZero.pitch += dPitch * driftAlpha;

  // Low-pass filter sensor noise while keeping response smooth (~100ms).
  const prev = gyroTilt ?? { nx: 0, ny: 0 };
  const smooth = 1 - Math.exp(-dt / GYRO_SMOOTH_TAU_S);
  const nx = prev.nx + (rawX - prev.nx) * smooth;
  const ny = prev.ny + (rawY - prev.ny) * smooth;
  gyroTilt = { nx, ny };
  if (!pointerTilt) emit(nx, ny, "gyro");
}

/** Enable or disable gyroscope tilt listener. Never triggers an unsolicited
 * iOS permission dialog; on iOS, permission is requested solely via an
 * explicit tap on the Motion tilt menu toggle. */
export function setGyroEnabled(on: boolean) {
  gyroEnabled = on && supportsGyro();
  recenterGyro();
  if (!gyroEnabled) {
    gyroTilt = null;
    unbindOrientationListener();
    if (!pointerTilt) emit(0, 0, "none");
    return;
  }
  // Re-bind cleanly so newly granted iOS sessions start receiving events right away.
  if (gyroBound) unbindOrientationListener();
  bindOrientationListener();
}

/** Start subtle Balatro-style organic idle float when no pointer/gyro is active.
 * Returns a stop function. Automatically quiet under Reduced Motion or hidden tab. */
export function startIdleFloat(onTick: (v: TiltVector) => void): () => void {
  if (stillMotion()) return () => {};
  let active = true;
  const t0 = performance.now();
  let last = 0;
  const loop = (now: number) => {
    if (!active) return;
    // Cap idle float updates to ~30fps so battery impact is negligible.
    if (now - last >= 33) {
      last = now;
      if (!document.hidden && !pointerTilt && !gyroTilt && !stillMotion()) {
        const s = (now - t0) / 1000;
        const nx = Math.sin(s * 0.85) * 0.16 + Math.cos(s * 0.43) * 0.06;
        const ny = Math.cos(s * 0.67) * 0.14 + Math.sin(s * 0.37) * 0.05;
        emit(nx, ny, "idle");
        onTick(current);
      }
    }
    floatFrame = requestAnimationFrame(loop);
  };
  floatFrame = requestAnimationFrame(loop);
  return () => {
    active = false;
    cancelAnimationFrame(floatFrame);
  };
}
