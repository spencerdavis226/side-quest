/**
 * R2 True Symmetric Medallion & Scrollwork Centering for all portrait (768x1152)
 * card backs.
 *
 * Instead of sliding only the circular medallion into the bottom scrollwork
 * (which left a gap on one side and crashed into the fleur-de-lis on the other),
 * this applies a C1-smooth piecewise vertical warp inside the inner field
 * (x = 68..700, y = 66..1086):
 *   - Outer wood border, corner brackets, rivets, and mid-edge studs stay 100%
 *     rigid and untouched.
 *   - The circular medallion envelope (r <= rEnv around exact (384, 576)) moves
 *     100% rigidly at 1:1 aspect ratio so the ring and emblem stay perfectly round.
 *   - The top scrollwork [66 .. 576 - rEnv] and bottom scrollwork [576 + rEnv .. 1086]
 *     ease smoothly (~±10%) so top and bottom scrollwork (and left/right in 3:2
 *     landscape!) have equal, symmetric clearance around the dead-center bezel.
 *
 * Run with: npx tsx scripts/fix-card-backs-center.ts
 */
import sharp from "sharp";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { measureMedallionFromRaw } from "./audit-card-backs";

const W = 768;
const H = 1152;
const CX_TARGET = W / 2; // 384
const CY_TARGET = H / 2; // 576

const INNER_X0 = 66;
const INNER_X1 = W - 67; // 701
const INNER_Y0 = 66;
const INNER_Y1 = H - 67; // 1085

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

export interface BackJob {
  id: string;
  src: string;
  out: string;
  quality: number;
  /** Rigid circular medallion radius (px) kept strictly 1:1 undistorted. */
  rEnv: number;
}

const ARTIFACT_DIR =
  "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109";

export const BACK_JOBS: BackJob[] = [
  {
    id: "core",
    src: `${ARTIFACT_DIR}/tavern_card_back_1798205900242.jpg`,
    out: "public/art/card-back.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "league",
    src: `${ARTIFACT_DIR}/ancient_temple_card_back_1798249132991.jpg`,
    out: "public/art/card-back-league.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "quest",
    src: `${ARTIFACT_DIR}/dragonhold_card_back_1798249067223.jpg`,
    out: "public/art/card-back-quest.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "speakeasy",
    src: `${ARTIFACT_DIR}/speakeasy_card_back_fullbleed_1798206101764.jpg`,
    out: "public/art/card-back-speakeasy.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "vip",
    src: `${ARTIFACT_DIR}/vip_card_back_symmetrical_1798206224395.jpg`,
    out: "public/art/card-back-vip.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "cabin",
    src: `${ARTIFACT_DIR}/cabin_card_back_fullbleed_1798206277574.jpg`,
    out: "public/art/card-back-cabin.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "observatory",
    src: `${ARTIFACT_DIR}/starlight_card_back_final_1798227034259.jpg`,
    out: "public/art/card-back-observatory.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "spring",
    src: `${ARTIFACT_DIR}/spring_card_back_1798227073113.jpg`,
    out: "public/art/card-back-spring.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "summer",
    src: `${ARTIFACT_DIR}/summer_card_back_fullbleed_1798227145384.jpg`,
    out: "public/art/card-back-summer.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "autumn",
    src: `${ARTIFACT_DIR}/autumn_card_back_1798227200509.jpg`,
    out: "public/art/card-back-autumn.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "winter",
    src: `${ARTIFACT_DIR}/winter_card_back_1798227285323.jpg`,
    out: "public/art/card-back-winter.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "arcane-sanctum",
    src: `${ARTIFACT_DIR}/arcane_sanctum_card_back_v2_1798227377374.jpg`,
    out: "public/art/card-back-arcane-sanctum.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "gilded-crusade",
    src: `${ARTIFACT_DIR}/gilded_crusade_card_back_fullbleed_1798227485578.jpg`,
    out: "public/art/card-back-gilded-crusade.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "championship-gold",
    src: `${ARTIFACT_DIR}/championship_gold_card_back_1798204170371.jpg`,
    out: "public/art/card-back-championship-gold.webp",
    quality: 82,
    rEnv: 242,
  },
  {
    id: "shadow-syndicate",
    src: `${ARTIFACT_DIR}/shadow_syndicate_card_back_1798204233901.jpg`,
    out: "public/art/card-back-shadow-syndicate.webp",
    quality: 82,
    rEnv: 242,
  },
];

export async function repairCardBack(job: BackJob): Promise<Buffer> {
  const src = await sharp(job.src)
    .resize(W, H, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const m = measureMedallionFromRaw(src, W, H, 150, 240);
  const cxSrc = m.cx;
  const cySrc = m.cy;
  const dxShift = CX_TARGET - cxSrc;
  const dyShift = CY_TARGET - cySrc;

  console.log(
    `[${job.id}] source center = (${cxSrc.toFixed(2)}, ${cySrc.toFixed(2)}), r=${m.r.toFixed(1)}, shift=(${dxShift.toFixed(2)}, ${dyShift.toFixed(2)})`,
  );

  // If already centered within 1.5px, skip warping completely to preserve 100% raw sharpness!
  const work = Buffer.alloc(W * H * 4);
  if (Math.abs(dxShift) <= 1.5 && Math.abs(dyShift) <= 1.5) {
    src.copy(work);
  } else {
    const rRigid = job.rEnv;
    const topBandEnd = CY_TARGET - rRigid; // ~334
    const botBandStart = CY_TARGET + rRigid; // ~818

    for (let y = 0; y < H; y++) {
      // Smooth vertical shift dy(y) that equals dyShift across the entire rigid
      // medallion band [topBandEnd .. botBandStart], and eases linearly to 0 at
      // INNER_Y0 (66) and INNER_Y1 (1085) so top & bottom scrollwork stay balanced!
      const dyField =
        y <= INNER_Y0 || y >= INNER_Y1
          ? 0
          : y < topBandEnd
            ? dyShift * ((y - INNER_Y0) / (topBandEnd - INNER_Y0))
            : y > botBandStart
              ? dyShift * ((INNER_Y1 - y) / (INNER_Y1 - botBandStart))
              : dyShift;

      for (let x = 0; x < W; x++) {
        const p = (y * W + x) * 4;
        // Keep outer wood frame, corner brackets, rivets, and side studs rigid
        const fx =
          smoothstep(INNER_X0 - 6, INNER_X0 + 14, x) *
          (1 - smoothstep(INNER_X1 - 14, INNER_X1 + 6, x));
        const fy =
          smoothstep(INNER_Y0 - 6, INNER_Y0 + 12, y) *
          (1 - smoothstep(INNER_Y1 - 12, INNER_Y1 + 6, y));
        // Keep the 4 corner bracket diagonal notches rigid too
        const dTL = x + y;
        const dTR = W - 1 - x + y;
        const dBL = x + (H - 1 - y);
        const dBR = W - 1 - x + (H - 1 - y);
        const fCorner =
          smoothstep(172, 202, dTL) *
          smoothstep(172, 202, dTR) *
          smoothstep(172, 202, dBL) *
          smoothstep(172, 202, dBR);
        // Inside the rigid medallion circle, always apply 100% exact rigid shift
        const dist = Math.hypot(x - CX_TARGET, y - CY_TARGET);
        const inMedallion = 1 - smoothstep(rRigid - 6, rRigid + 12, dist);

        const fieldWeight = Math.max(inMedallion, fx * fy * fCorner);
        const sx = x - dxShift * fieldWeight;
        const sy = y - (inMedallion * dyShift + (1 - inMedallion) * dyField * fieldWeight);

        const [r, g, b] = sampleBilinear(src, sx, sy);
        work[p] = Math.round(r);
        work[p + 1] = Math.round(g);
        work[p + 2] = Math.round(b);
        work[p + 3] = 255;
      }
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
 * already-centered Quest RGBA buffer using the obsidian-iron & crimson-gold shader.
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
  for (const job of BACK_JOBS) {
    if (!existsSync(job.src)) {
      if (existsSync(job.out)) {
        console.log(`[${job.id}] kept existing ${job.out} (source not on this machine)`);
        continue;
      }
      throw Error(`Missing back source for ${job.id}: ${job.src}`);
    }
    const buf = await repairCardBack(job);
    if (job.id === "quest") questBuf = buf;
  }
  if (questBuf) {
    await buildHeroicFromCenteredQuest(questBuf);
  }
}

if (resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  fixAllCardBacksCenter().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
