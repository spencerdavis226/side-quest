// Unified dynamic tabletop light bus (zero React re-renders, display only):
// - Theme lighting rigs (key, rim, bounce, flicker) for all 15 themes & biomes
// - 4-slot transient point-light pool (Nat 20, dice impact, fuse spark, LED, candle)
// - Smooth game-state tension level (low HP, Dragon rage, rising Pot, Last Call)

import type { SessionState } from "../game/types";
import { currentCard } from "../game/engine";
import { stillMotion } from "./motion";
import { getLiveTableGeometry, projectTableUvToScreen } from "./table-pin";

export interface ThemeLightRig {
  /** Key overhead/angled light tint. */
  key: string;
  /** Colored Fresnel rim highlight along tilted card edges. */
  rim: string;
  /** Soft colored card-to-table bounce glow. */
  bounce: string;
  /** Subtle flame / neon flicker amplitude (0 = steady, 0.16 = lively hearth). */
  flicker: number;
}

const DEFAULT_RIG: ThemeLightRig = {
  key: "#ffdfb0",
  rim: "#ffd488",
  bounce: "#f2a848",
  flicker: 0.14,
};

export const THEME_LIGHTING: Readonly<Record<string, ThemeLightRig>> = {
  tavern: DEFAULT_RIG,
  dragonhold: {
    key: "#ffd494",
    rim: "#ff9a42",
    bounce: "#e86424",
    flicker: 0.16,
  },
  inn: {
    key: "#ffe4b8",
    rim: "#f5c26b",
    bounce: "#e6a44c",
    flicker: 0.12,
  },
  speakeasy: {
    key: "#ffe2a6",
    rim: "#f0be64",
    bounce: "#d4585c",
    flicker: 0.08,
  },
  vip: {
    key: "#fff2cc",
    rim: "#e4beff",
    bounce: "#b874f0",
    flicker: 0.06,
  },
  cabin: {
    key: "#ffd292",
    rim: "#f59d4a",
    bounce: "#d96a2a",
    flicker: 0.16,
  },
  observatory: {
    key: "#d6e6ff",
    rim: "#9ec4ff",
    bounce: "#5c86e8",
    flicker: 0.05,
  },
  spring: {
    key: "#fff2e0",
    rim: "#ffc2d2",
    bounce: "#f2a4bc",
    flicker: 0.04,
  },
  summer: {
    key: "#fff6cc",
    rim: "#92ecf6",
    bounce: "#f4c454",
    flicker: 0.06,
  },
  autumn: {
    key: "#ffd298",
    rim: "#f69e48",
    bounce: "#d95b26",
    flicker: 0.12,
  },
  winter: {
    key: "#e4f4ff",
    rim: "#a2dcff",
    bounce: "#5ea8e8",
    flicker: 0.05,
  },
  "arcane-sanctum": {
    key: "#e8d6ff",
    rim: "#c496ff",
    bounce: "#8856e8",
    flicker: 0.1,
  },
  "gilded-crusade": {
    key: "#fff4cc",
    rim: "#ffd872",
    bounce: "#e8b444",
    flicker: 0.06,
  },
  "ancient-temple": {
    key: "#e4ffe8",
    rim: "#84ecc0",
    bounce: "#44be90",
    flicker: 0.08,
  },
  "championship-gold": {
    key: "#fff8d6",
    rim: "#ffd65c",
    bounce: "#62a4ff",
    flicker: 0.06,
  },
  "shadow-syndicate": {
    key: "#ffd6e0",
    rim: "#ff5c7c",
    bounce: "#9e4cff",
    flicker: 0.12,
  },
  forest: {
    key: "#e4f8c0",
    rim: "#a8e672",
    bounce: "#58b048",
    flicker: 0.06,
  },
  marsh: {
    key: "#dcf4a4",
    rim: "#b4e060",
    bounce: "#68a83c",
    flicker: 0.09,
  },
  coast: {
    key: "#d6fcf8",
    rim: "#72ece2",
    bounce: "#28b8b4",
    flicker: 0.07,
  },
  mines: {
    key: "#ffe09a",
    rim: "#f6be4e",
    bounce: "#cc7a20",
    flicker: 0.14,
  },
  crypt: {
    key: "#daf6e4",
    rim: "#92dca8",
    bounce: "#4c9e6c",
    flicker: 0.1,
  },
  frost: {
    key: "#e2f4ff",
    rim: "#9cd8ff",
    bounce: "#4c90d8",
    flicker: 0.06,
  },
  fire: {
    key: "#ffd48c",
    rim: "#ff8234",
    bounce: "#e84018",
    flicker: 0.18,
  },
  lair: {
    key: "#ffd0a8",
    rim: "#ff6044",
    bounce: "#d82820",
    flicker: 0.2,
  },
  tower: {
    key: "#dce4ff",
    rim: "#a6bcff",
    bounce: "#6278e8",
    flicker: 0.08,
  },
  hidden: {
    key: "#fae4a8",
    rim: "#d2a8ff",
    bounce: "#8a5ce0",
    flicker: 0.09,
  },
  rival: {
    key: "#f8d4ff",
    rim: "#e484ff",
    bounce: "#c04ce8",
    flicker: 0.12,
  },
  "league-route": {
    key: "#f0ffd4",
    rim: "#9ce878",
    bounce: "#62c458",
    flicker: 0.05,
  },
  "league-hideout": {
    key: "#ffd0dc",
    rim: "#ff5a78",
    bounce: "#b844e8",
    flicker: 0.13,
  },
  "league-champion": {
    key: "#fff8d4",
    rim: "#ffd656",
    bounce: "#f2b830",
    flicker: 0.07,
  },
};

export function themeLightFor(
  scene?: string | null,
  tableTheme?: string | null,
): ThemeLightRig {
  if (scene && THEME_LIGHTING[scene]) return THEME_LIGHTING[scene];
  if (tableTheme && THEME_LIGHTING[tableTheme]) return THEME_LIGHTING[tableTheme];
  return DEFAULT_RIG;
}

export type PropEmitterKind = "none" | "ember" | "lamp" | "steam" | "sparkle";

export interface PropLightAnchor {
  /** Normalized horizontal position in the painted tabletop image (0..1, left to right). */
  u: number;
  /** Normalized vertical position in the painted tabletop image (0..1, top to bottom). */
  yTop: number;
  /** Hex light tint. */
  color: string;
  /** Normalized UV halo radius (height-relative). */
  radius: number;
  /** Peak resting intensity before organic flicker. */
  intensity: number;
  /** Ambient particle emitter tied to this painted prop. */
  emitter: PropEmitterKind;
}

export const MAX_PROP_LIGHTS = 2;

export const PROP_LIGHT_ANCHORS: Readonly<
  Record<
    string,
    {
      portrait: readonly PropLightAnchor[];
      landscape: readonly PropLightAnchor[];
    }
  >
> = {
  tavern: {
    portrait: [
      {
        u: 0.19,
        yTop: 0.89,
        color: "#ffb44c",
        radius: 0.24,
        intensity: 0.56,
        emitter: "ember",
      },
      {
        u: 0.96,
        yTop: 0.82,
        color: "#ffd67a",
        radius: 0.2,
        intensity: 0.48,
        emitter: "ember",
      },
    ],
    landscape: [
      {
        u: 0.1,
        yTop: 0.23,
        color: "#ffb44c",
        radius: 0.26,
        intensity: 0.58,
        emitter: "ember",
      },
      {
        u: 0.89,
        yTop: 0.78,
        color: "#ffd67a",
        radius: 0.22,
        intensity: 0.5,
        emitter: "ember",
      },
    ],
  },
  speakeasy: {
    portrait: [
      {
        u: 0.11,
        yTop: 0.89,
        color: "#ffd878",
        radius: 0.28,
        intensity: 0.54,
        emitter: "lamp",
      },
      {
        u: 0.83,
        yTop: 0.85,
        color: "#e8a258",
        radius: 0.16,
        intensity: 0.22,
        emitter: "none",
      },
    ],
    landscape: [
      {
        u: 0.1,
        yTop: 0.21,
        color: "#ffd878",
        radius: 0.3,
        intensity: 0.56,
        emitter: "lamp",
      },
      {
        u: 0.91,
        yTop: 0.27,
        color: "#e8a258",
        radius: 0.16,
        intensity: 0.22,
        emitter: "none",
      },
    ],
  },
  vip: {
    portrait: [
      {
        u: 0.17,
        yTop: 0.86,
        color: "#ffe098",
        radius: 0.24,
        intensity: 0.54,
        emitter: "ember",
      },
      {
        u: 0.78,
        yTop: 0.86,
        color: "#d89cf8",
        radius: 0.16,
        intensity: 0.24,
        emitter: "sparkle",
      },
    ],
    landscape: [
      {
        u: 0.095,
        yTop: 0.2,
        color: "#ffe098",
        radius: 0.24,
        intensity: 0.54,
        emitter: "ember",
      },
      {
        u: 0.94,
        yTop: 0.35,
        color: "#ffe6a8",
        radius: 0.18,
        intensity: 0.28,
        emitter: "sparkle",
      },
    ],
  },
  cabin: {
    portrait: [
      {
        u: 0.21,
        yTop: 0.86,
        color: "#ffae4a",
        radius: 0.26,
        intensity: 0.58,
        emitter: "ember",
      },
      {
        u: 0.83,
        yTop: 0.86,
        color: "#f4dec2",
        radius: 0.15,
        intensity: 0.18,
        emitter: "steam",
      },
    ],
    landscape: [
      {
        u: 0.104,
        yTop: 0.334,
        color: "#ffae4a",
        radius: 0.28,
        intensity: 0.56,
        emitter: "ember",
      },
      {
        u: 0.912,
        yTop: 0.501,
        color: "#f4dec2",
        radius: 0.16,
        intensity: 0.18,
        emitter: "steam",
      },
    ],
  },
  observatory: {
    portrait: [
      {
        u: 0.407,
        yTop: 0.839,
        color: "#ffe29a",
        radius: 0.25,
        intensity: 0.52,
        emitter: "lamp",
      },
      {
        u: 0.776,
        yTop: 0.836,
        color: "#b8dcff",
        radius: 0.17,
        intensity: 0.26,
        emitter: "sparkle",
      },
    ],
    landscape: [
      {
        u: 0.109,
        yTop: 0.267,
        color: "#ffe29a",
        radius: 0.26,
        intensity: 0.52,
        emitter: "lamp",
      },
      {
        u: 0.86,
        yTop: 0.812,
        color: "#b8dcff",
        radius: 0.18,
        intensity: 0.26,
        emitter: "sparkle",
      },
    ],
  },
  spring: {
    portrait: [
      {
        u: 0.253,
        yTop: 0.905,
        color: "#ffd278",
        radius: 0.25,
        intensity: 0.5,
        emitter: "lamp",
      },
      {
        u: 0.721,
        yTop: 0.855,
        color: "#f6e8d4",
        radius: 0.15,
        intensity: 0.16,
        emitter: "steam",
      },
    ],
    landscape: [
      {
        u: 0.117,
        yTop: 0.31,
        color: "#ffd278",
        radius: 0.26,
        intensity: 0.52,
        emitter: "lamp",
      },
      {
        u: 0.898,
        yTop: 0.68,
        color: "#f6e8d4",
        radius: 0.16,
        intensity: 0.16,
        emitter: "steam",
      },
    ],
  },
  summer: {
    portrait: [
      {
        u: 0.347,
        yTop: 0.89,
        color: "#ffd87a",
        radius: 0.26,
        intensity: 0.52,
        emitter: "lamp",
      },
      {
        u: 0.656,
        yTop: 0.879,
        color: "#ffe28a",
        radius: 0.17,
        intensity: 0.24,
        emitter: "sparkle",
      },
    ],
    landscape: [
      {
        u: 0.105,
        yTop: 0.317,
        color: "#ffd87a",
        radius: 0.27,
        intensity: 0.54,
        emitter: "lamp",
      },
      {
        u: 0.9,
        yTop: 0.371,
        color: "#ffe28a",
        radius: 0.18,
        intensity: 0.24,
        emitter: "sparkle",
      },
    ],
  },
  autumn: {
    portrait: [
      {
        u: 0.205,
        yTop: 0.884,
        color: "#ffc262",
        radius: 0.26,
        intensity: 0.56,
        emitter: "ember",
      },
      {
        u: 0.832,
        yTop: 0.831,
        color: "#ffd884",
        radius: 0.22,
        intensity: 0.48,
        emitter: "ember",
      },
    ],
    landscape: [
      {
        u: 0.12,
        yTop: 0.369,
        color: "#ffc262",
        radius: 0.27,
        intensity: 0.56,
        emitter: "ember",
      },
      {
        u: 0.884,
        yTop: 0.167,
        color: "#ffd884",
        radius: 0.23,
        intensity: 0.5,
        emitter: "ember",
      },
    ],
  },
  winter: {
    portrait: [
      {
        u: 0.259,
        yTop: 0.911,
        color: "#ffd078",
        radius: 0.26,
        intensity: 0.54,
        emitter: "lamp",
      },
      {
        u: 0.728,
        yTop: 0.86,
        color: "#f4e6d8",
        radius: 0.16,
        intensity: 0.18,
        emitter: "steam",
      },
    ],
    landscape: [
      {
        u: 0.112,
        yTop: 0.425,
        color: "#ffd078",
        radius: 0.27,
        intensity: 0.54,
        emitter: "lamp",
      },
      {
        u: 0.914,
        yTop: 0.365,
        color: "#f4e6d8",
        radius: 0.16,
        intensity: 0.18,
        emitter: "steam",
      },
    ],
  },
};

/** Resolve real painted prop light anchors (or a soft corner key-lamp fallback). */
export function propLightsFor(
  scene?: string | null,
  tableTheme?: string | null,
  landscape = false,
): readonly PropLightAnchor[] {
  const entry =
    (scene && PROP_LIGHT_ANCHORS[scene]) ||
    (tableTheme && PROP_LIGHT_ANCHORS[tableTheme]) ||
    null;
  if (entry) return landscape ? entry.landscape : entry.portrait;
  const rig = themeLightFor(scene, tableTheme);
  return [
    {
      u: landscape ? 0.12 : 0.16,
      yTop: landscape ? 0.24 : 0.88,
      color: rig.key,
      radius: 0.26,
      intensity: 0.28,
      emitter: "none",
    },
  ];
}

/** Multi-harmonic organic flame / neon flicker multiplier bounded in [0.7, 1.3]. */
export function flickerFactor(
  tSec: number,
  amplitude: number,
  seed = 0,
): number {
  const amp = Math.max(
    0,
    Math.min(0.3, Number.isFinite(amplitude) ? amplitude : 0),
  );
  const wave =
    0.52 * Math.sin(3.7 * tSec + seed) +
    0.31 * Math.sin(8.3 * tSec + 1.7 * seed + 1.2) +
    0.17 * Math.sin(14.9 * tSec + 2.3 * seed + 2.6);
  return Math.max(0.7, Math.min(1.3, 1 + wave * amp));
}

/** Pack up to 2 projected prop lamp anchors into WebGL2 uniform arrays. */
export function packPropLights(
  scene: string | null | undefined,
  tableTheme: string | null | undefined,
  nowSec: number,
  vw: number,
  vh: number,
  landscape: boolean,
  outPos: Float32Array,
  outCol: Float32Array,
): number {
  const anchors = propLightsFor(scene, tableTheme, landscape);
  const rig = themeLightFor(scene, tableTheme);
  const geom = getLiveTableGeometry();
  const safeW = Math.max(1, vw);
  const safeH = Math.max(1, vh);
  let count = 0;
  for (let i = 0; i < anchors.length && count < MAX_PROP_LIGHTS; i++) {
    const a = anchors[i];
    const pt = projectTableUvToScreen(a.u, a.yTop, geom, safeW, safeH);
    const [r, g, b] = parseHexRgb(a.color);
    const base4 = count * 4;
    const base3 = count * 3;
    outPos[base4] = pt.x / safeW;
    outPos[base4 + 1] = 1 - pt.y / safeH;
    outPos[base4 + 2] = a.radius;
    outPos[base4 + 3] = a.intensity * flickerFactor(nowSec, rig.flicker, i * 2.1);
    outCol[base3] = r;
    outCol[base3 + 1] = g;
    outCol[base3 + 2] = b;
    count++;
  }
  for (let i = count; i < MAX_PROP_LIGHTS; i++) {
    outPos[i * 4 + 3] = 0;
  }
  return count;
}

/** Unit vector from the card/viewport center toward the primary prop lamp. */
export function resolveLampRestDirection(
  scene: string | null | undefined,
  tableTheme: string | null | undefined,
  vw: number,
  vh: number,
  landscape: boolean,
): { dx: number; dy: number } {
  const anchor = propLightsFor(scene, tableTheme, landscape)[0];
  const geom = getLiveTableGeometry();
  const pt = projectTableUvToScreen(
    anchor.u,
    anchor.yTop,
    geom,
    Math.max(1, vw),
    Math.max(1, vh),
  );
  const cx = geom ? geom.card.left + geom.card.width / 2 : vw / 2;
  const cy = geom ? geom.card.top + geom.card.height / 2 : vh / 2;
  const dx = pt.x - cx;
  const dy = pt.y - cy;
  const len = Math.hypot(dx, dy);
  if (len <= 1) return { dx: -0.6, dy: 0.8 };
  return { dx: dx / len, dy: dy / len };
}

let activeSceneKey: string | null = null;
let activeTableTheme: string | null = null;

/** Track the currently displayed scene & tabletop theme for lazy 3D stages & foil. */
export function setActiveLightScene(
  scene?: string | null,
  tableTheme?: string | null,
): void {
  activeSceneKey = scene ?? null;
  activeTableTheme = tableTheme ?? null;
}

/** Return the active tabletop light rig without prop-drilling. */
export function getActiveLightRig(): ThemeLightRig {
  return themeLightFor(activeSceneKey, activeTableTheme);
}

export interface FlashLightOptions {
  /** Screen CSS pixels (default center) or normalized UV [0..1] when `normalized` is true. */
  x?: number;
  y?: number;
  normalized?: boolean;
  /** Hex color like "#ffd868". */
  color: string;
  /** Peak shader intensity (typical 0.35 .. 1.35). */
  intensity?: number;
  /** Normalized UV radius (typical 0.18 .. 0.65). */
  radius?: number;
  /** Lifetime in ms (typical 220 .. 900). */
  duration?: number;
}

export interface FlashPulse {
  x: number;
  y: number;
  color: string;
  intensity: number;
}

interface ActiveLight {
  u: number;
  v: number;
  radius: number;
  intensity: number;
  color: string;
  r: number;
  g: number;
  b: number;
  start: number;
  duration: number;
}

export const MAX_DYNAMIC_LIGHTS = 4;
const activeLights: ActiveLight[] = [];
const flashListeners = new Set<(pulse: FlashPulse | null) => void>();
let flashRaf = 0;

function lightEnvelope(age: number): number {
  return age < 0.12
    ? age / 0.12
    : Math.pow(1 - (age - 0.12) / 0.88, 1.85);
}

function stopFlashLoop() {
  if (flashRaf && typeof cancelAnimationFrame === "function") {
    cancelAnimationFrame(flashRaf);
  }
  flashRaf = 0;
}

function stepFlashLoop(now: number) {
  flashRaf = 0;
  if (!flashListeners.size) return;
  const vw = typeof window !== "undefined" ? Math.max(1, window.innerWidth) : 1;
  const vh = typeof window !== "undefined" ? Math.max(1, window.innerHeight) : 1;
  let best: FlashPulse | null = null;
  let remaining = 0;
  for (let i = activeLights.length - 1; i >= 0; i--) {
    const l = activeLights[i];
    const age = (now - l.start) / l.duration;
    if (age >= 1) {
      activeLights.splice(i, 1);
      continue;
    }
    remaining++;
    if (age < 0) continue;
    const intensity = l.intensity * lightEnvelope(age);
    if (!best || intensity > best.intensity) {
      best = {
        x: l.u * vw,
        y: (1 - l.v) * vh,
        color: l.color,
        intensity,
      };
    }
  }
  for (const listener of flashListeners) listener(best);
  if (remaining > 0 && typeof requestAnimationFrame === "function") {
    flashRaf = requestAnimationFrame(stepFlashLoop);
  }
}

function kickFlashLoop() {
  if (
    flashRaf ||
    !flashListeners.size ||
    !activeLights.length ||
    typeof requestAnimationFrame !== "function"
  ) {
    return;
  }
  flashRaf = requestAnimationFrame(stepFlashLoop);
}

/** Subscribe to the strongest active tabletop flash (zero rAF work while idle). */
export function subscribeFlashPulse(
  listener: (pulse: FlashPulse | null) => void,
): () => void {
  flashListeners.add(listener);
  if (activeLights.length > 0) kickFlashLoop();
  return () => {
    flashListeners.delete(listener);
    if (!flashListeners.size) stopFlashLoop();
  };
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) / 255,
      parseInt(clean[1] + clean[1], 16) / 255,
      parseInt(clean[2] + clean[2], 16) / 255,
    ];
  }
  if (clean.length >= 6) {
    return [
      parseInt(clean.slice(0, 2), 16) / 255,
      parseInt(clean.slice(2, 4), 16) / 255,
      parseInt(clean.slice(4, 6), 16) / 255,
    ];
  }
  return [1, 0.9, 0.65];
}

/** Inject a transient dynamic point light onto the WebGL2 tabletop shader
 * (fireworks, Nat 20, dice impact, fuse spark, Poké Ball LED, Secret candle). */
export function flashLight(options: FlashLightOptions, now?: number): void {
  if (typeof document === "undefined" || stillMotion()) return;
  const t = now ?? performance.now();
  let u = 0.5;
  let v = 0.5;
  if (options.normalized) {
    u = Math.max(0, Math.min(1, options.x ?? 0.5));
    v = Math.max(0, Math.min(1, options.y ?? 0.5));
  } else if (typeof window !== "undefined") {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    u = Math.max(0, Math.min(1, (options.x ?? w * 0.5) / w));
    // WebGL UV y=0 is bottom, y=1 is top.
    v = Math.max(0, Math.min(1, 1 - (options.y ?? h * 0.5) / h));
  }
  const [r, g, b] = parseHexRgb(options.color);
  const entry: ActiveLight = {
    u,
    v,
    radius: Math.max(0.06, Math.min(1.2, options.radius ?? 0.36)),
    intensity: Math.max(0.05, Math.min(1.8, options.intensity ?? 0.78)),
    color: options.color,
    r,
    g,
    b,
    start: t,
    duration: Math.max(120, Math.min(2400, options.duration ?? 520)),
  };
  if (activeLights.length >= MAX_DYNAMIC_LIGHTS) {
    // Evict the dimmest / oldest slot so newer hero flashes always show.
    let dropIdx = 0;
    let lowest = Infinity;
    for (let i = 0; i < activeLights.length; i++) {
      const rem =
        1 - (t - activeLights[i].start) / Math.max(1, activeLights[i].duration);
      const score = rem * activeLights[i].intensity;
      if (score < lowest) {
        lowest = score;
        dropIdx = i;
      }
    }
    activeLights.splice(dropIdx, 1);
  }
  activeLights.push(entry);
  kickFlashLoop();
}

/** Clear all transient dynamic lights (used on reset / tests). */
export function clearLights(): void {
  activeLights.length = 0;
  stopFlashLoop();
  for (const listener of flashListeners) listener(null);
}

/** Pack up to 4 live point lights into flat Float32Arrays for WebGL2 uniforms
 * (`lights[4]` = vec4(u, v, radius, intensity), `lightColors[4]` = vec3(r,g,b)). */
export function packActiveLights(
  now: number,
  outPos: Float32Array,
  outCol: Float32Array,
): number {
  let count = 0;
  for (let i = activeLights.length - 1; i >= 0; i--) {
    const l = activeLights[i];
    const age = (now - l.start) / l.duration;
    if (age >= 1) {
      activeLights.splice(i, 1);
      continue;
    }
    if (age < 0 || count >= MAX_DYNAMIC_LIGHTS) continue;
    const env = lightEnvelope(age);
    const base4 = count * 4;
    const base3 = count * 3;
    outPos[base4] = l.u;
    outPos[base4 + 1] = l.v;
    outPos[base4 + 2] = l.radius;
    outPos[base4 + 3] = l.intensity * env;
    outCol[base3] = l.r;
    outCol[base3 + 1] = l.g;
    outCol[base3 + 2] = l.b;
    count++;
  }
  for (let i = count; i < MAX_DYNAMIC_LIGHTS; i++) {
    outPos[i * 4 + 3] = 0;
  }
  return count;
}

/** Pack up to 4 live point lights in CSS pixel space with stride 7:
 * `[px, py, radiusPx, intensity, r, g, b]` for Canvas2D volumetric scattering. */
export function packActiveLightsScreen(
  now: number,
  vw: number,
  vh: number,
  out: Float32Array,
): number {
  const safeW = Math.max(1, vw);
  const safeH = Math.max(1, vh);
  let count = 0;
  for (let i = activeLights.length - 1; i >= 0; i--) {
    const l = activeLights[i];
    const age = (now - l.start) / l.duration;
    if (age >= 1) {
      activeLights.splice(i, 1);
      continue;
    }
    if (age < 0 || count >= MAX_DYNAMIC_LIGHTS) continue;
    const base = count * 7;
    out[base] = l.u * safeW;
    out[base + 1] = (1 - l.v) * safeH;
    out[base + 2] = l.radius * safeH;
    out[base + 3] = l.intensity * lightEnvelope(age);
    out[base + 4] = l.r;
    out[base + 5] = l.g;
    out[base + 6] = l.b;
    count++;
  }
  for (let i = count; i < MAX_DYNAMIC_LIGHTS; i++) {
    out[i * 7 + 3] = 0;
  }
  return count;
}

let currentTension = 0;

export function setTableTension(level: number): void {
  currentTension = Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0));
}

export function getTableTension(): number {
  return currentTension;
}

/** Pure helper: derive dramatic chiaroscuro lighting tension (0..1) from the
 * active session (critical Party HP, Dragon rage, Boss card, high Pot, Last Call). */
export function computeTension(session: SessionState | null | undefined): number {
  if (!session || session.phase === "complete") return 0;
  let tension = 0;
  const party = session.quest?.party;
  if (party) {
    if (party.wiped) return 0.9;
    const maxHearts = Math.max(1, party.max || 12);
    const ratio = party.hearts / maxHearts;
    if (party.hearts <= 2 || ratio <= 0.18) tension = Math.max(tension, 0.92);
    else if (ratio <= 0.34) tension = Math.max(tension, 0.58);
    if (party.duel?.enraged) tension = Math.max(tension, 0.95);
  }
  const card = currentCard(session);
  if (card) {
    if (card.lastCall) tension = Math.max(tension, 0.65);
    if (card.lairFight || card.encounter === "boss") {
      tension = Math.max(tension, 0.68);
    }
  }
  const pulls = session.press ?? party?.press ?? 0;
  if (pulls > 0) {
    tension = Math.max(tension, Math.min(0.85, 0.28 + pulls * 0.2));
  }
  return Math.max(0, Math.min(1, tension));
}
