/**
 * R2 Medallion Centering Repair for all 8 existing portrait (768x1152) card backs.
 *
 * Reads from the lossless/high-res studio masters, measures each source's exact
 * medallion center (cx_src, cy_src), reconstructs the exposed upper crescent
 * using local upper-field lighting-matched pebbled leather synthesis (zero
 * horizontal brightness seam), optionally eases lower-fleur clearance where
 * the shifted bezel/spire reaches it (core, league, observatory), and composites
 * the full ornament envelope centered at exact (384, 576).
 *
 * Also regenerates `public/art/card-back-quest-heroic.webp` from the centered
 * Quest back so its obsidian-iron & crimson-gold dragon crest is centered at
 * exact (384, 576).
 *
 * Run with: npx tsx scripts/fix-card-backs-center.ts
 */
import sharp from "sharp";
import { stat } from "node:fs/promises";
import { measureMedallionFromRaw } from "./audit-card-backs";

const W = 768;
const H = 1152;
const CX_TARGET = W / 2; // 384
const CY_TARGET = H / 2; // 576

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);
const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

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
    Math.round(clamp((r + m) * 255, 0, 255)),
    Math.round(clamp((g + m) * 255, 0, 255)),
    Math.round(clamp((b + m) * 255, 0, 255)),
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

function sampleBilinear(
  buf: Buffer,
  x: number,
  y: number,
): [number, number, number] {
  const x0 = clamp(Math.floor(x), 0, W - 2);
  const y0 = clamp(Math.floor(y), 0, H - 2);
  const fx = clamp01(x - x0);
  const fy = clamp01(y - y0);
  const i00 = (y0 * W + x0) * 4;
  const i10 = i00 + 4;
  const i01 = i00 + W * 4;
  const i11 = i01 + 4;
  const out: [number, number, number] = [0, 0, 0];
  for (let c = 0; c < 3; c++) {
    const a = buf[i00 + c] * (1 - fx) + buf[i10 + c] * fx;
    const b = buf[i01 + c] * (1 - fx) + buf[i11 + c] * fx;
    out[c] = a * (1 - fy) + b * fy;
  }
  return out;
}

interface BackJob {
  id: string;
  src: string;
  out: string;
  quality: number;
  /** Envelope radius capturing the circular bezel & outer shadow. */
  rEnv: number;
  /** Include 4 cardinal diamond spires (observatory compass bezel). */
  hasCardinalSpires?: boolean;
  /** Shift lower central fleur-de-lis smoothly down (px) when bezel/spire reaches it. */
  lowerFleurNudge?: number;
}

const ARTIFACT_DIR =
  "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109";

const JOBS: BackJob[] = [
  {
    id: "core",
    src: "assets/source/card-back-symmetric.png",
    out: "public/art/card-back.webp",
    quality: 78,
    rEnv: 247,
    lowerFleurNudge: 24,
  },
  {
    id: "league",
    src: "assets/source/league-ancient-2026-10-06/back-v2.png",
    out: "public/art/card-back-league.webp",
    quality: 78,
    rEnv: 247,
    lowerFleurNudge: 24,
  },
  {
    id: "quest",
    src: "assets/source/phase2/card-back-quest.jpg",
    out: "public/art/card-back-quest.webp",
    quality: 78,
    rEnv: 247,
  },
  {
    id: "speakeasy",
    src: `${ARTIFACT_DIR}/card_back_speakeasy_1798168237524.jpg`,
    out: "public/art/card-back-speakeasy.webp",
    quality: 82,
    rEnv: 247,
  },
  {
    id: "vip",
    src: `${ARTIFACT_DIR}/card_back_vip_1798168237878.jpg`,
    out: "public/art/card-back-vip.webp",
    quality: 82,
    rEnv: 247,
  },
  {
    id: "cabin",
    src: `${ARTIFACT_DIR}/card_back_cabin_1798168237519.jpg`,
    out: "public/art/card-back-cabin.webp",
    quality: 82,
    rEnv: 247,
  },
  {
    id: "observatory",
    src: `${ARTIFACT_DIR}/card_back_observatory_1798168239383.jpg`,
    out: "public/art/card-back-observatory.webp",
    quality: 82,
    rEnv: 247,
    hasCardinalSpires: true,
    lowerFleurNudge: 30,
  },
];

/**
 * Signed distance inside the ornament envelope relative to center (cx, cy).
 * Negative inside the envelope, positive outside.
 */
function envelopeSdf(
  x: number,
  y: number,
  cx: number,
  cy: number,
  rEnv: number,
  hasCardinalSpires: boolean,
): number {
  const dx = x - cx;
  const dy = y - cy;
  const r = Math.hypot(dx, dy);
  let sdf = r - rEnv;

  if (hasCardinalSpires) {
    // 4 cardinal diamond spires out to r = 295 (N/S/E/W)
    const ax = Math.abs(dx);
    const ay = Math.abs(dy);
    const along = Math.max(ax, ay);
    const perp = Math.min(ax, ay);
    if (along >= rEnv - 14 && along <= 298) {
      // Tapered spire half-width: ~15px at r=242 down to ~2px at r=295
      const t = clamp01((along - (rEnv - 12)) / (295 - (rEnv - 12)));
      const halfW = 15 * (1 - t) + 2;
      const spireSdf = Math.max(perp - halfW, along - 295);
      sdf = Math.min(sdf, spireSdf);
    }
    // 4 diagonal small spikes out to r = 266
    const diagAlong = (ax + ay) / Math.SQRT2;
    const diagPerp = Math.abs(ax - ay) / Math.SQRT2;
    if (diagAlong >= rEnv - 10 && diagAlong <= 268) {
      const t = clamp01((diagAlong - (rEnv - 8)) / (266 - (rEnv - 8)));
      const halfW = 8 * (1 - t) + 2;
      const diagSdf = Math.max(diagPerp - halfW, diagAlong - 266);
      sdf = Math.min(sdf, diagSdf);
    }
  }
  return sdf;
}

/**
 * Identifies pixels that represent dark pebbled leather background rather than
 * bright metallic filigree/rivets OR deep black drop-shadow crevices.
 */
function buildLeatherLookup(buf: Buffer): {
  isLeather: Uint8Array;
  localMeanRgb: Float32Array;
} {
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    lum[i] = 0.299 * buf[p] + 0.587 * buf[p + 1] + 0.114 * buf[p + 2];
  }

  // Estimate leather luminance band dynamically from interior pixels
  const samples: number[] = [];
  for (let y = 140; y < H - 140; y += 6) {
    for (let x = 140; x < W - 140; x += 6) {
      samples.push(lum[y * W + x]);
    }
  }
  samples.sort((a, b) => a - b);
  const p15 = samples[Math.floor(samples.length * 0.15)];
  const p45 = samples[Math.floor(samples.length * 0.45)];
  const leatherMinLum = Math.max(18, p15 - 3);
  const leatherMaxLum = Math.min(78, Math.max(60, p45 + 18));

  const isLeather = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) {
    if (lum[i] >= leatherMinLum && lum[i] <= leatherMaxLum) isLeather[i] = 1;
  }

  // Compute local smoothed RGB mean of leather pixels (25x25 neighborhood)
  const localMeanRgb = new Float32Array(W * H * 3);
  const rad = 12;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let sr = 0,
        sg = 0,
        sb = 0,
        cnt = 0;
      const y0 = Math.max(0, y - rad);
      const y1 = Math.min(H - 1, y + rad);
      const x0 = Math.max(0, x - rad);
      const x1 = Math.min(W - 1, x + rad);
      for (let yy = y0; yy <= y1; yy += 3) {
        for (let xx = x0; xx <= x1; xx += 3) {
          const idx = yy * W + xx;
          if (!isLeather[idx]) continue;
          const p = idx * 4;
          sr += buf[p];
          sg += buf[p + 1];
          sb += buf[p + 2];
          cnt++;
        }
      }
      const o = (y * W + x) * 3;
      if (cnt > 0) {
        localMeanRgb[o] = sr / cnt;
        localMeanRgb[o + 1] = sg / cnt;
        localMeanRgb[o + 2] = sb / cnt;
      } else {
        const p = (y * W + x) * 4;
        localMeanRgb[o] = buf[p];
        localMeanRgb[o + 1] = buf[p + 1];
        localMeanRgb[o + 2] = buf[p + 2];
      }
    }
  }
  return { isLeather, localMeanRgb };
}

function pingPong(coord: number, span: number): number {
  const m = ((coord % (2 * span)) + 2 * span) % (2 * span);
  return m < span ? m : 2 * span - 1 - m;
}

/**
 * Reconstructs clean pebbled leather inside `holeMask` using:
 *   1. Smooth RGB lighting field interpolated from intact surrounding leather pixels
 *   2. Symmetric lower-half detail where clean, blended seamlessly with a 2D
 *      ping-pong clean-leather texture patch (zero stripes, zero scrollwork ghosting)
 */
function fillLeatherHoles(
  work: Buffer,
  src: Buffer,
  holeMask: Float32Array,
  cxSrc: number,
  cySrc: number,
  rEnv: number,
  hasSpires: boolean,
) {
  const { isLeather, localMeanRgb } = buildLeatherLookup(src);

  // Clean leather anchor samples strictly outside the old medallion + drop shadow
  interface Anchor {
    x: number;
    y: number;
    r: number;
    g: number;
    b: number;
  }
  const anchors: Anchor[] = [];
  for (let y = 180; y < 960; y += 6) {
    for (let x = 100; x < 668; x += 6) {
      const idx = y * W + x;
      if (holeMask[idx] > 0.02) continue;
      if (!isLeather[idx]) continue;
      if (envelopeSdf(x, y, cxSrc, cySrc, rEnv, hasSpires) < 12) continue;
      // Ensure anchor isn't right on a bright gold edge
      if (
        !isLeather[idx - 2] ||
        !isLeather[idx + 2] ||
        !isLeather[(y - 2) * W + x] ||
        !isLeather[(y + 2) * W + x]
      ) {
        continue;
      }
      const o = idx * 3;
      anchors.push({
        x,
        y,
        r: localMeanRgb[o],
        g: localMeanRgb[o + 1],
        b: localMeanRgb[o + 2],
      });
    }
  }

  // Locate the cleanest contiguous 44x22 leather donor rectangle outside the medallion
  let patchX = 240;
  let patchY = 804;
  let patchW = 44;
  let patchH = 22;
  let bestCleanRatio = -1;
  for (const [tw, th] of [
    [48, 24],
    [36, 18],
    [28, 14],
  ]) {
    for (let py = 780; py <= 960; py += 4) {
      for (let px = 150; px <= 618 - tw; px += 6) {
        let clean = 0;
        const total = tw * th;
        let blocked = false;
        for (let dy = 0; dy < th && !blocked; dy++) {
          for (let dx = 0; dx < tw; dx++) {
            const x = px + dx;
            const y = py + dy;
            if (envelopeSdf(x, y, cxSrc, cySrc, rEnv, hasSpires) < 12) {
              blocked = true;
              break;
            }
            if (isLeather[y * W + x]) clean++;
          }
        }
        if (blocked) continue;
        const ratio = clean / total;
        if (ratio > bestCleanRatio) {
          bestCleanRatio = ratio;
          patchX = px;
          patchY = py;
          patchW = tw;
          patchH = th;
        }
      }
    }
    if (bestCleanRatio >= 0.96) break;
  }

  const isCleanPixel = (x: number, y: number): boolean => {
    if (x < 96 || x >= W - 96 || y < 120 || y >= H - 120) return false;
    if (envelopeSdf(x, y, cxSrc, cySrc, rEnv, hasSpires) < 12) return false;
    for (let dy = -3; dy <= 3; dy += 3) {
      for (let dx = -3; dx <= 3; dx += 3) {
        if (!isLeather[(y + dy) * W + (x + dx)]) return false;
      }
    }
    return true;
  };

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      const m = holeMask[idx];
      if (m <= 0.004) continue;

      // 1. Interpolate smooth upper-field RGB lighting from intact surrounding leather anchors
      let wr = 0,
        wg = 0,
        wb = 0,
        wSum = 0;
      for (let a = 0; a < anchors.length; a++) {
        const an = anchors[a];
        const dist2 = (x - an.x) * (x - an.x) + (y - an.y) * (y - an.y);
        if (dist2 > 130 * 130) continue;
        const w = 1 / (dist2 + 180);
        wr += an.r * w;
        wg += an.g * w;
        wb += an.b * w;
        wSum += w;
      }
      const envR = wSum > 0 ? wr / wSum : 42;
      const envG = wSum > 0 ? wg / wSum : 35;
      const envB = wSum > 0 ? wb / wSum : 32;

      // 2. High-frequency pebble detail: continuous 2D ping-pong clean-leather patch,
      // blended with symmetric lower-half detail where (x, H-1-y) is clean leather
      const tx = patchX + pingPong(x, patchW);
      const ty = patchY + pingPong(y, patchH);
      const tIdx = ty * W + tx;
      let dR = src[tIdx * 4] - localMeanRgb[tIdx * 3];
      let dG = src[tIdx * 4 + 1] - localMeanRgb[tIdx * 3 + 1];
      let dB = src[tIdx * 4 + 2] - localMeanRgb[tIdx * 3 + 2];

      const symY = H - 1 - y;
      if (isCleanPixel(x, symY)) {
        const sIdx = symY * W + x;
        const sdR = src[sIdx * 4] - localMeanRgb[sIdx * 3];
        const sdG = src[sIdx * 4 + 1] - localMeanRgb[sIdx * 3 + 1];
        const sdB = src[sIdx * 4 + 2] - localMeanRgb[sIdx * 3 + 2];
        dR = dR * 0.35 + sdR * 0.65;
        dG = dG * 0.35 + sdG * 0.65;
        dB = dB * 0.35 + sdB * 0.65;
      }

      const synthR = clamp(Math.round(envR + dR * 0.85), 0, 255);
      const synthG = clamp(Math.round(envG + dG * 0.85), 0, 255);
      const synthB = clamp(Math.round(envB + dB * 0.85), 0, 255);

      const p = idx * 4;
      work[p] = Math.round(work[p] * (1 - m) + synthR * m);
      work[p + 1] = Math.round(work[p + 1] * (1 - m) + synthG * m);
      work[p + 2] = Math.round(work[p + 2] * (1 - m) + synthB * m);
    }
  }
}

async function repairCardBack(job: BackJob): Promise<Buffer> {
  const src = await sharp(job.src)
    .resize(W, H, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const measured = measureMedallionFromRaw(src, W, H, 150, 240);
  const cxSrc = measured.cx;
  const cySrc = measured.cy;
  const hasSpires = Boolean(job.hasCardinalSpires);

  console.log(
    `[${job.id}] source center = (${cxSrc.toFixed(2)}, ${cySrc.toFixed(2)}), r=${measured.r.toFixed(1)}, shift=(${(CX_TARGET - cxSrc).toFixed(2)}, ${(CY_TARGET - cySrc).toFixed(2)})`,
  );

  // Start with a copy of source
  const work = Buffer.from(src);

  // Optional gentle lower central fleur-de-lis clearance nudge (core, league, observatory)
  // Moves y in [790..1040] around center |x - 384| < 185 smoothly downward so the
  // bottom bezel/spire never collides with the bottom fleur-de-lis tip.
  if (job.lowerFleurNudge && job.lowerFleurNudge > 0) {
    const nudge = job.lowerFleurNudge;
    const preNudge = Buffer.from(work);
    const fleurHole = new Float32Array(W * H);
    for (let y = 785; y < 1045; y++) {
      // Horizontal weight: 1 in central |dx| <= 115, feathering to 0 by |dx| = 195
      // Vertical displacement: full `nudge` at y = 805..875, tapering smoothly to 0 at y = 1040
      const vy =
        smoothstep(785, 815, y) * (1 - smoothstep(890, 1038, y));
      if (vy <= 0.001) continue;
      for (let x = 180; x <= W - 180; x++) {
        const hx = 1 - smoothstep(110, 195, Math.abs(x - CX_TARGET));
        const shiftY = nudge * vy * hx;
        if (shiftY <= 0.05) continue;
        const srcY = y - shiftY;
        if (srcY < 792) {
          // Exposed top band just above nudged fleur-de-lis -> mark for leather fill
          fleurHole[y * W + x] = clamp01(hx * smoothstep(785, 800, y));
        } else {
          const [r, g, b] = sampleBilinear(preNudge, x, srcY);
          const p = (y * W + x) * 4;
          work[p] = Math.round(r);
          work[p + 1] = Math.round(g);
          work[p + 2] = Math.round(b);
        }
      }
    }
    fillLeatherHoles(work, src, fleurHole, cxSrc, cySrc, job.rEnv, hasSpires);
  }

  // Step 1: Build exposed-crescent hole mask (old ornament envelope minus new envelope)
  const holeMask = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sdfOld = envelopeSdf(x, y, cxSrc, cySrc, job.rEnv, hasSpires);
      const sdfNew = envelopeSdf(x, y, CX_TARGET, CY_TARGET, job.rEnv, hasSpires);
      if (sdfOld < 5 && sdfNew > -5) {
        const inOld = 1 - smoothstep(-2, 4, sdfOld);
        const outNew = smoothstep(-5, 3, sdfNew);
        holeMask[y * W + x] = inOld * outNew;
      }
    }
  }

  // Step 2: Fill exposed upper crescent with lighting-matched pebbled leather
  fillLeatherHoles(work, src, holeMask, cxSrc, cySrc, job.rEnv, hasSpires);

  // Step 3: Composite the extracted ornament envelope centered at exact (384, 576)
  const dxShift = CX_TARGET - cxSrc;
  const dyShift = CY_TARGET - cySrc;

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const sdfNew = envelopeSdf(x, y, CX_TARGET, CY_TARGET, job.rEnv, hasSpires);
      if (sdfNew > 5) continue;
      const alpha = 1 - smoothstep(-4, 4, sdfNew);
      if (alpha <= 0.004) continue;
      const sx = x - dxShift;
      const sy = y - dyShift;
      const [sr, sg, sb] = sampleBilinear(src, sx, sy);
      const p = (y * W + x) * 4;
      work[p] = Math.round(work[p] * (1 - alpha) + sr * alpha);
      work[p + 1] = Math.round(work[p + 1] * (1 - alpha) + sg * alpha);
      work[p + 2] = Math.round(work[p + 2] * (1 - alpha) + sb * alpha);
      work[p + 3] = 255;
    }
  }

  await sharp(work, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: job.quality, effort: 6 })
    .toFile(job.out);

  const bytes = (await stat(job.out)).size;
  if (bytes > 500 * 1024) throw Error(`${job.out} exceeds 500 KiB (${bytes})`);

  const verify = measureMedallionFromRaw(work, W, H, 150, 240);
  console.log(
    `  -> ${job.out}: ${(bytes / 1024).toFixed(1)} KiB | audited (${verify.cx.toFixed(2)}, ${verify.cy.toFixed(2)}) r=${verify.r.toFixed(1)}`,
  );
  return work;
}

/**
 * Generates Heroic Quest back (`public/art/card-back-quest-heroic.webp`) from the
 * already-centered Quest RGBA buffer using the Phase 6 obsidian-iron & crimson-gold
 * shader centered at exact (0.5, 0.5).
 */
async function buildHeroicFromCenteredQuest(questBuf: Buffer) {
  const outBuf = Buffer.from(questBuf);
  for (let y = 0; y < H; y++) {
    const ny = y / (H - 1);
    for (let x = 0; x < W; x++) {
      const nx = x / (W - 1);
      const idx = (y * W + x) * 4;
      const [h, s, l] = rgbToHsl(
        questBuf[idx],
        questBuf[idx + 1],
        questBuf[idx + 2],
      );
      const dist = Math.hypot((nx - 0.5) * 1.4, (ny - 0.5) * 1.0);
      const centerCrest = clamp01(1 - (dist - 0.24) * 3.5);
      let nh: number, ns: number, nl: number;
      if (centerCrest > 0.15 && l > 0.26) {
        nh = hueLerp(h, 14, 0.55 * centerCrest);
        ns = clamp01(s * 1.38);
        nl = l * 1.05;
      } else {
        const warmWood = hueWeight(h, 28, 30, 22);
        if (warmWood > 0.05) {
          nh = hueLerp(h, 356, 0.68 * warmWood);
          ns = clamp01(s * (0.42 + 0.45 * centerCrest));
          nl = l * (0.72 + 0.14 * centerCrest);
        } else {
          nh = hueLerp(h, 354, 0.45);
          ns = s * 0.5;
          nl = l * 0.78;
        }
      }
      const [r, g, b] = hslToRgb(nh, clamp01(ns), clamp01(nl));
      outBuf[idx] = r;
      outBuf[idx + 1] = g;
      outBuf[idx + 2] = b;
      outBuf[idx + 3] = 255;
    }
  }

  const out = "public/art/card-back-quest-heroic.webp";
  await sharp(outBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 78, effort: 6 })
    .toFile(out);
  const bytes = (await stat(out)).size;
  if (bytes > 500 * 1024) throw Error(`${out} exceeds 500 KiB (${bytes})`);
  const verify = measureMedallionFromRaw(outBuf, W, H, 150, 240);
  console.log(
    `  -> ${out}: ${(bytes / 1024).toFixed(1)} KiB | audited (${verify.cx.toFixed(2)}, ${verify.cy.toFixed(2)}) r=${verify.r.toFixed(1)}`,
  );
}

export async function fixAllCardBacksCenter() {
  let questBuf: Buffer | null = null;
  for (const job of JOBS) {
    const buf = await repairCardBack(job);
    if (job.id === "quest") questBuf = buf;
  }
  if (questBuf) {
    await buildHeroicFromCenteredQuest(questBuf);
  }
}

import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

if (resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  fixAllCardBacksCenter().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
