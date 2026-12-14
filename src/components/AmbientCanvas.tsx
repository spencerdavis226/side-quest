import { useEffect, useRef } from "react";
import { stillMotion } from "../presentation/motion";

/** Handcrafted ambient particle behavior for each tabletop world (Phase 10). */
export type AmbientBehavior =
  | "embers"
  | "lounge"
  | "champagne"
  | "fireflies"
  | "stars"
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
    count: 34,
    colors: ["#ffe4a6", "#e6b458", "#fff4d4", "#d97a6c"],
    speed: 12,
    sizeRange: [1.5, 3.8],
  },
  vip: {
    behavior: "champagne",
    count: 40,
    colors: ["#fff3cf", "#ebd08c", "#d8a8f0", "#ffe8a6"],
    speed: 22,
    sizeRange: [2.0, 5.4],
  },
  cabin: {
    behavior: "fireflies",
    count: 34,
    colors: ["#e8f89a", "#ffd470", "#c8f06a", "#ff9e4a"],
    speed: 16,
    sizeRange: [1.8, 4.2],
  },
  observatory: {
    behavior: "stars",
    count: 46,
    colors: ["#eef5ff", "#b8d4ff", "#ffe9ba", "#9ab8ff"],
    speed: 6,
    sizeRange: [1.2, 3.4],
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
  size: number;
  phase: number;
  freq: number;
  alpha: number;
  color: string;
  depth: number;
}

const rand = (a: number, b: number) => a + Math.random() * (b - a);

function spawnMote(w: number, h: number, spec: AmbientSpec, randomY: boolean): Mote {
  const depth = rand(0.45, 1.0);
  const size = rand(spec.sizeRange[0], spec.sizeRange[1]) * depth;
  const color = spec.colors[Math.floor(Math.random() * spec.colors.length)];
  const x = rand(0, w);
  let y = randomY ? rand(0, h) : h + size * 2;
  let vx = rand(-8, 8) * depth;
  let vy = -spec.speed * rand(0.55, 1.35) * depth;

  if (spec.behavior === "snow") {
    y = randomY ? rand(0, h) : -size * 2;
    vx = rand(-14, 10) * depth;
    vy = spec.speed * rand(0.65, 1.35) * depth;
  } else if (spec.behavior === "stars") {
    y = rand(0, h);
    vx = rand(-2.5, 2.5);
    vy = rand(-2.5, 2.5);
  } else if (spec.behavior === "fireflies" || spec.behavior === "spores") {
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
    size,
    phase: rand(0, Math.PI * 2),
    freq: rand(0.8, 2.4),
    alpha: rand(0.28, 0.72) * depth,
    color,
    depth,
  };
}

/** Smoothly damp particle alpha inside the central card-reading zone so the
 * tabletop edges sparkle while cards remain razor-clean from 5 feet away. */
function edgeWeight(x: number, y: number, w: number, h: number): number {
  const landscape = w > h * 1.2;
  const cx = landscape ? 0.56 : 0.5;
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

/** GPU-friendly ambient tabletop particle canvas (Phase 10). Automatically
 * stops animating when hidden, idle, or under Reduced Motion. */
export function AmbientCanvas({
  scene,
  paused,
}: {
  scene?: string;
  paused: boolean;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (paused || stillMotion()) return;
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

    let raf = 0;
    let last = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      last = now;
      elapsed += dt;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);

      for (let i = 0; i < motes.length; i++) {
        const m = motes[i];
        const sway = Math.sin(elapsed * m.freq + m.phase);
        m.x += (m.vx + sway * (spec.behavior === "snow" ? 14 : 9)) * dt;
        m.y += m.vy * dt;

        // Wrap / recycle motes seamlessly at screen bounds.
        if (spec.behavior === "snow") {
          if (m.y > h + 12) {
            m.y = -8;
            m.x = rand(0, w);
          }
        } else if (spec.behavior === "stars") {
          if (m.x < -6) m.x = w + 6;
          else if (m.x > w + 6) m.x = -6;
          if (m.y < -6) m.y = h + 6;
          else if (m.y > h + 6) m.y = -6;
        } else {
          if (m.y < -14) {
            m.y = h + 10;
            m.x = rand(0, w);
          }
        }
        if (m.x < -16) m.x = w + 16;
        else if (m.x > w + 16) m.x = -16;

        const pulse =
          spec.behavior === "stars" ||
          spec.behavior === "fireflies" ||
          spec.behavior === "lounge"
            ? 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(elapsed * m.freq * 1.4 + m.phase))
            : 0.72 + 0.28 * sway;

        const alpha = m.alpha * pulse * edgeWeight(m.x, m.y, w, h);
        if (alpha < 0.02) continue;

        ctx.globalAlpha = alpha;
        ctx.fillStyle = m.color;

        if (spec.behavior === "champagne" || spec.behavior === "bubbles") {
          ctx.strokeStyle = m.color;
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
        } else if (spec.behavior === "stars" && m.size > 2.2) {
          // Crisp four-point starlight glint
          const r = m.size * 1.45;
          ctx.beginPath();
          ctx.moveTo(m.x, m.y - r);
          ctx.quadraticCurveTo(m.x, m.y, m.x + r, m.y);
          ctx.quadraticCurveTo(m.x, m.y, m.x, m.y + r);
          ctx.quadraticCurveTo(m.x, m.y, m.x - r, m.y);
          ctx.quadraticCurveTo(m.x, m.y, m.x, m.y - r);
          ctx.fill();
        } else if (spec.behavior === "mist") {
          const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, m.size * 2.2);
          g.addColorStop(0, m.color);
          g.addColorStop(1, "transparent");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 2.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (
          spec.behavior === "lounge" ||
          spec.behavior === "champion"
        ) {
          // Diamond-cut gold glint or soft warm bokeh
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = alpha * 0.28;
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.size * 2.3, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft glowing ember / firefly / snowflake / spore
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

      ctx.globalAlpha = 1;
      raf = requestAnimationFrame(tick);
    };

    window.addEventListener("resize", resize);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, [scene, paused]);

  return <canvas ref={ref} className="ambient-canvas" aria-hidden="true" />;
}
