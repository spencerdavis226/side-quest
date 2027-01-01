export interface DiceImpact {
  frame: number;
  die: number;
  hit: "table" | "wall" | "die";
  energy: number;
  x: number;
  y: number;
  z: number;
}

export interface SimplePose {
  position: { x: number; y: number; z: number };
}

/** Pure single-pass collision analyzer over recorded Cannon frames: detects
 * table bounces, wall rebounds, and die-to-die clacks without touching physics. */
export function detectDiceImpacts(
  frames: readonly (readonly SimplePose[])[],
): DiceImpact[] {
  if (frames.length < 3 || !frames[0]?.length) return [];
  const count = frames[0].length;
  const impacts: DiceImpact[] = [];
  const lastHit = new Int32Array(count).fill(-10);

  for (let f = 1; f < frames.length - 1; f++) {
    const prev = frames[f - 1];
    const curr = frames[f];
    const next = frames[f + 1];
    for (let i = 0; i < count; i++) {
      if (f - lastHit[i] < 3) continue;
      const p0 = prev[i].position;
      const p1 = curr[i].position;
      const p2 = next[i].position;
      const dvx = p2.x - p1.x - (p1.x - p0.x);
      const dvy = p2.y - p1.y - (p1.y - p0.y);
      const dvz = p2.z - p1.z - (p1.z - p0.z);
      const vz0 = p1.z - p0.z;

      // Table bounce: falling and kicked upward near the surface (catches
      // heavy slams through crisp late-roll settle hops).
      if (vz0 < -0.3 && dvz > 0.85 && p1.z < 140) {
        const energy = Math.min(1, Math.max(0.14, dvz / 15));
        impacts.push({
          frame: f,
          die: i,
          hit: "table",
          energy,
          x: p1.x,
          y: p1.y,
          z: p1.z,
        });
        lastHit[i] = f;
        continue;
      }

      // Wall rebound: sharp horizontal velocity reversal.
      const vx0 = p1.x - p0.x;
      const vx1 = p2.x - p1.x;
      const vy0 = p1.y - p0.y;
      const vy1 = p2.y - p1.y;
      const wallX = vx0 * vx1 < 0 && Math.abs(dvx) > 2.4;
      const wallY = vy0 * vy1 < 0 && Math.abs(dvy) > 2.4;
      if (wallX || wallY) {
        const mag = Math.hypot(dvx, dvy);
        impacts.push({
          frame: f,
          die: i,
          hit: "wall",
          energy: Math.min(1, Math.max(0.18, mag / 18)),
          x: p1.x,
          y: p1.y,
          z: p1.z,
        });
        lastHit[i] = f;
        continue;
      }

      // Die-to-die clack: close pair with mutual horizontal impulse.
      if (count > 1) {
        for (let j = i + 1; j < count; j++) {
          if (f - lastHit[j] < 3) continue;
          const q1 = curr[j].position;
          const dist = Math.hypot(p1.x - q1.x, p1.y - q1.y, p1.z - q1.z);
          if (dist < 130) {
            const impulse = Math.hypot(dvx, dvy, dvz);
            if (impulse > 2.8) {
              impacts.push({
                frame: f,
                die: i,
                hit: "die",
                energy: Math.min(1, Math.max(0.2, impulse / 16)),
                x: (p1.x + q1.x) / 2,
                y: (p1.y + q1.y) / 2,
                z: (p1.z + q1.z) / 2,
              });
              lastHit[i] = f;
              lastHit[j] = f;
              break;
            }
          }
        }
      }
    }
  }
  return impacts;
}

export type RollDrama = "crit" | "fumble" | "doubles";

/** Classify whether a committed roll deserves dramatic final-tumble slow-mo. */
export function dramaForRoll(
  sides: number,
  values: readonly number[],
): RollDrama | null {
  if (sides === 20 && values.length === 1) {
    if (values[0] === 20) return "crit";
    if (values[0] === 1) return "fumble";
  }
  if (sides === 6 && values.length === 2 && values[0] === values[1]) {
    return "doubles";
  }
  return null;
}

/** Monotonic playback clock warp: linear without drama; with drama, stretches
 * the final 18% tumble into ~0.30x bullet-time so the face reveal lands with weight. */
export function warpProgress(raw: number, hasDrama: boolean): number {
  const t = Math.max(0, Math.min(1, raw));
  if (!hasDrama) return t;
  const split = 0.62;
  const splitPos = 0.82;
  if (t <= split) return (t / split) * splitPos;
  const u = (t - split) / (1 - split);
  // Smooth ease-out deceleration onto the final face.
  const eased = 1 - Math.pow(1 - u, 1.85);
  return splitPos + (1 - splitPos) * eased;
}

/** Replay the library's own pre-simulation, so timing can change without
 * changing collisions or the face it chose. No second physics simulation. */
export function installTrajectoryPlayback(
  box: any,
  paintShadows: () => void,
  onImpact?: (impact: DiceImpact) => void,
) {
  type Pose = { position: any; quaternion: any };
  let frames: Pose[][] = [];
  let impacts: DiceImpact[] = [];
  let nextImpact = 0;
  let frame = 0;
  let disposed = false;
  let fast = false;
  let drama: RollDrama | null = null;
  let fail: (error: unknown) => void = () => {};
  const failure = new Promise<never>((_resolve, reject) => {
    fail = reject;
  });
  const capture = (): Pose[] =>
    box.diceList.map((die: any) => ({
      position: die.position.clone().copy(die.body.position),
      quaternion: die.quaternion.clone().copy(die.body.quaternion),
    }));
  const simulate = box.simulateThrow.bind(box);
  box.simulateThrow = () => {
    frames = [capture()];
    const step = box.world.step;
    box.world.step = function (...args: unknown[]) {
      step.apply(this, args);
      frames.push(capture());
    };
    try {
      simulate();
    } finally {
      box.world.step = step;
    }
    // Remove the sleep timer's stationary tail, retaining the final rest pose.
    while (frames.length > 2) {
      const a = frames[frames.length - 2],
        b = frames[frames.length - 1];
      if (
        a.some(
          (pose, i) =>
            pose.position.distanceTo(b[i].position) > 0.03 ||
            Math.abs(pose.quaternion.dot(b[i].quaternion)) < 0.999999,
        )
      )
        break;
      frames.splice(frames.length - 2, 1);
    }
    impacts = onImpact ? detectDiceImpacts(frames) : [];
    nextImpact = 0;
  };
  box.animateThrow = (_id: number, complete: () => void) => {
    const baseDuration = Math.min(
      2600,
      Math.max(1500, (frames.length * 1000) / 60),
    );
    const hasDrama = !!drama && !fast;
    const duration = hasDrama ? Math.min(3100, baseDuration + 520) : baseDuration;
    const started = performance.now();
    let acceleratedAt = 0,
      acceleratedFrom = 0,
      progress = 0;
    const paint = (now: number) => {
      if (disposed) return;
      if (fast && !acceleratedAt) {
        acceleratedAt = now;
        acceleratedFrom = progress;
      }
      if (acceleratedAt) {
        progress = Math.max(
          0,
          Math.min(
            1,
            acceleratedFrom +
              ((1 - acceleratedFrom) * (now - acceleratedAt)) / 240,
          ),
        );
      } else {
        const raw = Math.max(0, Math.min(1, (now - started) / duration));
        progress = warpProgress(raw, hasDrama);
      }
      const position = progress * (frames.length - 1);
      const lower = Math.floor(position),
        upper = Math.min(lower + 1, frames.length - 1);
      for (let i = 0; i < box.diceList.length; i++) {
        const die = box.diceList[i],
          a = frames[lower][i],
          b = frames[upper][i];
        die.position.lerpVectors(a.position, b.position, position - lower);
        die.quaternion.slerpQuaternions(
          a.quaternion,
          b.quaternion,
          position - lower,
        );
        die.body.position.copy(die.position);
        die.body.quaternion.copy(die.quaternion);
      }
      if (onImpact && nextImpact < impacts.length) {
        let fired = 0;
        while (
          nextImpact < impacts.length &&
          impacts[nextImpact].frame <= position
        ) {
          const hit = impacts[nextImpact++];
          // Cap simultaneous bursts during fast-forward skip.
          if (!fast || fired === 0) {
            onImpact(hit);
            fired++;
          }
        }
      }
      box.renderer.render(box.scene, box.camera);
      paintShadows();
      if (progress < 1) frame = requestAnimationFrame(tick);
      else {
        frame = 0;
        box.running = box.rolling = false;
        // Upstream clears result history when it swaps a forced face. Its
        // normal replay stores that face at rest; do the same at our endpoint.
        for (const die of box.diceList) {
          die.result = [];
          die.storeRolledValue("forced");
        }
        complete.call(box);
      }
    };
    const tick = (now: number) => {
      try {
        paint(now);
      } catch (error) {
        fail(error);
      }
    };
    frame = requestAnimationFrame(tick);
  };
  return {
    failure,
    setDrama(next: RollDrama | null) {
      drama = next;
    },
    finish() {
      fast = true;
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      frames = [];
      impacts = [];
    },
  };
}
