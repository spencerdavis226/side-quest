/**
 * Phase 7 — Pack-Distinct & Special-Card Painted Fronts art pipeline.
 *
 * Uses spatial parchment protection + selective HSL material grading on the
 * lossless `assets/source/card-front-symmetric.png` master so the interior
 * parchment stays 100% pure, bright, and 5-foot readable while every outer
 * frame, corner bracket, stud, and leather header wears bespoke materials.
 *
 * Run with: npx tsx scripts/phase7-art.ts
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

function hueWeight(h: number, center: number, span: number, feather = 24): number {
  let diff = Math.abs(h - center);
  if (diff > 180) diff = 360 - diff;
  if (diff <= span) return 1;
  if (diff >= span + feather) return 0;
  const t = 1 - (diff - span) / feather;
  return t * t * (3 - 2 * t);
}

function hueLerp(a: number, b: number, t: number): number {
  const d = ((b - a + 540) % 360) - 180;
  return (((a + d * t) % 360) + 360) % 360;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Returns 1 inside the warm parchment rules field, 0 on the carved frame. */
function parchmentProtection(nx: number, ny: number, l: number): number {
  if (nx < 0.088 || nx > 0.912 || ny < 0.255 || ny > 0.928) return 0;
  // Soft inner lip where shadow meets parchment; high luminance is always parchment.
  const dx = Math.min(nx - 0.088, 0.912 - nx);
  const dy = Math.min(ny - 0.255, 0.928 - ny);
  const inside = clamp01(Math.min(dx, dy) / 0.025);
  const bright = clamp01((l - 0.42) / 0.16);
  return clamp01(Math.max(inside * 0.95, bright * inside));
}

type FrameShader = (
  h: number,
  s: number,
  l: number,
  teal: number,
  metal: number,
) => [number, number, number];

async function makeFront(out: string, shader: FrameShader) {
  const width = 768;
  const height = 1152;
  const { data, info } = await sharp("assets/source/card-front-symmetric.png")
    .resize(width, height, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const outBuf = Buffer.from(data);
  for (let y = 0; y < info.height; y++) {
    const ny = y / (info.height - 1);
    for (let x = 0; x < info.width; x++) {
      const nx = x / (info.width - 1);
      const idx = (y * info.width + x) * 4;
      const [h, s, l] = rgbToHsl(data[idx], data[idx + 1], data[idx + 2]);
      const keep = parchmentProtection(nx, ny, l);
      if (keep >= 0.99) continue;

      const teal = hueWeight(h, 180, 36, 26);
      const metal = hueWeight(h, 34, 24, 18);
      const [gh, gs, gl] = shader(h, s, l, teal, metal);
      const [gr, gg, gb] = hslToRgb(gh, clamp01(gs), clamp01(gl));
      // Blend in RGB space toward untouched parchment so cool metals (like
      // silver-pewter on Secrets) never pass through magenta at the inner lip.
      outBuf[idx] = Math.round(gr * (1 - keep) + data[idx] * keep);
      outBuf[idx + 1] = Math.round(gg * (1 - keep) + data[idx + 1] * keep);
      outBuf[idx + 2] = Math.round(gb * (1 - keep) + data[idx + 2] * keep);
    }
  }

  await sharp(outBuf, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .webp({ quality: 78, effort: 6 })
    .toFile(out);

  const bytes = (await stat(out)).size;
  if (bytes > 500 * 1024)
    throw Error(`${out} exceeds 500 KiB (${bytes} bytes)`);
  console.log(`${out}: ${width}x${height} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

let total = 0;

// 1. Dealer's Choice / Casino Pot Front — rich crimson leather + bright casino gold
total += await makeFront(
  "src/presentation/art/dealer-front.webp",
  (h, s, l, teal, metal) => {
    if (teal > 0.04) {
      return [
        hueLerp(h, 352, teal * 0.96),
        clamp01(s * (1 + 0.36 * teal)),
        l * (1 - 0.08 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 39, metal * 0.55),
        clamp01(s * (1 + 0.14 * metal)),
        l * (1 + 0.06 * metal),
      ];
    }
    return [hueLerp(h, 12, 0.3), s * 0.95, l * 0.94];
  },
);

// 2. VIP Night Front — royal plum velvet leather + luminous champagne-gold hardware
total += await makeFront(
  "src/presentation/art/vip-front.webp",
  (h, s, l, teal, metal) => {
    if (teal > 0.04) {
      return [
        hueLerp(h, 288, teal * 0.96),
        clamp01(s * (1 + 0.24 * teal)),
        l * (1 - 0.06 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 44, metal * 0.72),
        clamp01(s * (1 - 0.16 * metal)),
        l * (1 + 0.12 * metal),
      ];
    }
    return [hueLerp(h, 286, 0.35), s * 0.55, l * 0.88];
  },
);

// 3. Secrets & Surprises / Outbreak Front — midnight indigo leather + cool pewter-silver hardware
total += await makeFront(
  "src/presentation/art/secrets-front.webp",
  (h, s, l, teal, metal) => {
    if (teal > 0.04) {
      return [
        hueLerp(h, 232, teal * 0.96),
        clamp01(s * (1 + 0.3 * teal)),
        l * (1 - 0.08 * teal),
      ];
    }
    if (metal > 0.04) {
      return [216, clamp01(s * 0.18), l * (1 + 0.09 * metal)];
    }
    return [222, clamp01(s * 0.22), l * 0.9];
  },
);

// 4. Last Call Trophy Front — burnished antique gold-leaf rails + imperial ruby-bronze header
total += await makeFront(
  "src/presentation/art/last-call-front.webp",
  (h, s, l, teal, metal) => {
    if (teal > 0.04) {
      return [
        hueLerp(h, 344, teal * 0.95),
        clamp01(s * (1 + 0.32 * teal)),
        l * (1 - 0.1 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 43, metal * 0.85),
        clamp01(s * (1 + 0.22 * metal)),
        l * (1 + 0.18 * metal),
      ];
    }
    return [41, clamp01(s * 1.1), l * 1.12];
  },
);

// 5. House Rules Front — evergreen pine leather + warm carved cedar & hammered copper
total += await makeFront(
  "src/presentation/art/house-front.webp",
  (h, s, l, teal, metal) => {
    if (teal > 0.04) {
      return [
        hueLerp(h, 142, teal * 0.92),
        clamp01(s * (1 + 0.2 * teal)),
        l * (1 - 0.1 * teal),
      ];
    }
    if (metal > 0.04) {
      return [
        hueLerp(h, 22, metal * 0.72),
        clamp01(s * (1 + 0.22 * metal)),
        l * (1 + 0.04 * metal),
      ];
    }
    return [hueLerp(h, 24, 0.45), s * 1.05, l];
  },
);

console.log(
  `Phase 7 total exported: ${(total / 1024).toFixed(1)} KiB across 5 card fronts.`,
);
