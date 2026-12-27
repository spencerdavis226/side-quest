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

type TiltListener = (v: TiltVector) => void;

const listeners = new Set<TiltListener>();
let current: TiltVector = { nx: 0, ny: 0 };
let pointerTilt: TiltVector | null = null;
let gyroTilt: TiltVector | null = null;
let gyroEnabled = false;
let gyroZero: { beta: number; gamma: number } | null = null;
let gyroBound = false;
let floatFrame = 0;

function emit(nx: number, ny: number) {
  const cx = Math.max(-1, Math.min(1, nx));
  const cy = Math.max(-1, Math.min(1, ny));
  current = { nx: cx, ny: cy };
  for (const fn of listeners) fn(current);
}

/** Current normalized tilt vector in [-1, 1]. */
export function getTilt(): TiltVector {
  return current;
}

/** Subscribe to live tilt updates (used by RareFoil WebGL2 uTilt uniform). */
export function subscribeTilt(fn: TiltListener): () => void {
  listeners.add(fn);
  fn(current);
  return () => {
    listeners.delete(fn);
  };
}

/** Set active pointer tilt (`null` clears pointer override). */
export function setPointerTilt(v: TiltVector | null) {
  pointerTilt = v;
  if (v) emit(v.nx, v.ny);
  else if (gyroTilt) emit(gyroTilt.nx, gyroTilt.ny);
  else emit(0, 0);
}

/** Whether this browser/device exposes DeviceOrientationEvent. */
export function supportsGyro(): boolean {
  return typeof window !== "undefined" && "DeviceOrientationEvent" in window;
}

type IOSOrientationEvent = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<"granted" | "denied">;
};

/** Request iOS Safari permission if needed (must be called inside a tap). */
export async function requestGyroPermission(): Promise<boolean> {
  if (!supportsGyro()) return false;
  const DOE = window.DeviceOrientationEvent as IOSOrientationEvent;
  if (typeof DOE.requestPermission === "function") {
    try {
      const result = await DOE.requestPermission();
      return result === "granted";
    } catch {
      return false;
    }
  }
  return true;
}

function onOrientation(event: DeviceOrientationEvent) {
  if (!gyroEnabled || stillMotion()) return;
  const beta = event.beta;
  const gamma = event.gamma;
  if (beta === null || gamma === null) return;
  if (!gyroZero) gyroZero = { beta, gamma };
  // Gently recenter baseline so shifting posture never pegs the card to an edge.
  gyroZero.beta += (beta - gyroZero.beta) * 0.008;
  gyroZero.gamma += (gamma - gyroZero.gamma) * 0.008;
  const nx = Math.max(-1, Math.min(1, (gamma - gyroZero.gamma) / 22));
  const ny = Math.max(-1, Math.min(1, (beta - gyroZero.beta) / 22));
  gyroTilt = { nx, ny };
  if (!pointerTilt) emit(nx, ny);
}

/** Enable or disable gyroscope tilt listener. */
export function setGyroEnabled(on: boolean) {
  gyroEnabled = on && supportsGyro();
  gyroZero = null;
  if (!gyroEnabled) {
    gyroTilt = null;
    if (!pointerTilt) emit(0, 0);
    if (gyroBound && typeof window !== "undefined") {
      window.removeEventListener("deviceorientation", onOrientation);
      gyroBound = false;
    }
    return;
  }
  if (!gyroBound && typeof window !== "undefined") {
    gyroBound = true;
    window.addEventListener("deviceorientation", onOrientation, {
      passive: true,
    });
  }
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
        const nx = Math.sin(s * 0.85) * 0.22 + Math.cos(s * 0.43) * 0.1;
        const ny = Math.cos(s * 0.67) * 0.2 + Math.sin(s * 0.37) * 0.08;
        emit(nx, ny);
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
