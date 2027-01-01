// One full-viewport canvas for every moment's particles (2026-11-01, overhauled
// 2026-12-31): cached Gaussian bloom sprites, tapered ribbon trails, shockwave
// rings, anamorphic lens flares, tabletop bounce physics, firework crackle
// sub-emitters, and homing card-to-HUD streams. Created on first use, driven by
// one requestAnimationFrame that stops when the last particle dies, capped so a
// busy second never drops frames on a phone. Display only.

import { stillMotion } from "../../presentation/motion";
import { flashLight } from "../../presentation/lighting";

export type Preset =
  | "confetti"
  | "sparks"
  | "embers"
  | "coins"
  | "implode"
  | "shards"
  | "firework"
  | "dust"
  | "streaks"
  | "motes"
  | "shockwave"
  | "flare"
  | "smoke";

interface TrailPoint {
  x: number;
  y: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Seconds lived and the lifespan. */
  t: number;
  life: number;
  size: number;
  rot: number;
  spin: number;
  color: string;
  shape:
    | "rect"
    | "glow"
    | "coin"
    | "shard"
    | "dot"
    | "streak"
    | "ring"
    | "flare"
    | "star";
  gravity: number;
  drag: number;
  /** Fade in over the first share of life (motes drawn inward). */
  fadeIn: number;
  /** Optional tapered motion-trail history for luminous flying particles. */
  trail?: TrailPoint[];
  /** Virtual tabletop bounce plane (coins & shards). */
  bounceY?: number;
  bouncesLeft?: number;
  /** Sub-emitter tag: spawns crackling micro-sparks near end of life. */
  crackle?: boolean;
  /** Optional Bezier homing stream trajectory from source to HUD target. */
  homing?: {
    sx: number;
    sy: number;
    cx1: number;
    cy1: number;
    cx2: number;
    cy2: number;
    tx: number;
    ty: number;
    onArrive?: () => void;
  };
}

export interface BurstOptions {
  /** Centre in CSS pixels; defaults to the middle of the screen. */
  x?: number;
  y?: number;
  count?: number;
  colors?: string[];
  /** Scales speed (and reach). */
  power?: number;
  /** For `implode` or `shockwave`: starting/target radius. */
  radius?: number;
  /** Spread in radians around `angle`; a full circle by default. */
  spread?: number;
  angle?: number;
  /** Target plane: "over" (above cards/HUD, default) or "under" (beneath cards). */
  layer?: "over" | "under";
}

export interface StreamOptions {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  count?: number;
  colors?: string[];
  duration?: number;
  /** Optional callback fired once when the stream's lead wisp hits the target. */
  onArrive?: () => void;
}

const CAP = 560;
const GOLD = ["#ffe9a8", "#f2c94c", "#d9a336", "#fff6d6"];

let canvas: HTMLCanvasElement | null = null;
let ctx: CanvasRenderingContext2D | null = null;
let underCanvas: HTMLCanvasElement | null = null;
let underCtx: CanvasRenderingContext2D | null = null;
let particles: Particle[] = [];
let underParticles: Particle[] = [];
let frame = 0;
let last = 0;
let dpr = 1;
let listenersBound = false;

type BurstSpriteKind = "glow" | "smoke" | "flare" | "star";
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

/** Pre-rendered procedural bloom, lens flare, sparkle, and smoke sprites.
 * Eliminates per-frame `createRadialGradient()` allocations on phones. */
function getBurstSprite(
  color: string,
  kind: BurstSpriteKind,
): HTMLCanvasElement {
  const key = `${kind}:${color}`;
  const cached = spriteCache.get(key);
  if (cached) return cached;
  const off = document.createElement("canvas");
  if (kind === "flare") {
    off.width = 128;
    off.height = 48;
    const g = off.getContext("2d");
    if (g) {
      // Wide anamorphic streak + bright central star core.
      g.save();
      g.translate(64, 24);
      g.scale(1, 0.22);
      const streak = g.createRadialGradient(0, 0, 0, 0, 0, 62);
      streak.addColorStop(0, "#ffffff");
      streak.addColorStop(0.22, hexWithAlpha(color, "d8"));
      streak.addColorStop(0.6, hexWithAlpha(color, "44"));
      streak.addColorStop(1, hexWithAlpha(color, "00"));
      g.fillStyle = streak;
      g.beginPath();
      g.arc(0, 0, 62, 0, Math.PI * 2);
      g.fill();
      g.restore();

      const core = g.createRadialGradient(64, 24, 0, 64, 24, 22);
      core.addColorStop(0, "#ffffff");
      core.addColorStop(0.32, hexWithAlpha(color, "e8"));
      core.addColorStop(0.7, hexWithAlpha(color, "30"));
      core.addColorStop(1, hexWithAlpha(color, "00"));
      g.fillStyle = core;
      g.fillRect(42, 2, 44, 44);
    }
  } else {
    const size = 64;
    off.width = size;
    off.height = size;
    const g = off.getContext("2d");
    if (g) {
      const half = size / 2;
      if (kind === "glow") {
        const grad = g.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.18, hexWithAlpha(color, "f2"));
        grad.addColorStop(0.45, hexWithAlpha(color, "74"));
        grad.addColorStop(0.76, hexWithAlpha(color, "1c"));
        grad.addColorStop(1, hexWithAlpha(color, "00"));
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
      } else if (kind === "smoke") {
        const grad = g.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, hexWithAlpha(color, "b8"));
        grad.addColorStop(0.48, hexWithAlpha(color, "4c"));
        grad.addColorStop(1, hexWithAlpha(color, "00"));
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
      } else {
        const grad = g.createRadialGradient(half, half, 0, half, half, half);
        grad.addColorStop(0, "#ffffff");
        grad.addColorStop(0.24, hexWithAlpha(color, "c4"));
        grad.addColorStop(0.6, hexWithAlpha(color, "28"));
        grad.addColorStop(1, hexWithAlpha(color, "00"));
        g.fillStyle = grad;
        g.fillRect(0, 0, size, size);
        g.fillStyle = "#ffffff";
        const r = half * 0.78;
        g.beginPath();
        g.moveTo(half, half - r);
        g.quadraticCurveTo(half, half, half + r, half);
        g.quadraticCurveTo(half, half, half, half + r);
        g.quadraticCurveTo(half, half, half - r, half);
        g.quadraticCurveTo(half, half, half, half - r);
        g.fill();
      }
    }
  }
  if (spriteCache.size > 200) spriteCache.clear();
  spriteCache.set(key, off);
  return off;
}

/** Evaluate a cubic Bézier curve at t in [0, 1] for curved homing streams. */
export function cubicBezierPoint(
  t: number,
  sx: number,
  sy: number,
  cx1: number,
  cy1: number,
  cx2: number,
  cy2: number,
  tx: number,
  ty: number,
): [number, number] {
  const u = 1 - t;
  const u2 = u * u;
  const t2 = t * t;
  const x =
    u2 * u * sx + 3 * u2 * t * cx1 + 3 * u * t2 * cx2 + t2 * t * tx;
  const y =
    u2 * u * sy + 3 * u2 * t * cy1 + 3 * u * t2 * cy2 + t2 * t * ty;
  return [x, y];
}

function onVisibilityChange() {
  if (document.hidden) clearParticles();
}

function bindGlobalListeners() {
  if (!listenersBound) {
    listenersBound = true;
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisibilityChange);
  }
}

function ensure() {
  if (canvas && canvas.isConnected) return true;
  if (typeof document === "undefined") return false;
  canvas = document.createElement("canvas");
  canvas.className = "moment-particles";
  canvas.setAttribute("aria-hidden", "true");
  document.body.append(canvas);
  ctx = canvas.getContext("2d");
  resize();
  bindGlobalListeners();
  return !!ctx;
}

function ensureUnder() {
  if (underCanvas && underCanvas.isConnected) return true;
  if (typeof document === "undefined") return false;
  underCanvas = document.createElement("canvas");
  underCanvas.className = "moment-particles-under";
  underCanvas.setAttribute("aria-hidden", "true");
  document.body.append(underCanvas);
  underCtx = underCanvas.getContext("2d");
  resize();
  bindGlobalListeners();
  return !!underCtx;
}

function resize() {
  dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.round(window.innerWidth * dpr);
  const h = Math.round(window.innerHeight * dpr);
  if (canvas) {
    canvas.width = w;
    canvas.height = h;
  }
  if (underCanvas) {
    underCanvas.width = w;
    underCanvas.height = h;
  }
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function kickLoop() {
  if (!frame) {
    last = performance.now();
    frame = requestAnimationFrame(step);
  }
}

/** Scatter a preset's particles. Nothing under Reduced Motion or in a
 * hidden tab (2026-11-02: checked here, since callers did not all ask). */
export function burst(preset: Preset, options: BurstOptions = {}) {
  const isUnder = options.layer === "under";
  if (
    typeof document === "undefined" ||
    stillMotion() ||
    !(isUnder ? ensureUnder() : ensure())
  ) {
    return;
  }
  const list = isUnder ? underParticles : particles;
  const w = window.innerWidth;
  const h = window.innerHeight;
  const x = options.x ?? w / 2;
  const y = options.y ?? h / 2;
  const unit = Math.min(w, h);
  const power = (options.power ?? 1) * unit;
  const spread = options.spread ?? Math.PI * 2;
  const angle = options.angle ?? -Math.PI / 2;
  const colors = options.colors?.length ? options.colors : GOLD;

  if (preset === "shockwave") {
    const count = Math.min(options.count ?? 1, CAP - list.length);
    for (let i = 0; i < count; i++) {
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        t: 0,
        life: 0.48 + i * 0.14,
        size: options.radius ?? unit * (0.24 + i * 0.08),
        rot: 0,
        spin: 0,
        color: colors[i % colors.length],
        shape: "ring",
        gravity: 0,
        drag: 0,
        fadeIn: 0.06,
      });
    }
    kickLoop();
    return;
  }

  if (preset === "flare") {
    const count = Math.min(options.count ?? 1, CAP - list.length);
    for (let i = 0; i < count; i++) {
      list.push({
        x,
        y,
        vx: 0,
        vy: 0,
        t: 0,
        life: 0.52 + i * 0.1,
        size: (options.radius ?? unit * 0.22) * (1 - i * 0.2),
        rot: i === 0 ? 0 : rand(-0.4, 0.4),
        spin: rand(-0.25, 0.25),
        color: colors[i % colors.length],
        shape: "flare",
        gravity: 0,
        drag: 0,
        fadeIn: 0.12,
      });
    }
    kickLoop();
    return;
  }

  // Automatic layered VFX accents for hero presets (shockwave + central flare + light flash).
  if (preset === "firework") {
    flashLight({
      x,
      y,
      color: colors[0],
      intensity: 0.95 * (options.power ?? 1),
      radius: 0.44,
      duration: 540,
    });
  }
  if (preset === "firework" && list.length + 2 < CAP) {
    list.push(
      {
        x,
        y,
        vx: 0,
        vy: 0,
        t: 0,
        life: 0.46,
        size: unit * 0.22 * (options.power ?? 1),
        rot: 0,
        spin: 0,
        color: colors[0],
        shape: "ring",
        gravity: 0,
        drag: 0,
        fadeIn: 0.05,
      },
      {
        x,
        y,
        vx: 0,
        vy: 0,
        t: 0,
        life: 0.36,
        size: unit * 0.2 * (options.power ?? 1),
        rot: 0,
        spin: 0,
        color: "#fff8de",
        shape: "flare",
        gravity: 0,
        drag: 0,
        fadeIn: 0.08,
      },
    );
  } else if (
    preset === "sparks" &&
    (options.count ?? 40) >= 24 &&
    list.length + 1 < CAP
  ) {
    flashLight({
      x,
      y,
      color: colors[0],
      intensity: 0.65,
      radius: 0.36,
      duration: 380,
    });
    list.push({
      x,
      y,
      vx: 0,
      vy: 0,
      t: 0,
      life: 0.38,
      size: unit * 0.15 * Math.min(1.4, options.power ?? 0.7),
      rot: 0,
      spin: 0,
      color: colors[0],
      shape: "ring",
      gravity: 0,
      drag: 0,
      fadeIn: 0.05,
    });
  }

  const count = Math.min(options.count ?? 40, CAP - list.length);
  for (let i = 0; i < count; i++) {
    const a =
      angle +
      (spread >= Math.PI * 2
        ? Math.random() * Math.PI * 2
        : rand(-spread / 2, spread / 2));
    const base: Particle = {
      x,
      y,
      vx: 0,
      vy: 0,
      t: 0,
      life: 1,
      size: 4,
      rot: rand(0, Math.PI * 2),
      spin: rand(-8, 8),
      color: pick(colors),
      shape: "glow",
      gravity: 0,
      drag: 2,
      fadeIn: 0,
    };
    let p: Particle;
    switch (preset) {
      case "confetti": {
        const v = rand(0.6, 1.25) * power;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - power * 0.25,
          life: rand(1.6, 2.4),
          size: rand(5, 9),
          shape: "rect",
          gravity: unit * 0.9,
          drag: 2.4,
        };
        break;
      }
      case "coins": {
        const v = rand(0.3, 0.9) * power;
        const startY = options.y ?? rand(-h * 0.2, 0);
        p = {
          ...base,
          x: options.x ?? rand(0, w),
          y: startY,
          vx: Math.cos(a) * v * 0.3,
          vy: options.y === undefined ? rand(0, 0.3) * power : Math.sin(a) * v,
          life: rand(1.8, 2.6),
          size: rand(9, 14),
          shape: "coin",
          gravity: unit * 1.4,
          drag: 0.6,
          spin: rand(6, 14),
          bounceY: rand(h * 0.72, h * 0.92),
          bouncesLeft: 1,
        };
        break;
      }
      case "embers": {
        const v = rand(0.1, 0.45) * power;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v - rand(0.1, 0.3) * power,
          life: rand(1.0, 2.0),
          size: rand(2.2, 4.4),
          gravity: -unit * 0.16,
          drag: 1.2,
          trail: [{ x, y }],
        };
        break;
      }
      case "implode": {
        const r = options.radius ?? unit * 0.45;
        const sx = x + Math.cos(a) * r * rand(0.8, 1.2);
        const sy = y + Math.sin(a) * r * rand(0.8, 1.2);
        const life = rand(0.7, 1.15);
        p = {
          ...base,
          x: sx,
          y: sy,
          vx: (x - sx) / life,
          vy: (y - sy) / life,
          life,
          size: rand(2.2, 4.6),
          drag: 0,
          fadeIn: 0.35,
          trail: [{ x: sx, y: sy }],
        };
        break;
      }
      case "shards": {
        const v = rand(0.4, 1.1) * power;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: rand(0.75, 1.25),
          size: rand(6, 14),
          shape: "shard",
          gravity: unit * 1.1,
          drag: 1.6,
          spin: rand(-14, 14),
          bounceY: Math.min(h - 12, y + rand(unit * 0.18, unit * 0.42)),
          bouncesLeft: 1,
        };
        break;
      }
      case "firework": {
        const v = rand(0.82, 1.04) * power * 0.56;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: rand(1.1, 1.65),
          size: rand(2.2, 3.8),
          shape: i % 5 === 0 ? "star" : "glow",
          gravity: unit * 0.35,
          drag: 2.15,
          trail: [{ x, y }],
          crackle: i % 3 === 0,
        };
        break;
      }
      case "smoke":
      case "dust": {
        const v = rand(0.05, 0.34) * power;
        const px =
          options.x === undefined
            ? rand(0, w)
            : x + rand(-unit * 0.25, unit * 0.25);
        p = {
          ...base,
          x: px,
          vx: Math.cos(a) * v,
          vy:
            preset === "smoke"
              ? -rand(0.12, 0.32) * power
              : Math.sin(a) * v,
          life: rand(0.85, 1.55),
          size: preset === "smoke" ? rand(10, 22) : rand(8, 18),
          shape: "dot",
          gravity: preset === "smoke" ? -unit * 0.14 : -unit * 0.05,
          drag: 2.4,
        };
        break;
      }
      case "streaks": {
        const v = rand(0.75, 1.45) * power;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: rand(0.3, 0.54),
          size: rand(1.6, 2.8),
          shape: "streak",
          gravity: unit * 0.3,
          drag: 4.2,
          trail: [{ x, y }],
        };
        break;
      }
      case "motes": {
        const px =
          options.x === undefined
            ? rand(0, w)
            : x + rand(-unit * 0.3, unit * 0.3);
        const py = options.y === undefined ? h + 10 : y;
        p = {
          ...base,
          x: px,
          y: py,
          vx: rand(-0.03, 0.03) * power,
          vy: -rand(0.25, 0.55) * power,
          life: rand(1.1, 1.8),
          size: rand(2.4, 4.4),
          shape: i % 4 === 0 ? "star" : "glow",
          drag: 0.4,
          fadeIn: 0.2,
        };
        break;
      }
      default: {
        // sparks with silky ribbon trails
        const v = rand(0.36, 1.05) * power;
        p = {
          ...base,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          life: rand(0.45, 0.88),
          size: rand(1.8, 3.6),
          shape: i % 6 === 0 ? "star" : "glow",
          gravity: unit * 0.58,
          drag: 2.9,
          trail: [{ x, y }],
        };
      }
    }
    list.push(p);
  }
  kickLoop();
}

/** Fire a curved homing stream of luminous trailing wisps from a source point
 * (e.g. the card) directly into a HUD target (Heart Vial, HP Ring, Pot, Bag). */
export function stream(options: StreamOptions): void {
  if (typeof document === "undefined" || stillMotion() || !ensure()) return;
  const { fromX, fromY, toX, toY } = options;
  const colors = options.colors?.length ? options.colors : GOLD;
  const count = Math.min(options.count ?? 14, CAP - particles.length);
  const dx = toX - fromX;
  const dy = toY - fromY;
  const dist = Math.hypot(dx, dy) || 1;
  // Perpendicular vector for dramatic organic arc spread.
  const nx = -dy / dist;
  const ny = dx / dist;
  const baseDur = options.duration ?? 0.62;
  let arrivalFired = false;

  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? 1 : -1;
    const bow = side * rand(0.18, 0.42) * Math.max(80, dist);
    const jitter = rand(-18, 18);
    const sx = fromX + rand(-22, 22);
    const sy = fromY + rand(-22, 22);
    const cx1 = sx + dx * rand(0.24, 0.42) + nx * bow;
    const cy1 = sy + dy * rand(0.24, 0.42) + ny * bow;
    const cx2 = sx + dx * rand(0.62, 0.84) + nx * (bow * 0.45 + jitter);
    const cy2 = sy + dy * rand(0.62, 0.84) + ny * (bow * 0.45 + jitter);
    const isLead = i === 0;
    particles.push({
      x: sx,
      y: sy,
      vx: 0,
      vy: 0,
      t: -i * 0.022, // staggered launch wave
      life: baseDur + rand(-0.08, 0.14),
      size: rand(2.4, 4.4),
      rot: 0,
      spin: 0,
      color: colors[i % colors.length],
      shape: i % 3 === 0 ? "star" : "glow",
      gravity: 0,
      drag: 0,
      fadeIn: 0.14,
      trail: [{ x: sx, y: sy }],
      homing: {
        sx,
        sy,
        cx1,
        cy1,
        cx2,
        cy2,
        tx: toX + rand(-5, 5),
        ty: toY + rand(-5, 5),
        onArrive: isLead
          ? () => {
              if (arrivalFired) return;
              arrivalFired = true;
              options.onArrive?.();
            }
          : undefined,
      },
    });
  }
  kickLoop();
}

/** Fireworks: a few shells bursting in sequence over the top half. */
export function fireworks(
  shells = 5,
  colors?: string[][],
  /** Keep the shells off the middle column (a name standing there). */
  sides = false,
) {
  const palettes = colors ?? [
    ["#ffe9a8", "#f2c94c"],
    ["#ff9fb2", "#ff5d7a"],
    ["#9fd6ff", "#5aa9e6"],
    ["#b8f5c4", "#7bd389"],
    ["#e2c6ff", "#a86bff"],
  ];
  const timers: number[] = [];
  for (let i = 0; i < shells; i++)
    timers.push(
      window.setTimeout(
        () => {
          burst("firework", {
            power: sides ? 0.7 : 1,
            x:
              window.innerWidth *
              (sides
                ? i % 2
                  ? rand(0.8, 0.9)
                  : rand(0.1, 0.2)
                : rand(0.18, 0.82)),
            y:
              window.innerHeight *
              (sides ? rand(0.18, 0.32) : rand(0.14, 0.42)),
            count: 46,
            colors: palettes[i % palettes.length],
          });
        },
        i * 360 + rand(0, 120),
      ),
    );
  return () => timers.forEach(clearTimeout);
}

export function clearParticles() {
  particles = [];
  underParticles = [];
  if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  if (underCtx && underCanvas)
    underCtx.clearRect(0, 0, underCanvas.width, underCanvas.height);
  if (frame && typeof cancelAnimationFrame === "function")
    cancelAnimationFrame(frame);
  frame = 0;
}

function stepLayer(
  list: Particle[],
  targetCtx: CanvasRenderingContext2D | null,
  targetCanvas: HTMLCanvasElement | null,
  dt: number,
): Particle[] {
  if (!list.length || !targetCtx || !targetCanvas) return list;
  targetCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
  targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  const alive: Particle[] = [];
  const spawned: Particle[] = [];

  for (const p of list) {
    p.t += dt;
    if (p.t < 0) {
      // Staggered homing wisp waiting to launch.
      alive.push(p);
      continue;
    }
    if (p.t >= p.life) {
      if (p.homing?.onArrive) p.homing.onArrive();
      continue;
    }

    const age = p.t / p.life;

    if (p.homing) {
      // Ease-in-out cubic acceleration into HUD target.
      const e = age < 0.5 ? 2 * age * age : 1 - Math.pow(-2 * age + 2, 2) / 2;
      const [nx, ny] = cubicBezierPoint(
        e,
        p.homing.sx,
        p.homing.sy,
        p.homing.cx1,
        p.homing.cy1,
        p.homing.cx2,
        p.homing.cy2,
        p.homing.tx,
        p.homing.ty,
      );
      p.vx = (nx - p.x) / Math.max(0.008, dt);
      p.vy = (ny - p.y) / Math.max(0.008, dt);
      p.x = nx;
      p.y = ny;
    } else {
      const k = Math.max(0, 1 - p.drag * dt);
      p.vx *= k;
      p.vy = p.vy * k + p.gravity * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.spin * dt;

      // Virtual tabletop bounce for falling coins & shards.
      if (
        p.bounceY !== undefined &&
        p.bouncesLeft &&
        p.bouncesLeft > 0 &&
        p.y >= p.bounceY &&
        p.vy > 40
      ) {
        p.y = p.bounceY;
        p.vy = -p.vy * rand(0.4, 0.54);
        p.vx *= 0.78;
        p.bouncesLeft -= 1;
        if (alive.length + spawned.length + 2 < CAP) {
          for (let s = 0; s < 2; s++) {
            const ba = rand(-Math.PI * 0.85, -Math.PI * 0.15);
            const bv = rand(50, 120);
            spawned.push({
              x: p.x,
              y: p.y,
              vx: Math.cos(ba) * bv,
              vy: Math.sin(ba) * bv,
              t: 0,
              life: rand(0.22, 0.36),
              size: rand(1.4, 2.4),
              rot: 0,
              spin: 0,
              color: "#fff4d2",
              shape: "glow",
              gravity: 260,
              drag: 2.5,
              fadeIn: 0,
            });
          }
        }
      }
    }

    // Firework crackling glitter sub-emitter near end of flight.
    if (p.crackle && age > 0.72) {
      p.crackle = false;
      if (alive.length + spawned.length + 2 < CAP) {
        for (let c = 0; c < 2; c++) {
          const ca = rand(0, Math.PI * 2);
          const cv = rand(38, 92);
          spawned.push({
            x: p.x,
            y: p.y,
            vx: Math.cos(ca) * cv,
            vy: Math.sin(ca) * cv,
            t: 0,
            life: rand(0.24, 0.42),
            size: rand(1.4, 2.5),
            rot: rand(0, Math.PI),
            spin: rand(-6, 6),
            color: c === 0 ? "#fff6d8" : p.color,
            shape: "star",
            gravity: 110,
            drag: 3.4,
            fadeIn: 0.08,
          });
        }
      }
    }

    if (p.trail) {
      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 6) p.trail.shift();
    }

    const alpha =
      (p.fadeIn && age < p.fadeIn ? age / p.fadeIn : 1) *
      (age > 0.72 ? (1 - age) / 0.28 : 1);
    draw(targetCtx, p, alpha, age);
    alive.push(p);
  }

  for (const s of spawned) alive.push(s);
  if (!alive.length) {
    targetCtx.clearRect(0, 0, targetCanvas.width, targetCanvas.height);
  }
  return alive;
}

function step(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  particles = stepLayer(particles, ctx, canvas, dt);
  underParticles = stepLayer(underParticles, underCtx, underCanvas, dt);
  if (particles.length || underParticles.length) {
    frame = requestAnimationFrame(step);
  } else {
    frame = 0;
  }
}

function drawTrail(
  c: CanvasRenderingContext2D,
  trail: TrailPoint[],
  color: string,
  size: number,
  alpha: number,
) {
  if (trail.length < 2) return;
  c.save();
  c.globalCompositeOperation = "lighter";
  c.lineCap = "round";
  c.lineJoin = "round";
  const drawPath = (widthScale: number, alphaScale: number, stroke: string) => {
    c.strokeStyle = stroke;
    for (let i = 1; i < trail.length; i++) {
      const frac = i / trail.length;
      c.globalAlpha = alpha * frac * alphaScale;
      c.lineWidth = Math.max(0.7, size * frac * widthScale);
      c.beginPath();
      if (trail.length === 2 || i === 1) {
        const endX =
          i === trail.length - 1 ? trail[i].x : (trail[i - 1].x + trail[i].x) * 0.5;
        const endY =
          i === trail.length - 1 ? trail[i].y : (trail[i - 1].y + trail[i].y) * 0.5;
        c.moveTo(trail[i - 1].x, trail[i - 1].y);
        c.lineTo(endX, endY);
      } else {
        const prevMidX = (trail[i - 2].x + trail[i - 1].x) * 0.5;
        const prevMidY = (trail[i - 2].y + trail[i - 1].y) * 0.5;
        const endX =
          i === trail.length - 1 ? trail[i].x : (trail[i - 1].x + trail[i].x) * 0.5;
        const endY =
          i === trail.length - 1 ? trail[i].y : (trail[i - 1].y + trail[i].y) * 0.5;
        c.moveTo(prevMidX, prevMidY);
        c.quadraticCurveTo(trail[i - 1].x, trail[i - 1].y, endX, endY);
      }
      c.stroke();
    }
  };
  drawPath(1.18, 0.52, color);
  drawPath(0.38, 0.42, "#ffffff");
  c.restore();
}

function draw(
  c: CanvasRenderingContext2D,
  p: Particle,
  alpha: number,
  age: number,
) {
  if (p.trail && p.trail.length > 1) {
    drawTrail(c, p.trail, p.color, p.size, alpha);
  }
  if (p.bounceY !== undefined && (p.shape === "coin" || p.shape === "shard")) {
    const height = Math.max(0, p.bounceY - p.y);
    const k = Math.max(0, 1 - height / 280);
    if (k > 0.04) {
      c.save();
      c.globalCompositeOperation = "source-over";
      c.globalAlpha = alpha * k * 0.34;
      c.fillStyle = "#080402";
      c.beginPath();
      c.ellipse(
        p.x,
        p.bounceY + 3,
        p.size * (0.48 + (1 - k) * 0.36),
        p.size * (0.18 + (1 - k) * 0.12),
        0,
        0,
        Math.PI * 2,
      );
      c.fill();
      c.restore();
    }
  }
  c.globalAlpha = alpha;
  c.fillStyle = p.color;
  switch (p.shape) {
    case "rect":
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.scale(1, Math.abs(Math.cos(p.rot * 1.7)) * 0.8 + 0.2);
      c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      c.restore();
      break;
    case "coin": {
      c.save();
      c.translate(p.x, p.y);
      const sx = Math.abs(Math.cos(p.rot));
      c.scale(Math.max(0.12, sx), 1);
      c.beginPath();
      c.arc(0, 0, p.size / 2, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha = alpha * 0.65;
      c.fillStyle = "#fff8dc";
      c.beginPath();
      c.arc(-p.size * 0.12, -p.size * 0.12, p.size * 0.24, 0, Math.PI * 2);
      c.fill();
      c.restore();
      break;
    }
    case "shard":
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.beginPath();
      c.moveTo(0, -p.size / 2);
      c.lineTo(p.size / 3, p.size / 2);
      c.lineTo(-p.size / 3, p.size / 3);
      c.closePath();
      c.fill();
      // Specular edge glint on rotating shard
      c.globalAlpha = alpha * 0.45;
      c.fillStyle = "#ffffff";
      c.beginPath();
      c.moveTo(0, -p.size / 2);
      c.lineTo(p.size * 0.16, 0);
      c.lineTo(-p.size * 0.12, 0);
      c.closePath();
      c.fill();
      c.restore();
      break;
    case "dot": {
      // Zero-allocation cached smoke/dust puff swelling as it dissipates.
      const r = p.size * (1 + age * 1.65);
      const spr = getBurstSprite(p.color, "smoke");
      c.globalAlpha = alpha * 0.44;
      c.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2);
      break;
    }
    case "ring": {
      // Expanding additive shockwave ring.
      const ease = 1 - Math.pow(1 - age, 3);
      const r = Math.max(4, p.size * (0.14 + ease * 0.96));
      c.globalCompositeOperation = "lighter";
      c.strokeStyle = p.color;
      c.globalAlpha = alpha * (1 - age * 0.85) * 0.72;
      c.lineWidth = Math.max(1.2, (1 - age) * 7.5);
      c.beginPath();
      c.arc(p.x, p.y, r, 0, Math.PI * 2);
      c.stroke();
      // Inner hot thin highlight ring
      c.strokeStyle = "#ffffff";
      c.globalAlpha = alpha * (1 - age) * 0.45;
      c.lineWidth = Math.max(0.8, (1 - age) * 2.5);
      c.beginPath();
      c.arc(p.x, p.y, r * 0.97, 0, Math.PI * 2);
      c.stroke();
      c.globalCompositeOperation = "source-over";
      break;
    }
    case "flare": {
      // Anamorphic lens flare + central starburst.
      const scale = 0.55 + Math.sin(Math.min(1, age * 1.35) * Math.PI * 0.5) * 0.65;
      const spr = getBurstSprite(p.color, "flare");
      const rw = p.size * 1.6 * scale;
      const rh = p.size * 0.6 * scale;
      c.save();
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = alpha * (1 - age * 0.65);
      c.translate(p.x, p.y);
      if (p.rot) c.rotate(p.rot);
      c.drawImage(spr, -rw, -rh, rw * 2, rh * 2);
      c.restore();
      c.globalCompositeOperation = "source-over";
      break;
    }
    case "star": {
      const spr = getBurstSprite(p.color, "star");
      const r = p.size * 3.4;
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = alpha;
      c.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2);
      c.globalCompositeOperation = "source-over";
      break;
    }
    case "streak": {
      const len = Math.min(68, Math.hypot(p.vx, p.vy) * 0.048);
      const d = Math.hypot(p.vx, p.vy) || 1;
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = alpha;
      c.strokeStyle = p.color;
      c.lineWidth = p.size;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(p.x, p.y);
      c.lineTo(p.x - (p.vx / d) * len, p.y - (p.vy / d) * len);
      c.stroke();
      const head = getBurstSprite(p.color, "glow");
      const hr = p.size * 2.5;
      c.drawImage(head, p.x - hr, p.y - hr, hr * 2, hr * 2);
      c.globalCompositeOperation = "source-over";
      break;
    }
    default: {
      // Cached Gaussian bloom orb with white-hot core.
      const spr = getBurstSprite(p.color, "glow");
      const r = p.size * 3.1;
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = alpha;
      c.drawImage(spr, p.x - r, p.y - r, r * 2, r * 2);
      c.globalCompositeOperation = "source-over";
    }
  }
  c.globalAlpha = 1;
}
