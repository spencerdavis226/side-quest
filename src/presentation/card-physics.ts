// Pure gesture physics helpers for continuous swipe-to-discard and
// interactive drag-to-flip. Display/interaction math only; never touches
// game state or randomness.

export interface DragSample {
  x: number;
  y: number;
  t: number;
}

export interface SwipeVerdict {
  commit: boolean;
  dir: 1 | -1;
  vx: number;
  vy: number;
}

/** Rolling velocity in px/ms computed over recent pointer samples (last 75ms). */
export function computeVelocity(samples: readonly DragSample[]): {
  vx: number;
  vy: number;
} {
  if (samples.length < 2) return { vx: 0, vy: 0 };
  const last = samples[samples.length - 1];
  let first = samples[0];
  for (let i = samples.length - 2; i >= 0; i--) {
    first = samples[i];
    if (last.t - first.t >= 60) break;
  }
  const dt = Math.max(1, last.t - first.t);
  return {
    vx: (last.x - first.x) / dt,
    vy: (last.y - first.y) / dt,
  };
}

/** Decide whether a released horizontal swipe commits to discarding the card. */
export function evaluateSwipeDiscard(
  dx: number,
  samples: readonly DragSample[],
): SwipeVerdict {
  const { vx, vy } = computeVelocity(samples);
  const dir: 1 | -1 = dx >= 0 ? 1 : -1;
  const fastFlick = Math.abs(dx) >= 44 && Math.abs(vx) >= 0.5 && vx * dx > 0;
  const farDrag = Math.abs(dx) >= 84;
  return {
    commit: farDrag || fastFlick,
    dir,
    vx,
    vy,
  };
}

/** Map horizontal drag distance on a face-down card to a 3D turn angle (0..180deg). */
export function dragToFlipAngle(dx: number, cardWidth: number): number {
  const width = Math.max(160, cardWidth);
  const progress = Math.min(1, Math.max(0, Math.abs(dx) / (width * 0.72)));
  return progress * 180;
}

/** Decide whether releasing an interactive drag-to-flip commits the reveal. */
export function evaluateDragFlip(angleDeg: number, vx: number): boolean {
  return angleDeg >= 55 || (angleDeg >= 24 && Math.abs(vx) >= 0.45);
}
