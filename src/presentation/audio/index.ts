// Eager lightweight audio facade (< 1 KiB). The actual Web Audio synthesizer
// (`./engine` + `./foley`) is lazy-loaded on first user interaction so zero
// synthesis code sits on the initial critical path.

export type SurfaceMaterial =
  | "wood"
  | "felt"
  | "stone"
  | "ice"
  | "sand"
  | "metal";

export type MomentBeat =
  | "nat20"
  | "nat1"
  | "boss"
  | "badge"
  | "heal"
  | "hurt"
  | "pot"
  | "cashout"
  | "levelup"
  | "complete";

export type SfxEvent =
  | { kind: "deal" }
  | { kind: "flip" }
  | { kind: "discard"; velocity?: number; pan?: number }
  | { kind: "ui"; tone?: "tap" | "toggle" | "sheet" | "back" }
  | { kind: "dice"; energy: number; hit: "table" | "wall" | "die"; pan: number }
  | { kind: "coin-bounce"; energy: number; pan: number }
  | { kind: "coin-spiral"; rate: number; pan: number }
  | { kind: "coin-settle"; pan: number }
  | { kind: "moment"; beat: MomentBeat }
  | {
      kind: "ball";
      step: "throw" | "wobble" | "catch" | "break";
      index?: number;
    }
  | { kind: "fuse"; phase: "start" | "stop" | "boom" }
  | { kind: "secret"; phase: "hold" | "release" };

const TABLE_SURFACE: Readonly<Record<string, SurfaceMaterial>> = {
  tavern: "wood",
  cabin: "wood",
  autumn: "wood",
  dragonhold: "wood",
  quest: "wood",
  speakeasy: "felt",
  vip: "felt",
  spring: "felt",
  "arcane-sanctum": "stone",
  "gilded-crusade": "stone",
  "ancient-temple": "stone",
  league: "stone",
  "championship-gold": "stone",
  winter: "ice",
  observatory: "ice",
  summer: "sand",
  "shadow-syndicate": "metal",
};

/** Resolve the active tabletop's acoustic surface from `data-table`. */
export function resolveSurface(table?: string | null): SurfaceMaterial {
  const key =
    table ??
    (typeof document !== "undefined"
      ? document.documentElement.dataset.table
      : undefined);
  return (key && TABLE_SURFACE[key]) || "wood";
}

type EngineModule = typeof import("./engine");

let mutedState = false;
let engine: EngineModule | null = null;
let loading: Promise<EngineModule | null> | null = null;
let pendingUnlock = false;

function loadEngine(): Promise<EngineModule | null> {
  if (engine) return Promise.resolve(engine);
  if (!loading) {
    loading = import("./engine")
      .then((mod) => {
        engine = mod;
        mod.setEngineMuted(mutedState);
        if (pendingUnlock && !mutedState) {
          pendingUnlock = false;
          mod.unlockEngine();
        }
        return mod;
      })
      .catch(() => null);
  }
  return loading;
}

/** Whether audio is currently muted. */
export function isMuted(): boolean {
  return mutedState;
}

/** Update global mute state; suspends any active Web Audio graph immediately. */
export function setMuted(muted: boolean): void {
  mutedState = muted;
  if (engine) engine.setEngineMuted(muted);
}

/** Pre-fetch the lazy audio synthesizer chunk so a mid-game PWA update never
 * fails a late dynamic import on first tap. */
export function warmAudio(): void {
  void loadEngine();
}

/** Unlock the Web Audio context inside a user gesture (`pointerdown` / `keydown`). */
export function unlockAudio(): void {
  if (mutedState) return;
  if (engine) {
    engine.unlockEngine();
    return;
  }
  pendingUnlock = true;
  void loadEngine();
}

/** Fire-and-forget procedural sound effect. Safe no-op when muted, hidden,
 * or in environments without Web Audio. */
export function playSfx(event: SfxEvent): void {
  if (mutedState) return;
  if (typeof document !== "undefined" && document.hidden) return;
  if (engine) {
    engine.dispatchSfx(event);
    return;
  }
  // Never queue stale transient sounds across an async import; load for next tap.
  if (event.kind === "fuse" && event.phase === "stop") return;
  void loadEngine().then((mod) => {
    if (!mod || mutedState) return;
    if (typeof document !== "undefined" && document.hidden) return;
    if (event.kind === "deal" || event.kind === "moment" || event.kind === "ui")
      mod.dispatchSfx(event);
  });
}
