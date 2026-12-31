import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { stillMotion } from "../presentation/motion";
import { subscribeTilt } from "../presentation/gyro";

/** Handcrafted ambient particle behavior for each tabletop world. */
export type AmbientBehavior =
  | "embers"
  | "lounge"
  | "champagne"
  | "fireflies"
  | "stars"
  | "petals"
  | "sunbeams"
  | "leaves"
  | "frost"
  | "arcane"
  | "spores"
  | "bubbles"
  | "snow"
  | "mist"
  | "volcanic"
  | "sparks"
  | "champion";

interface AmbientSpec {
  behavior: AmbientBehavior;
  count: number;
  colors: readonly string[];
  speed: number;
  sizeRange: readonly [number, number];
  /** Additive bloom blend for luminous particles (embers, stars, fireflies, etc.). */
  luminous?: boolean;
  /** Large dreamy foreground bokeh count along the outer screen rim. */
  bokehCount?: number;
}

const SPECS: Readonly<Record<string, AmbientSpec>> = {
  tavern: {
    behavior: "embers",
    count: 44,
    colors: ["#ffd894", "#f5a442", "#fff0c8", "#eb7224"],
    speed: 19,
    sizeRange: [1.5, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  dragonhold: {
    behavior: "embers",
    count: 48,
    colors: ["#ffe09a", "#f29a38", "#ff6828", "#fff2cc"],
    speed: 22,
    sizeRange: [1.6, 4.0],
    luminous: true,
    bokehCount: 8,
  },
  inn: {
    behavior: "embers",
    count: 34,
    colors: ["#ffdca0", "#f0ae54", "#fff4d4"],
    speed: 14,
    sizeRange: [1.3, 3.2],
    luminous: true,
    bokehCount: 6,
  },
  speakeasy: {
    behavior: "lounge",
    count: 44,
    colors: ["#ffe6ac", "#e8b454", "#fff6da", "#e07868"],
    speed: 13,
    sizeRange: [1.6, 4.2],
    luminous: true,
    bokehCount: 8,
  },
  vip: {
    behavior: "champagne",
    count: 50,
    colors: ["#fff5d6", "#edd084", "#dcacf8", "#ffe8a4"],
    speed: 22,
    sizeRange: [2.0, 5.6],
    luminous: true,
    bokehCount: 9,
  },
  cabin: {
    behavior: "fireflies",
    count: 46,
    colors: ["#e8fb9c", "#ffd670", "#c8f26a", "#ff9e4a"],
    speed: 16,
    sizeRange: [1.8, 4.4],
    luminous: true,
    bokehCount: 8,
  },
  observatory: {
    behavior: "stars",
    count: 58,
    colors: ["#f0f6ff", "#b8d6ff", "#ffecbe", "#98baff"],
    speed: 6,
    sizeRange: [1.3, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  spring: {
    behavior: "petals",
    count: 46,
    colors: ["#ffdae4", "#f4b2c2", "#fff4d2", "#ffe8ee"],
    speed: 16,
    sizeRange: [2.2, 5.4],
    bokehCount: 7,
  },
  summer: {
    behavior: "sunbeams",
    count: 46,
    colors: ["#ffe8a0", "#f6c258", "#9ceaf6", "#fff8dc"],
    speed: 14,
    sizeRange: [1.8, 4.8],
    luminous: true,
    bokehCount: 8,
  },
  autumn: {
    behavior: "leaves",
    count: 44,
    colors: ["#eb8e3a", "#cc5024", "#f2bc56", "#ffb468"],
    speed: 19,
    sizeRange: [2.4, 5.6],
    bokehCount: 7,
  },
  winter: {
    behavior: "frost",
    count: 56,
    colors: ["#ffffff", "#d8eeff", "#a9d8fa", "#eef8ff"],
    speed: 24,
    sizeRange: [1.6, 4.6],
    bokehCount: 8,
  },
  "arcane-sanctum": {
    behavior: "arcane",
    count: 50,
    colors: ["#e0be70", "#be92ff", "#f8e2a0", "#9268ec"],
    speed: 15,
    sizeRange: [1.7, 4.5],
    luminous: true,
    bokehCount: 8,
  },
  "gilded-crusade": {
    behavior: "sunbeams",
    count: 50,
    colors: ["#fff4c8", "#f0c664", "#ffd278", "#ffdaa4"],
    speed: 15,
    sizeRange: [1.8, 4.8],
    luminous: true,
    bokehCount: 8,
  },
  "ancient-temple": {
    behavior: "spores",
    count: 44,
    colors: ["#b8f6d2", "#68e2a8", "#ffe8a4", "#90f0c2"],
    speed: 14,
    sizeRange: [1.6, 4.2],
    luminous: true,
    bokehCount: 7,
  },
  "championship-gold": {
    behavior: "champion",
    count: 54,
    colors: ["#fff8d2", "#f6ca4e", "#ffe896", "#acd0ff"],
    speed: 18,
    sizeRange: [1.8, 5.0],
    luminous: true,
    bokehCount: 9,
  },
  "shadow-syndicate": {
    behavior: "sparks",
    count: 48,
    colors: ["#ff748c", "#cc8eff", "#eef2fc", "#ff4868"],
    speed: 26,
    sizeRange: [1.5, 4.0],
    luminous: true,
    bokehCount: 7,
  },
  tower: {
    behavior: "stars",
    count: 54,
    colors: ["#fff6dc", "#c8c6ff", "#a4b4ff", "#ffe6a4"],
    speed: 7,
    sizeRange: [1.3, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  hidden: {
    behavior: "stars",
    count: 48,
    colors: ["#f6de9e", "#caaaff", "#ece0ff", "#ffe28a"],
    speed: 9,
    sizeRange: [1.4, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  forest: {
    behavior: "spores",
    count: 46,
    colors: ["#e0f8aa", "#9ce464", "#f6ffcc", "#74c854"],
    speed: 14,
    sizeRange: [1.6, 4.2],
    luminous: true,
    bokehCount: 8,
  },
  "league-route": {
    behavior: "spores",
    count: 42,
    colors: ["#e8ffbe", "#9ce878", "#fff6c4", "#78d26a"],
    speed: 15,
    sizeRange: [1.6, 4.0],
    luminous: true,
    bokehCount: 7,
  },
  marsh: {
    behavior: "bubbles",
    count: 38,
    colors: ["#cce87a", "#9ed252", "#e6f8ae"],
    speed: 17,
    sizeRange: [2.4, 6.2],
    bokehCount: 6,
  },
  coast: {
    behavior: "bubbles",
    count: 42,
    colors: ["#aef6ee", "#5ae0d8", "#e0fcf8"],
    speed: 19,
    sizeRange: [2.2, 5.8],
    bokehCount: 7,
  },
  mines: {
    behavior: "embers",
    count: 44,
    colors: ["#ffe08c", "#f2b844", "#fff2c8"],
    speed: 16,
    sizeRange: [1.4, 3.6],
    luminous: true,
    bokehCount: 7,
  },
  crypt: {
    behavior: "mist",
    count: 34,
    colors: ["#daf6e2", "#9ee0b4", "#f0fcf2"],
    speed: 11,
    sizeRange: [3.2, 8.8],
    bokehCount: 6,
  },
  frost: {
    behavior: "snow",
    count: 56,
    colors: ["#ffffff", "#e0f4ff", "#c0e6ff"],
    speed: 26,
    sizeRange: [1.5, 4.4],
    bokehCount: 8,
  },
  fire: {
    behavior: "volcanic",
    count: 56,
    colors: ["#ffe48e", "#ff8e36", "#ff4a1c", "#ffd67e"],
    speed: 35,
    sizeRange: [1.5, 4.2],
    luminous: true,
    bokehCount: 9,
  },
  lair: {
    behavior: "volcanic",
    count: 58,
    colors: ["#ffccb4", "#ff5244", "#ff9e4e", "#ffe8ac"],
    speed: 37,
    sizeRange: [1.6, 4.4],
    luminous: true,
    bokehCount: 9,
  },
  rival: {
    behavior: "sparks",
    count: 44,
    colors: ["#f2bcff", "#d26cff", "#ff8cc8", "#ffe6ff"],
    speed: 24,
    sizeRange: [1.5, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  "league-hideout": {
    behavior: "sparks",
    count: 44,
    colors: ["#ffb4c2", "#ff4a68", "#da74ff"],
    speed: 24,
    sizeRange: [1.5, 3.8],
    luminous: true,
    bokehCount: 7,
  },
  "league-champion": {
    behavior: "champion",
    count: 52,
    colors: ["#fff8d0", "#f6ca4e", "#ffe896", "#ffd46a"],
    speed: 18,
    sizeRange: [1.8, 4.8],
    luminous: true,
    bokehCount: 9,
  },
};

interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Transient wake impulse velocity from card swipes, flips & dice bounces. */
  wx: number;
  wy: number;
  size: number;
  phase: number;
  freq: number;
  alpha: number;
  color: string;
  depth: number;
  kind: 0 | 1 | 2;
  rot: number;
  spin: number;
}

interface AmbientImpulse {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

const impulseQueue: AmbientImpulse[] = [];

/** Inject a fluid velocity + vortex swirl wake into nearby ambient particles
 * (card swipes, flips, dice bounces). Display only; no-op under Reduced Motion. */
export function impulseAmbient(
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius = 190,
): void {
  if (typeof document === "undefined" || stillMotion()) return;
  if (impulseQueue.length >= 16) impulseQueue.shift();
  impulseQueue.push({ x, y, vx, vy, radius });
}

interface ShootingStar {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Fast divergence-free 2D curl-noise flow field (dPsi/dy, -dPsi/dx) so embers,
 * snow, petals, and spores drift in organic swirling eddies instead of flat sine waves. */
export function curlFlow(x: number, y: number, t: number): [number, number] {
  const sx = x * 0.0042;
  const sy = y * 0.0042;
  const a1 = sx + t * 0.28;
  const b1 = sy - t * 0.21;
  const a2 = sx * 1.9 - t * 0.19 + 2.3;
  const b2 = sy * 1.9 + t * 0.24 - 1.7;
  // Stream function psi = sin(a1)cos(b1) + 0.5*cos(a2)sin(b2)
  const dPsiDy =
    -Math.sin(a1) * Math.sin(b1) + 0.95 * Math.cos(a2) * Math.cos(b2);
  const dPsiDx =
    Math.cos(a1) * Math.cos(b1) - 0.95 * Math.sin(a2) * Math.sin(b2);
  return [dPsiDy, -dPsiDx];
}

function spawnMote(
  w: number,
  h: number,
  spec: AmbientSpec,
  randomY: boolean,
): Mote {
  const depth = rand(0.45, 1.0);
  const size = rand(spec.sizeRange[0], spec.sizeRange[1]) * depth;
  const color = spec.colors[Math.floor(Math.random() * spec.colors.length)];
  const x = rand(0, w);
  const rKind = Math.random();
  const kind: 0 | 1 | 2 = rKind < 0.34 ? 0 : rKind < 0.68 ? 1 : 2;
  let y = randomY ? rand(0, h) : h + size * 2;
  let vx = rand(-8, 8) * depth;
  let vy = -spec.speed * rand(0.55, 1.35) * depth;

  if (
    spec.behavior === "snow" ||
    spec.behavior === "frost" ||
    spec.behavior === "petals" ||
    spec.behavior === "leaves"
  ) {
    y = randomY ? rand(0, h) : -size * 3;
    vx = rand(-14, 12) * depth;
    vy = spec.speed * rand(0.6, 1.3) * depth;
    if (spec.behavior === "leaves" && kind === 2) {
      // Rising harvest lantern embers
      y = randomY ? rand(0, h) : h + size * 2;
      vx = rand(-6, 6) * depth;
      vy = -spec.speed * rand(0.55, 1.05) * depth;
    }
  } else if (spec.behavior === "stars") {
    y = rand(0, h);
    vx = rand(-2.5, 2.5) * depth;
    vy = rand(-2.5, 2.5) * depth;
  } else if (spec.behavior === "fireflies") {
    if (kind === 2) {
      // Rising hearth sparks
      y = randomY ? rand(0, h) : h + size * 2;
      vx = rand(-6, 6) * depth;
      vy = -spec.speed * rand(0.85, 1.45) * depth;
    } else {
      y = rand(0, h);
      vx = rand(-14, 14) * depth;
      vy = rand(-10, 10) * depth;
    }
  } else if (spec.behavior === "spores" || spec.behavior === "sunbeams") {
    y = randomY ? rand(0, h) : h + size * 2;
    vx = rand(-10, 10) * depth;
    vy = -spec.speed * rand(0.35, 0.95) * depth;
  } else if (spec.behavior === "mist") {
    y = randomY ? rand(0, h) : h + size * 2;
    vx = rand(-6, 6);
    vy = -spec.speed * rand(0.3, 0.7);
  }

  return {
    x,
    y,
    vx,
    vy,
    wx: 0,
    wy: 0,
    size,
    phase: rand(0, Math.PI * 2),
    freq: rand(0.8, 2.4),
    alpha: rand(0.38, 0.86) * depth,
    color,
    depth,
    kind,
    rot: rand(0, Math.PI * 2),
    spin: rand(-1.4, 1.4),
  };
}

/** Smoothly damp particle alpha inside the central card-reading zone so the
 * tabletop edges sparkle while cards remain razor-clean from 5 feet away. */
function edgeWeight(x: number, y: number, w: number, h: number): number {
  const landscape = w > h * 1.2;
  const cx = 0.5;
  const dx = (x / w - cx) * 2;
  const dy = (y / h - 0.5) * 2;
  const r = landscape
    ? Math.hypot(dx * 0.96, dy * 1.12)
    : Math.hypot(dx * 1.15, dy * 0.95);
  if (r <= 0.42) return 0.24;
  if (r >= 0.85) return 1;
  const t = (r - 0.42) / 0.43;
  return 0.24 + 0.76 * t * t * (3 - 2 * t);
}

/** Strict outer-rim mask for foreground bokeh: strictly 0 over the card
 * reading zone so foreground depth orbs never obscure a single letter. */
export function rimBokehWeight(
  x: number,
  y: number,
  w: number,
  h: number,
): number {
  if (w <= 0 || h <= 0) return 0;
  const landscape = w > h * 1.2;
  const dx = (x / w - 0.5) * 2;
  const dy = (y / h - 0.5) * 2;
  const r = landscape
    ? Math.hypot(dx * 0.88, dy * 1.08)
    : Math.hypot(dx * 1.08, dy * 0.88);
  if (r <= 0.64) return 0;
  if (r >= 0.98) return 1;
  const t = (r - 0.64) / 0.34;
  return t * t * (3 - 2 * t);
}

function spawnRimShootingStar(w: number, h: number): ShootingStar | null {
  if (w < 120 || h < 120) return null;
  const corner = Math.floor(Math.random() * 4);
  const x =
    corner % 2 === 0 ? rand(w * 0.04, w * 0.18) : rand(w * 0.82, w * 0.96);
  const y = corner < 2 ? rand(h * 0.04, h * 0.18) : rand(h * 0.82, h * 0.96);
  if (edgeWeight(x, y, w, h) <= 0.7) return null;
  const angleBase =
    corner === 0
      ? rand(-0.15, 0.35)
      : corner === 1
        ? rand(Math.PI - 0.35, Math.PI + 0.15)
        : corner === 2
          ? rand(-0.35, 0.15)
          : rand(Math.PI - 0.15, Math.PI + 0.35);
  const speed = rand(230, 340);
  return {
    x,
    y,
    vx: Math.cos(angleBase) * speed,
    vy: Math.sin(angleBase) * speed,
    life: 0,
    maxLife: rand(0.55, 0.88),
    color: Math.random() < 0.65 ? "#eef6ff" : "#ffecbe",
  };
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  rot = 0,
) {
  ctx.save();
  ctx.translate(x, y);
  if (rot) ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -r);
  ctx.quadraticCurveTo(0, 0, r, 0);
  ctx.quadraticCurveTo(0, 0, 0, r);
  ctx.quadraticCurveTo(0, 0, -r, 0);
  ctx.quadraticCurveTo(0, 0, 0, -r);
  ctx.fill();
  ctx.restore();
}

/** Cap ambient particle renders to ~60 fps so 120 Hz ProMotion screens don't
 * burn double GPU/battery on slow background drift. */
const MIN_FRAME_MS = 1000 / 60 - 0.5;

type SpriteKind = "orb" | "bokeh" | "star" | "mist";
const spriteCache = new Map<string, HTMLCanvasElement>();

function hexWithAlpha(hex: string, alphaHex: string): string {
  const clean = hex.startsWith("#") ? hex.slice(1) : hex;
  if (clean.length === 6) return `#${clean}${alphaHex}`;
  if (clean.length === 3) {
    const exp = clean
      .split("")
      .map((c) => c + c)
      .join("");
    return `#${exp}${alphaHex}`;
  }
  return hex;
}

/** Pre-rendered procedural Gaussian bloom, lens-bokeh, star-glint & mist
 * sprites so every frame draws crisp HDR-style soft halos with zero GC churn. */
function getSprite(color: string, kind: SpriteKind): HTMLCanvasElement {
  const key = `${kind}:${color}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const size = kind === "bokeh" ? 96 : 64;
  const off = document.createElement("canvas");
  off.width = size;
  off.height = size;
  const gctx = off.getContext("2d");
  if (gctx) {
    const half = size / 2;
    if (kind === "orb") {
      const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, "#ffffff");
      grad.addColorStop(0.16, hexWithAlpha(color, "f2"));
      grad.addColorStop(0.4, hexWithAlpha(color, "7a"));
      grad.addColorStop(0.72, hexWithAlpha(color, "20"));
      grad.addColorStop(1, hexWithAlpha(color, "00"));
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    } else if (kind === "bokeh") {
      // Soft out-of-focus camera lens bokeh with subtle brighter aperture rim.
      const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, hexWithAlpha(color, "46"));
      grad.addColorStop(0.56, hexWithAlpha(color, "30"));
      grad.addColorStop(0.78, hexWithAlpha(color, "58"));
      grad.addColorStop(0.9, hexWithAlpha(color, "14"));
      grad.addColorStop(1, hexWithAlpha(color, "00"));
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    } else if (kind === "star") {
      // Soft outer bloom + sharp 4-point cross-glint + white core.
      const halo = gctx.createRadialGradient(half, half, 0, half, half, half);
      halo.addColorStop(0, "#ffffff");
      halo.addColorStop(0.18, hexWithAlpha(color, "b8"));
      halo.addColorStop(0.52, hexWithAlpha(color, "2e"));
      halo.addColorStop(1, hexWithAlpha(color, "00"));
      gctx.fillStyle = halo;
      gctx.fillRect(0, 0, size, size);
      gctx.fillStyle = "#ffffff";
      drawFourPointStar(gctx, half, half, half * 0.72, 0);
    } else {
      const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
      grad.addColorStop(0, hexWithAlpha(color, "cc"));
      grad.addColorStop(0.5, hexWithAlpha(color, "44"));
      grad.addColorStop(1, hexWithAlpha(color, "00"));
      gctx.fillStyle = grad;
      gctx.fillRect(0, 0, size, size);
    }
  }
  if (spriteCache.size > 240) spriteCache.clear();
  spriteCache.set(key, off);
  return off;
}

/** GPU-friendly ambient tabletop particle canvas with cached Gaussian bloom
 * sprites, curl-noise eddies, vortex wakes, and gyro depth parallax.
 * Automatically stops animating when hidden, idle, or under Reduced Motion. */
export function AmbientCanvas({
  scene,
  paused,
}: {
  scene?: string;
  paused: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const controlRef = useRef<{ start: () => void; stop: () => void } | null>(
    null,
  );

  useEffect(() => {
    if (stillMotion()) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const spec = SPECS[scene ?? "tavern"] ?? SPECS.tavern;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(2, window.devicePixelRatio || 1);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();

    const motes: Mote[] = Array.from({ length: spec.count }, () =>
      spawnMote(w, h, spec, true),
    );
    let shootingStar: ShootingStar | null = null;
    let nextShoot = rand(4.0, 8.5);
    let tiltX = 0;
    let tiltY = 0;
    const unsubTilt = subscribeTilt(({ nx, ny }) => {
      tiltX = nx;
      tiltY = ny;
    });

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (pausedRef.current) {
        raf = 0;
        return;
      }
      const frameDelta = now - last;
      if (frameDelta < MIN_FRAME_MS) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, frameDelta / 1000));
      last = now;
      elapsed += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      const swirlScale =
        spec.behavior === "snow" || spec.behavior === "frost"
          ? 18
          : spec.behavior === "petals" || spec.behavior === "leaves"
            ? 24
            : spec.behavior === "stars"
              ? 4
              : spec.behavior === "volcanic"
                ? 22
                : 14;

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const [cx, cy] = curlFlow(m.x, m.y, elapsed * 0.85 + m.phase * 0.12);
        const sway = Math.sin(elapsed * m.freq + m.phase);
        m.rot += m.spin * dt;

        if (spec.behavior === "fireflies" && m.kind !== 2) {
          m.x += (m.vx + cx * 22) * dt;
          m.y += (m.vy + cy * 18) * dt;
        } else {
          m.x += (m.vx + cx * swirlScale * m.depth) * dt;
          m.y += (m.vy + cy * swirlScale * 0.42 * m.depth) * dt;
        }

        // Apply fluid velocity + tangential swirl vortex wakes from swipes/dice.
        if (impulseQueue.length) {
          for (let q = 0; q < impulseQueue.length; q++) {
            const imp = impulseQueue[q];
            const dx = m.x - imp.x;
            const dy = m.y - imp.y;
            const dist = Math.hypot(dx, dy);
            if (dist < imp.radius) {
              const falloff = (1 - dist / imp.radius) * m.depth;
              const inv = dist > 1 ? 1 / dist : 0;
              // Tangential swirl perpendicular to radius for organic fluid eddy.
              const swirl = Math.hypot(imp.vx, imp.vy) * 0.34 * falloff;
              m.wx += imp.vx * falloff + -dy * inv * swirl;
              m.wy += imp.vy * falloff + dx * inv * swirl;
            }
          }
        }
        if (m.wx !== 0 || m.wy !== 0) {
          m.x += m.wx * dt;
          m.y += m.wy * dt;
          const damp = Math.max(0, 1 - 2.4 * dt);
          m.wx *= damp;
          m.wy *= damp;
          if (Math.abs(m.wx) < 0.2 && Math.abs(m.wy) < 0.2) {
            m.wx = 0;
            m.wy = 0;
          }
        }

        // Wrap / recycle motes seamlessly at screen bounds.
        const falling =
          spec.behavior === "snow" ||
          spec.behavior === "frost" ||
          spec.behavior === "petals" ||
          (spec.behavior === "leaves" && m.kind !== 2);
        const wandering =
          spec.behavior === "stars" ||
          (spec.behavior === "fireflies" && m.kind !== 2);

        if (falling) {
          if (m.y > h + 16) {
            m.y = -12;
            m.x = rand(0, w);
          }
        } else if (wandering) {
          if (m.x < -14) m.x = w + 14;
          else if (m.x > w + 14) m.x = -14;
          if (m.y < -14) m.y = h + 14;
          else if (m.y > h + 14) m.y = -14;
        } else {
          if (m.y < -16) {
            m.y = h + 12;
            m.x = rand(0, w);
          }
        }
        if (m.x < -20) m.x = w + 20;
        else if (m.x > w + 20) m.x = -20;

        // Parallax draw position reacts gently to live tilt / gyro.
        const px = m.x + tiltX * 16 * m.depth;
        const py = m.y + tiltY * 12 * m.depth;

        const pulse =
          spec.behavior === "stars" ||
          spec.behavior === "fireflies" ||
          spec.behavior === "lounge" ||
          spec.behavior === "arcane"
            ? 0.34 +
              0.66 * (0.5 + 0.5 * Math.sin(elapsed * m.freq * 1.45 + m.phase))
            : 0.72 + 0.28 * sway;

        const weight = edgeWeight(px, py, w, h);
        const alpha = m.alpha * pulse * weight;
        if (alpha < 0.02) continue;

        const useAdditive =
          !!spec.luminous ||
          (spec.behavior === "leaves" && m.kind === 2) ||
          (spec.behavior === "frost" && m.kind === 1);
        ctx.globalCompositeOperation = useAdditive ? "lighter" : "source-over";
        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;
        ctx.strokeStyle = m.color;

        if (spec.behavior === "champagne") {
          if (m.kind === 0) {
            ctx.globalCompositeOperation = "source-over";
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(px, py, m.size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = alpha * 0.85;
            const glint = getSprite(m.color, "orb");
            const gr = m.size * 0.9;
            ctx.drawImage(
              glint,
              px - m.size * 0.32 - gr,
              py - m.size * 0.32 - gr,
              gr * 2,
              gr * 2,
            );
          } else if (m.kind === 1) {
            const spr = getSprite(m.color, "orb");
            const r = m.size * 3.1;
            ctx.globalAlpha = alpha * 0.78;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          } else {
            const spr = getSprite(m.color, "star");
            const r = m.size * 2.5;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          }
        } else if (spec.behavior === "bubbles") {
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(px, py, m.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.7;
          const glint = getSprite("#ffffff", "orb");
          const gr = Math.max(2, m.size * 0.65);
          ctx.drawImage(
            glint,
            px - m.size * 0.3 - gr,
            py - m.size * 0.3 - gr,
            gr * 2,
            gr * 2,
          );
        } else if (spec.behavior === "lounge") {
          if (m.kind === 0) {
            const spr = getSprite(m.color, "star");
            const r = m.size * 2.8;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          } else if (m.kind === 1) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(m.rot * 0.25);
            ctx.globalAlpha = alpha * 0.38;
            ctx.beginPath();
            ctx.ellipse(0, 0, m.size * 2.4, m.size * 0.48, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            const spr = getSprite(m.color, "orb");
            const r = m.size * 3.2;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          }
        } else if (spec.behavior === "stars") {
          const spr = getSprite(
            m.color,
            m.size > 1.85 || m.kind === 0 ? "star" : "orb",
          );
          const r = m.size * (m.kind === 0 ? 3.2 : 2.3);
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        } else if (spec.behavior === "fireflies") {
          const spr = getSprite(m.color, "orb");
          const r = m.size * (m.kind === 2 ? 2.7 : 3.8);
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        } else if (spec.behavior === "petals") {
          if (m.kind === 2) {
            ctx.globalCompositeOperation = "lighter";
            const spr = getSprite(m.color, "orb");
            const r = m.size * 2.4;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          } else {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(m.rot);
            ctx.scale(1, 0.55 + 0.45 * Math.abs(Math.cos(m.rot * 0.7)));
            const r = m.size * 1.5;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.bezierCurveTo(r * 0.95, -r * 0.4, r * 0.85, r * 0.75, 0, r);
            ctx.bezierCurveTo(-r * 0.85, r * 0.75, -r * 0.95, -r * 0.4, 0, -r);
            ctx.fill();
            ctx.restore();
          }
        } else if (spec.behavior === "leaves") {
          if (m.kind === 2) {
            const spr = getSprite(m.color, "orb");
            const r = m.size * 2.9;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          } else {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(m.rot);
            ctx.scale(1, 0.6 + 0.4 * Math.abs(Math.sin(m.rot * 0.6)));
            const r = m.size * 1.65;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.quadraticCurveTo(r * 0.95, 0, 0, r);
            ctx.quadraticCurveTo(-r * 0.95, 0, 0, -r);
            ctx.fill();
            ctx.restore();
          }
        } else if (spec.behavior === "frost") {
          if (m.kind === 0 && m.size > 2.2) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(m.rot * 0.5);
            ctx.lineWidth = 1;
            const r = m.size * 1.45;
            for (let arm = 0; arm < 3; arm++) {
              const a = (arm * Math.PI) / 3;
              const dx = Math.cos(a) * r;
              const dy = Math.sin(a) * r;
              ctx.beginPath();
              ctx.moveTo(-dx, -dy);
              ctx.lineTo(dx, dy);
              ctx.stroke();
            }
            ctx.restore();
          } else if (m.kind === 1) {
            const spr = getSprite(m.color, "star");
            const r = m.size * 2.7;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          } else {
            const spr = getSprite(m.color, "orb");
            const r = m.size * 2.2;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          }
        } else if (spec.behavior === "sunbeams") {
          const spr = getSprite(m.color, m.kind === 0 ? "orb" : "star");
          const r = m.size * (m.kind === 0 ? 3.4 : 2.6);
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        } else if (spec.behavior === "arcane") {
          if (m.kind === 0) {
            ctx.save();
            ctx.translate(px, py);
            ctx.rotate(m.rot * 0.4);
            const r = m.size * 1.4;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r, 0);
            ctx.lineTo(0, r);
            ctx.lineTo(-r, 0);
            ctx.closePath();
            ctx.stroke();
            ctx.restore();
            const core = getSprite(m.color, "orb");
            const cr = m.size * 1.8;
            ctx.drawImage(core, px - cr, py - cr, cr * 2, cr * 2);
          } else {
            const spr = getSprite(m.color, m.kind === 1 ? "orb" : "star");
            const r = m.size * 3.0;
            ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
          }
        } else if (spec.behavior === "mist") {
          const r = m.size * 2.6;
          ctx.drawImage(getSprite(m.color, "mist"), px - r, py - r, r * 2, r * 2);
        } else if (spec.behavior === "champion") {
          const spr = getSprite(m.color, m.kind === 0 ? "star" : "orb");
          const r = m.size * 3.2;
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        } else if (spec.behavior === "sparks" && m.kind === 0) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(Math.atan2(m.vy + m.wy, m.vx + m.wx));
          ctx.lineWidth = Math.max(1.1, m.size * 0.55);
          ctx.lineCap = "round";
          ctx.beginPath();
          ctx.moveTo(-m.size * 2.4, 0);
          ctx.lineTo(m.size * 2.4, 0);
          ctx.stroke();
          ctx.restore();
          const spr = getSprite(m.color, "orb");
          const r = m.size * 2.0;
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        } else {
          // Luminous Gaussian bloom ember / spore / snow crystal / volcanic spark
          const spr = getSprite(
            m.color,
            spec.behavior === "snow" ? "mist" : "orb",
          );
          const r = m.size * (spec.behavior === "snow" ? 2.1 : 3.0);
          ctx.drawImage(spr, px - r, py - r, r * 2, r * 2);
        }
      }
      if (impulseQueue.length) impulseQueue.length = 0;

      // Shooting stars for Starlight/Observatory & Wizard's Tower, on outer rim
      if (spec.behavior === "stars") {
        if (!shootingStar) {
          nextShoot -= dt;
          if (nextShoot <= 0) {
            shootingStar = spawnRimShootingStar(w, h);
            nextShoot = rand(4.5, 9.5);
          }
        } else {
          shootingStar.life += dt;
          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;
          const tailX = shootingStar.x - shootingStar.vx * 0.18;
          const tailY = shootingStar.y - shootingStar.vy * 0.18;
          const rimHead = edgeWeight(shootingStar.x, shootingStar.y, w, h);
          const rimTail = edgeWeight(tailX, tailY, w, h);
          const progress = shootingStar.life / shootingStar.maxLife;
          if (progress >= 1 || rimHead <= 0.7 || rimTail <= 0.7) {
            shootingStar = null;
          } else {
            const fade = Math.sin(progress * Math.PI);
            ctx.globalCompositeOperation = "lighter";
            const grad = ctx.createLinearGradient(
              tailX,
              tailY,
              shootingStar.x,
              shootingStar.y,
            );
            grad.addColorStop(0, hexWithAlpha(shootingStar.color, "00"));
            grad.addColorStop(1, shootingStar.color);
            ctx.globalAlpha = 0.85 * fade;
            ctx.strokeStyle = grad;
            ctx.lineWidth = 2.0;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(shootingStar.x, shootingStar.y);
            ctx.stroke();
            const head = getSprite(shootingStar.color, "star");
            ctx.globalAlpha = 0.95 * fade;
            ctx.drawImage(head, shootingStar.x - 10, shootingStar.y - 10, 20, 20);
          }
        }
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || pausedRef.current) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    controlRef.current = { start, stop };
    window.addEventListener("resize", resize, { passive: true });
    if (!pausedRef.current) start();
    return () => {
      stop();
      unsubTilt();
      controlRef.current = null;
      window.removeEventListener("resize", resize);
    };
  }, [scene]);

  useEffect(() => {
    if (paused) controlRef.current?.stop();
    else controlRef.current?.start();
  }, [paused]);

  return <canvas ref={ref} className="ambient-canvas" aria-hidden="true" />;
}

interface BokehOrb {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  phase: number;
  freq: number;
  alpha: number;
  depth: number;
}

/** Out-of-focus foreground depth plane: 6–9 large, silky bokeh orbs drifting
 * lazily across the outer viewport rim with inverted gyro parallax. Strictly
 * masked to 0 opacity inside the central card-reading zone (`rimBokehWeight`). */
export function ForegroundBokeh({
  scene,
  paused,
  dimmed,
}: {
  scene?: string;
  paused: boolean;
  dimmed?: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const pausedRef = useRef(paused);
  pausedRef.current = paused;
  const controlRef = useRef<{ start: () => void; stop: () => void } | null>(
    null,
  );

  useEffect(() => {
    if (stillMotion()) return;
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const spec = SPECS[scene ?? "tavern"] ?? SPECS.tavern;
    const count = spec.bokehCount ?? 7;
    let w = window.innerWidth;
    let h = window.innerHeight;
    let dpr = Math.min(1.5, window.devicePixelRatio || 1);

    const resize = () => {
      w = window.innerWidth;
      h = window.innerHeight;
      dpr = Math.min(1.5, window.devicePixelRatio || 1);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
    };
    resize();

    const falling =
      spec.behavior === "snow" ||
      spec.behavior === "frost" ||
      spec.behavior === "petals" ||
      spec.behavior === "leaves";

    const orbs: BokehOrb[] = Array.from({ length: count }, (_, idx) => {
      // Seed along outer rim edges so they appear immediately at frame 0.
      const left = idx % 2 === 0;
      const depth = rand(0.65, 1.15);
      return {
        x: left ? rand(0, w * 0.24) : rand(w * 0.76, w),
        y: rand(0, h),
        vx: rand(-5, 5),
        vy: falling ? rand(7, 15) * depth : -rand(6, 14) * depth,
        radius: rand(18, 42) * depth,
        color: spec.colors[idx % spec.colors.length],
        phase: rand(0, Math.PI * 2),
        freq: rand(0.35, 0.85),
        alpha: rand(0.18, 0.34),
        depth,
      };
    });

    let tiltX = 0;
    let tiltY = 0;
    const unsubTilt = subscribeTilt(({ nx, ny }) => {
      tiltX = nx;
      tiltY = ny;
    });

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      if (pausedRef.current) {
        raf = 0;
        return;
      }
      const frameDelta = now - last;
      if (frameDelta < MIN_FRAME_MS) {
        raf = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, frameDelta / 1000));
      last = now;
      elapsed += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = spec.luminous ? "lighter" : "source-over";

      for (let i = 0; i < orbs.length; i++) {
        const o = orbs[i];
        const [cx, cy] = curlFlow(o.x * 0.6, o.y * 0.6, elapsed * 0.5);
        o.x += (o.vx + cx * 10) * dt;
        o.y += (o.vy + cy * 6) * dt;

        const pad = o.radius + 20;
        if (falling && o.y > h + pad) {
          o.y = -pad;
          o.x = Math.random() < 0.5 ? rand(0, w * 0.24) : rand(w * 0.76, w);
        } else if (!falling && o.y < -pad) {
          o.y = h + pad;
          o.x = Math.random() < 0.5 ? rand(0, w * 0.24) : rand(w * 0.76, w);
        }
        if (o.x < -pad) o.x = w + pad;
        else if (o.x > w + pad) o.x = -pad;

        // Inverted stronger parallax makes foreground bokeh float in front of the table.
        const px = o.x - tiltX * 28 * o.depth;
        const py = o.y - tiltY * 22 * o.depth;
        const mask = rimBokehWeight(px, py, w, h);
        if (mask <= 0.01) continue;

        const pulse = 0.72 + 0.28 * Math.sin(elapsed * o.freq + o.phase);
        const alpha = o.alpha * pulse * mask;
        if (alpha < 0.01) continue;

        const spr = getSprite(o.color, "bokeh");
        ctx.globalAlpha = alpha;
        ctx.drawImage(
          spr,
          px - o.radius,
          py - o.radius,
          o.radius * 2,
          o.radius * 2,
        );
      }

      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || pausedRef.current) return;
      last = performance.now();
      raf = requestAnimationFrame(tick);
    };
    const stop = () => {
      if (!raf) return;
      cancelAnimationFrame(raf);
      raf = 0;
    };
    controlRef.current = { start, stop };
    window.addEventListener("resize", resize, { passive: true });
    if (!pausedRef.current) start();
    return () => {
      stop();
      unsubTilt();
      controlRef.current = null;
      window.removeEventListener("resize", resize);
    };
  }, [scene]);

  useEffect(() => {
    if (paused) controlRef.current?.stop();
    else controlRef.current?.start();
  }, [paused]);

  if (typeof document === "undefined") return null;
  return createPortal(
    <canvas
      ref={ref}
      className={`foreground-bokeh${paused ? " paused" : ""}${dimmed ? " dimmed" : ""}`}
      aria-hidden="true"
    />,
    document.body,
  );
}
