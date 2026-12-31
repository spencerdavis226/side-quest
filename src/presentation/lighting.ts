// Unified dynamic tabletop light bus (zero React re-renders, display only):
// - Theme lighting rigs (key, rim, bounce, flicker) for all 15 themes & biomes
// - 4-slot transient point-light pool (Nat 20, dice impact, fuse spark, LED, candle)
// - Smooth game-state tension level (low HP, Dragon rage, rising Pot, Last Call)

import type { SessionState } from "../game/types";
import { currentCard } from "../game/engine";
import { stillMotion } from "./motion";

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

interface ActiveLight {
  u: number;
  v: number;
  radius: number;
  intensity: number;
  r: number;
  g: number;
  b: number;
  start: number;
  duration: number;
}

export const MAX_DYNAMIC_LIGHTS = 4;
const activeLights: ActiveLight[] = [];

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
}

/** Clear all transient dynamic lights (used on reset / tests). */
export function clearLights(): void {
  activeLights.length = 0;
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
    // Fast attack over first 12% of life, smooth quadratic decay after.
    const env =
      age < 0.12
        ? age / 0.12
        : Math.pow(1 - (age - 0.12) / 0.88, 1.85);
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
