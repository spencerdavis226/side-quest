/**
 * Phase 6 — Dynamic Night Themes & Heroic Quest Back art pipeline.
 *
 * Uses selective per-pixel HSL material grading on lossless studio masters so
 * hammered bronze/gold/copper/silver hardware keeps crisp metallic highlights
 * while leather/baize/wood pigments shift cleanly into bespoke colorways.
 *
 * Run with: npx tsx scripts/phase6-art.ts
 */
import sharp from "sharp";
import { stat } from "node:fs/promises";

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r: number, g: number, b: number;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round(Math.min(255, Math.max(0, (r + m) * 255))),
    Math.round(Math.min(255, Math.max(0, (g + m) * 255))),
    Math.round(Math.min(255, Math.max(0, (b + m) * 255))),
  ];
}

/** Smooth angular weight in [0, 1] centered at `center` with half-width `span`. */
function hueWeight(h: number, center: number, span: number, feather = 24): number {
  let diff = Math.abs(h - center);
  if (diff > 180) diff = 360 - diff;
  if (diff <= span) return 1;
  if (diff >= span + feather) return 0;
  const t = 1 - (diff - span) / feather;
  return t * t * (3 - 2 * t);
}

/** Shortest signed angle delta from a to b in degrees. */
function hueLerp(a: number, b: number, t: number): number {
  const d = ((b - a + 540) % 360) - 180;
  return (((a + d * t) % 360) + 360) % 360;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type PixelShader = (
  h: number,
  s: number,
  l: number,
  nx: number,
  ny: number,
) => [number, number, number];

async function gradeImage(
  src: string,
  out: string,
  width: number,
  height: number,
  quality: number,
  shader: PixelShader,
  overlaySvg?: string,
) {
  const { data, info } = await sharp(src)
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const outBuf = Buffer.from(data);
  const w = info.width;
  const hPx = info.height;
  for (let y = 0; y < hPx; y++) {
    const ny = y / (hPx - 1);
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const [h, s, l] = rgbToHsl(data[idx], data[idx + 1], data[idx + 2]);
      const [nh, ns, nl] = shader(h, s, l, x / (w - 1), ny);
      const [r, g, b] = hslToRgb(nh, clamp01(ns), clamp01(nl));
      outBuf[idx] = r;
      outBuf[idx + 1] = g;
      outBuf[idx + 2] = b;
    }
  }

  let pipe = sharp(outBuf, {
    raw: { width: w, height: hPx, channels: 4 },
  });
  if (overlaySvg) {
    pipe = pipe.composite([{ input: Buffer.from(overlaySvg), blend: "screen" }]);
  }
  await pipe.webp({ quality, effort: 6 }).toFile(out);
  const bytes = (await stat(out)).size;
  if (bytes > 500 * 1024)
    throw Error(`${out} exceeds 500 KiB (${bytes} bytes)`);
  console.log(`${out}: ${w}x${hPx} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

// Subtle delicate brass constellation rings around the outer rim of the Observatory table.
const OBSERVATORY_RINGS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="768" height="1152" viewBox="0 0 768 1152">
  <defs>
    <radialGradient id="edgeFade" cx="50%" cy="50%" r="58%">
      <stop offset="0%" stop-color="#000" stop-opacity="0"/>
      <stop offset="52%" stop-color="#000" stop-opacity="0"/>
      <stop offset="86%" stop-color="#fff" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#fff" stop-opacity="0.48"/>
    </radialGradient>
    <mask id="ringMask">
      <rect width="768" height="1152" fill="url(#edgeFade)"/>
    </mask>
  </defs>
  <g mask="url(#ringMask)" fill="none" stroke="#c8d8ff" stroke-linecap="round">
    <circle cx="384" cy="576" r="445" stroke-width="1.5" stroke-dasharray="10 18"/>
    <circle cx="384" cy="576" r="505" stroke-width="2" stroke="#e4c680"/>
    <circle cx="384" cy="576" r="555" stroke-width="1.2" stroke-dasharray="3 14"/>
    <circle cx="96" cy="122" r="42" stroke-width="1.4" stroke="#e4c680"/>
    <circle cx="672" cy="122" r="42" stroke-width="1.4" stroke="#e4c680"/>
    <circle cx="96" cy="1030" r="42" stroke-width="1.4" stroke="#e4c680"/>
    <circle cx="672" cy="1030" r="42" stroke-width="1.4" stroke="#e4c680"/>
    <path d="M96 80 L96 164 M54 122 L138 122" stroke-width="1.1" stroke="#f2dea8"/>
    <path d="M672 80 L672 164 M630 122 L714 122" stroke-width="1.1" stroke="#f2dea8"/>
    <path d="M96 988 L96 1072 M54 1030 L138 1030" stroke-width="1.1" stroke="#f2dea8"/>
    <path d="M672 988 L672 1072 M630 1030 L714 1030" stroke-width="1.1" stroke="#f2dea8"/>
  </g>
</svg>`;

/** True when (nx, ny) is inside the outer carved wooden rail of table-speakeasy. */
function isRail(nx: number, ny: number): boolean {
  return nx < 0.036 || nx > 0.964 || ny < 0.023 || ny > 0.977;
}

let total = 0;

// 1. Speakeasy Table — directly from our newly painted studio master!
await sharp("assets/source/phase6/table-speakeasy.jpg")
  .resize(768, 1152, { fit: "fill" })
  .webp({ quality: 78, effort: 6 })
  .toFile("public/art/table-speakeasy.webp");
{
  const bytes = (await stat("public/art/table-speakeasy.webp")).size;
  total += bytes;
  console.log(
    `public/art/table-speakeasy.webp: 768x1152 — ${(bytes / 1024).toFixed(1)} KiB`,
  );
}

// 2. VIP Lounge Table — obsidian-plum velvet interior with warm champagne-gold rail
total += await gradeImage(
  "assets/source/phase6/table-speakeasy.jpg",
  "public/art/table-vip.webp",
  768,
  1152,
  76,
  (h, s, l, nx, ny) => {
    if (isRail(nx, ny)) {
      return [hueLerp(h, 38, 0.55), s * 0.85, l * 1.08];
    }
    // Smooth warm champagne grazing glow near the rail, deep royal plum velvet inside
    const rimDist = Math.min(nx - 0.036, 0.964 - nx, (ny - 0.023) * 1.4, (0.977 - ny) * 1.4);
    const rimWarm = clamp01(1 - rimDist / 0.09);
    const nh = rimWarm > 0.25 && h < 110 ? hueLerp(290, 38, rimWarm * 0.72) : 284;
    return [nh, clamp01(s * 0.92), l * (0.94 + 0.08 * rimWarm)];
  },
);

// 3. Campfire Cabin Table — warm cedar planks with rich lantern amber outer glow
total += await gradeImage(
  "assets/source/table.png",
  "public/art/table-cabin.webp",
  768,
  1152,
  76,
  (h, s, l, nx, ny) => {
    const edge = Math.hypot((nx - 0.5) * 1.45, (ny - 0.5) * 1.15);
    const rim = clamp01((edge - 0.36) * 1.4);
    const nh = hueLerp(h, 22, 0.55);
    const ns = s * (1.2 + 0.35 * rim);
    const nl = l * (0.86 + 0.24 * rim);
    return [nh, ns, nl];
  },
);

// 4. Arcane Observatory Table — midnight indigo velvet & cool dark slate-silver rail
total += await gradeImage(
  "assets/source/phase6/table-speakeasy.jpg",
  "public/art/table-observatory.webp",
  768,
  1152,
  76,
  (h, s, l, nx, ny) => {
    if (isRail(nx, ny)) {
      // Cool burnished iron-silver rail (no magenta shift)
      return [218, clamp01(s * 0.26), l * 1.04];
    }
    const rimDist = Math.min(nx - 0.036, 0.964 - nx, (ny - 0.023) * 1.4, (0.977 - ny) * 1.4);
    const rimGlow = clamp01(1 - rimDist / 0.1);
    return [226, clamp01(s * (1.08 - 0.12 * rimGlow)), l * (0.94 + 0.1 * rimGlow)];
  },
  OBSERVATORY_RINGS_SVG,
);

// 5. Speakeasy Card Back — deep ruby-crimson leather + rich antique gold-brass
total += await gradeImage(
  "assets/source/card-back-symmetric.png",
  "public/art/card-back-speakeasy.webp",
  768,
  1152,
  78,
  (h, s, l) => {
    const teal = hueWeight(h, 178, 38, 28);
    const metal = hueWeight(h, 36, 26, 20);
    if (teal > 0.04) {
      return [
        hueLerp(h, 352, teal * 0.96),
        clamp01(s * (1 + 0.32 * teal)),
        l * (1 - 0.1 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 38, metal * 0.45),
        clamp01(s * (1 + 0.1 * metal)),
        l * (1 + 0.04 * metal),
      ];
    }
    return [h, s, l];
  },
);

// 6. VIP Card Back — royal plum velvet leather + luminous champagne-gold trim
total += await gradeImage(
  "assets/source/card-back-symmetric.png",
  "public/art/card-back-vip.webp",
  768,
  1152,
  78,
  (h, s, l) => {
    const teal = hueWeight(h, 178, 38, 28);
    const metal = hueWeight(h, 36, 26, 20);
    if (teal > 0.04) {
      return [
        hueLerp(h, 288, teal * 0.96),
        clamp01(s * (1 + 0.22 * teal)),
        l * (1 - 0.08 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 43, metal * 0.65),
        clamp01(s * (1 - 0.14 * metal)),
        l * (1 + 0.09 * metal),
      ];
    }
    return [h, s, l];
  },
);

// 7. Cabin Card Back — deep evergreen pine leather + hammered warm copper-bronze
total += await gradeImage(
  "assets/source/card-back-symmetric.png",
  "public/art/card-back-cabin.webp",
  768,
  1152,
  78,
  (h, s, l) => {
    const teal = hueWeight(h, 178, 38, 28);
    const metal = hueWeight(h, 36, 26, 20);
    if (teal > 0.04) {
      return [
        hueLerp(h, 140, teal * 0.92),
        clamp01(s * (1 + 0.18 * teal)),
        l * (1 - 0.12 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 22, metal * 0.72),
        clamp01(s * (1 + 0.22 * metal)),
        l * (1 + 0.02 * metal),
      ];
    }
    return [h, s, l];
  },
);

// 8. Observatory Card Back — midnight indigo leather + burnished moonlit silver-pewter & pale gold
total += await gradeImage(
  "assets/source/card-back-symmetric.png",
  "public/art/card-back-observatory.webp",
  768,
  1152,
  78,
  (h, s, l) => {
    const teal = hueWeight(h, 178, 38, 28);
    const metal = hueWeight(h, 36, 28, 20);
    if (teal > 0.04) {
      return [
        hueLerp(h, 228, teal * 0.96),
        clamp01(s * (1 + 0.32 * teal)),
        l * (1 - 0.1 * teal),
      ];
    }
    if (metal > 0.04) {
      // Keep creamy highlights luminous silver-ivory; forge warm brass into
      // cool moonlit pewter-silver (h=216, low sat) without passing through magenta!
      const isHighlight = l > 0.68;
      return [
        isHighlight ? 46 : 216,
        clamp01(s * (isHighlight ? 0.22 : 0.18)),
        l * (1 + 0.08 * metal),
      ];
    }
    return [220, s * 0.25, l];
  },
);

// 9. Heroic Quest Card Back — forged obsidian-iron & glowing crimson-gold dragon crest
total += await gradeImage(
  "assets/source/phase2/card-back-quest.jpg",
  "public/art/card-back-quest-heroic.webp",
  768,
  1152,
  78,
  (h, s, l, nx, ny) => {
    const dist = Math.hypot((nx - 0.5) * 1.4, (ny - 0.5) * 1.0);
    const centerCrest = clamp01(1 - (dist - 0.24) * 3.5);
    // Keep the sculpted dragon & sword medallion gleaming warm crimson-gold,
    // while forging the outer walnut/leather into charred obsidian & crimson-iron.
    if (centerCrest > 0.15 && l > 0.26) {
      return [
        hueLerp(h, 14, 0.55 * centerCrest),
        clamp01(s * 1.38),
        l * 1.05,
      ];
    }
    const warmWood = hueWeight(h, 28, 30, 22);
    if (warmWood > 0.05) {
      return [
        hueLerp(h, 356, 0.68 * warmWood),
        clamp01(s * (0.42 + 0.45 * centerCrest)),
        l * (0.72 + 0.14 * centerCrest),
      ];
    }
    return [hueLerp(h, 354, 0.45), s * 0.5, l * 0.78];
  },
);

console.log(
  `Phase 6 total exported: ${(total / 1024).toFixed(1)} KiB across 9 assets.`,
);
