import { useEffect, useRef } from "react";
import { stillMotion } from "../presentation/motion";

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
}

const SPECS: Readonly<Record<string, AmbientSpec>> = {
  tavern: {
    behavior: "embers",
    count: 34,
    colors: ["#ffcf82", "#f5a442", "#ffe9ba", "#e87828"],
    speed: 18,
    sizeRange: [1.4, 3.6],
  },
  inn: {
    behavior: "embers",
    count: 26,
    colors: ["#ffd694", "#f0ae54", "#fff0cc"],
    speed: 13,
    sizeRange: [1.2, 3.0],
  },
  speakeasy: {
    behavior: "lounge",
    count: 38,
    colors: ["#ffe4a6", "#e6b458", "#fff4d4", "#d97a6c"],
    speed: 12,
    sizeRange: [1.5, 4.0],
  },
  vip: {
    behavior: "champagne",
    count: 42,
    colors: ["#fff3cf", "#ebd08c", "#d8a8f0", "#ffe8a6"],
    speed: 22,
    sizeRange: [2.0, 5.6],
  },
  cabin: {
    behavior: "fireflies",
    count: 38,
    colors: ["#e8f89a", "#ffd470", "#c8f06a", "#ff9e4a"],
    speed: 16,
    sizeRange: [1.8, 4.2],
  },
  observatory: {
    behavior: "stars",
    count: 48,
    colors: ["#eef5ff", "#b8d4ff", "#ffe9ba", "#9ab8ff"],
    speed: 6,
    sizeRange: [1.2, 3.6],
  },
  spring: {
    behavior: "petals",
    count: 38,
    colors: ["#ffd9e2", "#f4b4c2", "#fff2cf", "#ffe6ec"],
    speed: 16,
    sizeRange: [2.2, 5.2],
  },
  summer: {
    behavior: "sunbeams",
    count: 38,
    colors: ["#ffe49a", "#f4c058", "#9be7f2", "#fff6d6"],
    speed: 14,
    sizeRange: [1.8, 4.8],
  },
  autumn: {
    behavior: "leaves",
    count: 36,
    colors: ["#e88c3a", "#c84f24", "#f0b954", "#ffb066"],
    speed: 19,
    sizeRange: [2.4, 5.4],
  },
  winter: {
    behavior: "frost",
    count: 48,
    colors: ["#ffffff", "#d8ecff", "#a9d6f8", "#eef7ff"],
    speed: 24,
    sizeRange: [1.6, 4.6],
  },
  "arcane-sanctum": {
    behavior: "arcane",
    count: 42,
    colors: ["#d8b468", "#b98cff", "#f5de9a", "#8d63e6"],
    speed: 15,
    sizeRange: [1.6, 4.4],
  },
  "gilded-crusade": {
    behavior: "sunbeams",
    count: 42,
    colors: ["#fff2c4", "#ebc262", "#ffcf76", "#ffd6a0"],
    speed: 15,
    sizeRange: [1.8, 4.8],
  },
  "championship-gold": {
    behavior: "champion",
    count: 46,
    colors: ["#fff6cc", "#f5c84c", "#ffe694", "#a8c8ff"],
    speed: 18,
    sizeRange: [1.8, 5.0],
  },
  "shadow-syndicate": {
    behavior: "sparks",
    count: 40,
    colors: ["#ff7088", "#c888ff", "#e8eef8", "#ff4868"],
    speed: 25,
    sizeRange: [1.4, 3.8],
  },
  tower: {
    behavior: "stars",
    count: 46,
    colors: ["#fff6dc", "#c8c4ff", "#a4b0ff", "#ffe4a0"],
    speed: 7,
    sizeRange: [1.2, 3.6],
  },
  hidden: {
    behavior: "stars",
    count: 42,
    colors: ["#f4dc9e", "#c8a8ff", "#e8d8ff", "#ffdf88"],
    speed: 9,
    sizeRange: [1.4, 3.8],
  },
  forest: {
    behavior: "spores",
    count: 38,
    colors: ["#dff5a8", "#9ae062", "#f4ffc8", "#74c254"],
    speed: 14,
    sizeRange: [1.6, 4.2],
  },
  "league-route": {
    behavior: "spores",
    count: 34,
    colors: ["#e8ffba", "#9ae474", "#fff4c0", "#76cc68"],
    speed: 15,
    sizeRange: [1.5, 3.8],
  },
  marsh: {
    behavior: "bubbles",
    count: 32,
    colors: ["#c8e878", "#9cd050", "#e2f5a8"],
    speed: 17,
    sizeRange: [2.4, 6.2],
  },
  coast: {
    behavior: "bubbles",
    count: 36,
    colors: ["#a8f4ec", "#56ded6", "#dcfcf8"],
    speed: 19,
    sizeRange: [2.2, 5.8],
  },
  mines: {
    behavior: "embers",
    count: 36,
    colors: ["#ffdc88", "#f0b440", "#fff0c4"],
    speed: 16,
    sizeRange: [1.4, 3.6],
  },
  crypt: {
    behavior: "mist",
    count: 28,
    colors: ["#d8f4df", "#9cdcb0", "#eefaf0"],
    speed: 11,
    sizeRange: [3.2, 8.5],
  },
  frost: {
    behavior: "snow",
    count: 48,
    colors: ["#ffffff", "#dff2ff", "#bfe4ff"],
    speed: 26,
    sizeRange: [1.5, 4.4],
  },
  fire: {
    behavior: "volcanic",
    count: 46,
    colors: ["#ffe08a", "#ff8a34", "#ff4a1c", "#ffd27a"],
    speed: 34,
    sizeRange: [1.5, 4.0],
  },
  lair: {
    behavior: "volcanic",
    count: 48,
    colors: ["#ffc8b0", "#ff5244", "#ff9a4a", "#ffe4a8"],
    speed: 36,
    sizeRange: [1.6, 4.2],
  },
  rival: {
    behavior: "sparks",
    count: 36,
    colors: ["#f0b8ff", "#d068ff", "#ff88c8", "#ffe4ff"],
    speed: 24,
    sizeRange: [1.4, 3.6],
  },
  "league-hideout": {
    behavior: "sparks",
    count: 36,
    colors: ["#ffb0be", "#ff4866", "#d870ff"],
    speed: 24,
    sizeRange: [1.4, 3.6],
  },
  "league-champion": {
    behavior: "champion",
    count: 44,
    colors: ["#fff6cc", "#f5c84c", "#ffe694", "#ffd268"],
    speed: 18,
    sizeRange: [1.8, 4.8],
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

/** Inject a fluid velocity wake into nearby ambient particles (card swipes,
 * flips, dice bounces). Display only; no-op under Reduced Motion. */
export function impulseAmbient(
  x: number,
  y: number,
  vx: number,
  vy: number,
  radius = 190,
): void {
  if (typeof document === "undefined" || stillMotion()) return;
  if (impulseQueue.length >= 12) impulseQueue.shift();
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
    alpha: rand(0.32, 0.78) * depth,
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

function spawnRimShootingStar(w: number, h: number): ShootingStar | null {
  if (w < 120 || h < 120) return null;
  // Pick a corner along the outer rim so the streak glides tangentially outside
  // the central reading zone (edgeWeight > 0.7).
  const corner = Math.floor(Math.random() * 4);
  const x = corner % 2 === 0 ? rand(w * 0.04, w * 0.18) : rand(w * 0.82, w * 0.96);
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
  const speed = rand(210, 310);
  return {
    x,
    y,
    vx: Math.cos(angleBase) * speed,
    vy: Math.sin(angleBase) * speed,
    life: 0,
    maxLife: rand(0.55, 0.85),
    color: Math.random() < 0.65 ? "#eef5ff" : "#ffe9ba",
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
const MIST_SPRITE_SIZE = 64;
const mistSprites = new Map<string, HTMLCanvasElement>();

function getMistSprite(color: string): HTMLCanvasElement {
  const cached = mistSprites.get(color);
  if (cached) return cached;
  const off = document.createElement("canvas");
  off.width = MIST_SPRITE_SIZE;
  off.height = MIST_SPRITE_SIZE;
  const gctx = off.getContext("2d");
  if (gctx) {
    const half = MIST_SPRITE_SIZE / 2;
    const grad = gctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, color);
    grad.addColorStop(1, "transparent");
    gctx.fillStyle = grad;
    gctx.fillRect(0, 0, MIST_SPRITE_SIZE, MIST_SPRITE_SIZE);
  }
  mistSprites.set(color, off);
  return off;
}

/** GPU-friendly ambient tabletop particle canvas (Phase 10+). Automatically
 * stops animating when hidden, idle, or under Reduced Motion. */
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
    let nextShoot = rand(4.5, 9.5);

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

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const sway = Math.sin(elapsed * m.freq + m.phase);
        const swayY = Math.cos(elapsed * m.freq * 0.73 + m.phase * 1.4);
        m.rot += m.spin * dt;

        if (spec.behavior === "fireflies" && m.kind !== 2) {
          // Curved organic sinusoidal wander
          m.x += (m.vx + sway * 16) * dt;
          m.y += (m.vy + swayY * 12) * dt;
        } else {
          const swayAmp =
            spec.behavior === "snow" || spec.behavior === "frost"
              ? 14
              : spec.behavior === "petals" || spec.behavior === "leaves"
                ? 22
                : 9;
          m.x += (m.vx + sway * swayAmp) * dt;
          m.y += m.vy * dt;
        }
        // Apply fluid wake impulses from card swipes, flips & dice impacts.
        if (impulseQueue.length) {
          for (let q = 0; q < impulseQueue.length; q++) {
            const imp = impulseQueue[q];
            const dx = m.x - imp.x;
            const dy = m.y - imp.y;
            const dist = Math.hypot(dx, dy);
            if (dist < imp.radius) {
              const falloff = (1 - dist / imp.radius) * m.depth;
              m.wx += imp.vx * falloff;
              m.wy += imp.vy * falloff;
            }
          }
        }
        if (m.wx !== 0 || m.wy !== 0) {
          m.x += m.wx * dt;
          m.y += m.wy * dt;
          const damp = Math.max(0, 1 - 2.6 * dt);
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
          if (m.y > h + 14) {
            m.y = -10;
            m.x = rand(0, w);
          }
        } else if (wandering) {
          if (m.x < -12) m.x = w + 12;
          else if (m.x > w + 12) m.x = -12;
          if (m.y < -12) m.y = h + 12;
          else if (m.y > h + 12) m.y = -12;
        } else {
          if (m.y < -14) {
            m.y = h + 10;
            m.x = rand(0, w);
          }
        }
        if (m.x < -18) m.x = w + 18;
        else if (m.x > w + 18) m.x = -18;

        const pulse =
          spec.behavior === "stars" ||
          spec.behavior === "fireflies" ||
          spec.behavior === "lounge" ||
          spec.behavior === "arcane"
            ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * m.freq * 1.4 + m.phase))
            : 0.72 + 0.28 * sway;

        const weight = edgeWeight(m.x, m.y, w, h);
        const alpha = m.alpha * pulse * weight;
        if (alpha < 0.02) continue;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;
        ctx.strokeStyle = m.color;

        if (spec.behavior === "champagne") {
          if (m.kind === 0) {
            // Dual-layer hollow specular bubble
            ctx.lineWidth = 1.1;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = alpha * 0.36;
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.arc(m.x, m.y, Math.max(0.8, m.size * 0.66), 0, Math.PI * 2);
            ctx.stroke();
            ctx.globalAlpha = alpha * 0.78;
            ctx.beginPath();
            ctx.arc(
              m.x - m.size * 0.32,
              m.y - m.size * 0.32,
              Math.max(0.75, m.size * 0.24),
              0,
              Math.PI * 2,
            );
            ctx.fill();
          } else if (m.kind === 1) {
            // Soft gold-leaf bokeh
            ctx.globalAlpha = alpha * 0.34;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 1.65, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.72;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.68, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Violet / champagne stardust
            drawFourPointStar(ctx, m.x, m.y, m.size * 1.1, m.rot * 0.4);
          }
        } else if (spec.behavior === "bubbles") {
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = alpha * 0.65;
          ctx.beginPath();
          ctx.arc(
            m.x - m.size * 0.3,
            m.y - m.size * 0.3,
            Math.max(0.7, m.size * 0.24),
            0,
            Math.PI * 2,
          );
          ctx.fill();
        } else if (spec.behavior === "lounge") {
          if (m.kind === 0) {
            // Rotating 4-point Art Deco diamond-cut gold glint
            drawFourPointStar(ctx, m.x, m.y, m.size * 1.55, m.rot);
          } else if (m.kind === 1) {
            // Subtle warm wisp
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot * 0.25);
            ctx.globalAlpha = alpha * 0.42;
            ctx.beginPath();
            ctx.ellipse(0, 0, m.size * 2.2, m.size * 0.45, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            // Drifting amber dust + warm halo
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.25;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (spec.behavior === "stars") {
          if (m.size > 1.9 || m.kind === 0) {
            drawFourPointStar(ctx, m.x, m.y, m.size * 1.45);
          } else {
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (spec.behavior === "fireflies") {
          if (m.kind === 2) {
            // Rising hearth spark
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.78, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.3;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 1.85, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Pulsing firefly core + soft lantern aura
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.9, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.28;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.6, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (spec.behavior === "petals") {
          if (m.kind === 2) {
            // Warm sunlit pollen mote
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.55, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Tumbling curved cherry-blossom petal
            ctx.save();
            ctx.translate(m.x, m.y);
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
            // Warm harvest lantern ember
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.72, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.28;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 1.9, 0, Math.PI * 2);
            ctx.fill();
          } else {
            // Tumbling russet/gold autumn leaf silhouette
            ctx.save();
            ctx.translate(m.x, m.y);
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
            // Crystalline 6-arm snowflake
            ctx.save();
            ctx.translate(m.x, m.y);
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
            drawFourPointStar(ctx, m.x, m.y, m.size * 1.25, m.rot * 0.2);
          } else {
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (spec.behavior === "sunbeams") {
          if (m.kind === 0) {
            ctx.globalAlpha = alpha * 0.32;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.1, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.78;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.8, 0, Math.PI * 2);
            ctx.fill();
          } else {
            drawFourPointStar(ctx, m.x, m.y, m.size * 1.15, m.rot * 0.3);
          }
        } else if (spec.behavior === "arcane") {
          if (m.kind === 0) {
            // Slow-rotating small geometric diamond rune
            ctx.save();
            ctx.translate(m.x, m.y);
            ctx.rotate(m.rot * 0.4);
            const r = m.size * 1.35;
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(0, -r);
            ctx.lineTo(r, 0);
            ctx.lineTo(0, r);
            ctx.lineTo(-r, 0);
            ctx.closePath();
            ctx.stroke();
            ctx.beginPath();
            ctx.arc(0, 0, r * 0.26, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          } else {
            // Luminous mana wisp
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 0.85, 0, Math.PI * 2);
            ctx.fill();
            ctx.globalAlpha = alpha * 0.3;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.2, 0, Math.PI * 2);
            ctx.fill();
          }
        } else if (spec.behavior === "mist") {
          const r = m.size * 2.2;
          ctx.drawImage(getMistSprite(m.color), m.x - r, m.y - r, r * 2, r * 2);
        } else if (spec.behavior === "champion") {
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha * 0.28;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else if (spec.behavior === "sparks" && m.kind === 0) {
          ctx.save();
          ctx.translate(m.x, m.y);
          ctx.rotate(Math.atan2(m.vy, m.vx));
          ctx.lineWidth = Math.max(1, m.size * 0.5);
          ctx.beginPath();
          ctx.moveTo(-m.size * 1.8, 0);
          ctx.lineTo(m.size * 1.8, 0);
          ctx.stroke();
          ctx.restore();
        } else {
          // Soft glowing ember / snowflake / spore / prism mote
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
          if (m.size > 2) {
            ctx.globalAlpha = alpha * 0.32;
            ctx.beginPath();
            ctx.arc(m.x, m.y, m.size * 2.1, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }
      if (impulseQueue.length) impulseQueue.length = 0;

      // Rare shooting-star streaks for Starlight/Observatory, strictly on outer rim
      if (spec.behavior === "stars") {
        if (!shootingStar) {
          nextShoot -= dt;
          if (nextShoot <= 0) {
            shootingStar = spawnRimShootingStar(w, h);
            nextShoot = rand(5.5, 11.5);
          }
        } else {
          shootingStar.life += dt;
          const prevX = shootingStar.x;
          const prevY = shootingStar.y;
          shootingStar.x += shootingStar.vx * dt;
          shootingStar.y += shootingStar.vy * dt;
          const tailX = shootingStar.x - shootingStar.vx * 0.14;
          const tailY = shootingStar.y - shootingStar.vy * 0.14;
          const rimHead = edgeWeight(shootingStar.x, shootingStar.y, w, h);
          const rimTail = edgeWeight(tailX, tailY, w, h);
          const progress = shootingStar.life / shootingStar.maxLife;
          if (progress >= 1 || rimHead <= 0.7 || rimTail <= 0.7) {
            shootingStar = null;
          } else {
            const fade = Math.sin(progress * Math.PI);
            ctx.globalAlpha = 0.72 * fade;
            ctx.strokeStyle = shootingStar.color;
            ctx.lineWidth = 1.6;
            ctx.lineCap = "round";
            ctx.beginPath();
            ctx.moveTo(tailX, tailY);
            ctx.lineTo(shootingStar.x, shootingStar.y);
            ctx.stroke();
            ctx.globalAlpha = 0.9 * fade;
            ctx.fillStyle = shootingStar.color;
            ctx.beginPath();
            ctx.arc(prevX, prevY, 1.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      }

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
