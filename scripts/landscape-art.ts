/**
 * Phase 11 — Bespoke 3:2 Landscape Card & 16:9 Widescreen Tabletop Art Pipeline.
 *
 * Builds:
 *   - 12 geometry-locked 3:2 landscape card fronts (`src/presentation/art/landscape/*.webp`, 960x640)
 *   - 1 matching landscape title enamel mask (`src/presentation/art/landscape/title-enamel.webp`, 480x320)
 *   - 8 aspect-true 3:2 landscape card backs (`public/art/landscape/card-back*.webp`, 960x640)
 *     using 90°-rotated 4-way symmetric borders + 0° upright circular inner medallions
 *     aligned pixel-for-pixel inside the hammered gold bezel ring
 *   - 7 widescreen 16:9 tabletop surfaces (`public/art/landscape/table*.webp`, 1024x576)
 *
 * Run with: npx tsx scripts/landscape-art.ts
 */
import sharp from "sharp";
import { mkdir, stat } from "node:fs/promises";

const W = 960;
const H = 640;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);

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

/** Smoothly crossfades vertical splice boundaries at `seamXs` in a horizontal strip. */
function softenVerticalSeams(
  buf: Buffer,
  width: number,
  height: number,
  seamXs: number[],
  halfW: number,
  yMin = 0,
  yMax = height,
) {
  const src = Buffer.from(buf);
  for (const sx of seamXs) {
    for (let y = yMin; y < yMax; y++) {
      for (let dx = -halfW; dx <= halfW; dx++) {
        const x = sx + dx;
        if (x < 0 || x >= width) continue;
        // Blend between the pixel mirrored just left/right of the seam
        const xL = clamp(sx - halfW - 1, 0, width - 1);
        const xR = clamp(sx + halfW + 1, 0, width - 1);
        const t = (dx + halfW + 1) / (halfW * 2 + 2);
        const bell = Math.sin(t * Math.PI); // 1 at seam, 0 at outer edge
        const i = (y * width + x) * 4;
        const iL = (y * width + xL) * 4;
        const iR = (y * width + xR) * 4;
        for (let c = 0; c < 3; c++) {
          const interp = src[iL + c] * (1 - t) + src[iR + c] * t;
          buf[i + c] = Math.round(src[i + c] * (1 - bell * 0.45) + interp * (bell * 0.45));
        }
      }
    }
  }
}

/**
 * Composes a 960x640 (3:2) landscape card front from any 768x1152 portrait front
 * sharing the locked Side Quest frame geometry.
 *
 * Vertical layout (exact 0.625 uniform scale for corners, side studs & brackets):
 *   - Top header band:   y = 0..192   (from portrait y = 0..336)
 *   - Middle body/rails: y = 192..514 (height 322px, side studs centered, pure parchment)
 *   - Bottom corners:    y = 514..640 (height 126px, from portrait y = 950..1152 -> intact corner brackets!)
 */
async function buildLandscapeFront(srcPath: string, outPath: string) {
  const src768 = await sharp(srcPath)
    .resize(768, 1152, { fit: "fill" })
    .ensureAlpha()
    .png()
    .toBuffer();

  const headerH = 192;
  const bottomH = 126; // portrait y = 950..1152 (202px * 0.625 = 126px) -> keeps full bottom brackets!
  const midH = H - headerH - bottomH; // 322px

  const headerSrc = await sharp(src768)
    .extract({ left: 0, top: 0, width: 768, height: 336 })
    .resize(480, headerH, { fit: "fill" })
    .png()
    .toBuffer();

  // Horizontal layout of 960x192 header:
  //   Left corner + ornaments:   0..146   -> 0..146   (146px)
  //   Left bridge:             146..190   -> 146..430 (284px)
  //   Center top stud + jewel: 190..290   -> 430..530 (100px)
  //   Right bridge:            290..334   -> 530..814 (284px)
  //   Right corner + ornaments:334..480   -> 814..960 (146px)
  const hLeft = await sharp(headerSrc)
    .extract({ left: 0, top: 0, width: 146, height: headerH })
    .png()
    .toBuffer();
  const hCenter = await sharp(headerSrc)
    .extract({ left: 190, top: 0, width: 100, height: headerH })
    .png()
    .toBuffer();
  const hRight = await sharp(headerSrc)
    .extract({ left: 334, top: 0, width: 146, height: headerH })
    .png()
    .toBuffer();

  // Sweeping lower golden arch & enamel base bridge
  const hBridgeL = await sharp(headerSrc)
    .extract({ left: 146, top: 0, width: 44, height: headerH })
    .resize(284, headerH, { fit: "fill" })
    .png()
    .toBuffer();
  const hBridgeR = await sharp(headerSrc)
    .extract({ left: 290, top: 0, width: 44, height: headerH })
    .resize(284, headerH, { fit: "fill" })
    .png()
    .toBuffer();

  // Crisp non-stretched mirrored wood rail for the very top rail (y = 0..38) of the bridges
  const topRailH = 38;
  const tTile1 = await sharp(headerSrc)
    .extract({ left: 148, top: 0, width: 40, height: topRailH })
    .png()
    .toBuffer();
  const tTile2 = await sharp(tTile1).flop().png().toBuffer();
  const tBridgeStrip = await sharp({
    create: {
      width: 280,
      height: topRailH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      { input: tTile1, left: 0, top: 0 },
      { input: tTile2, left: 40, top: 0 },
      { input: tTile1, left: 80, top: 0 },
      { input: tTile2, left: 120, top: 0 },
      { input: tTile1, left: 160, top: 0 },
      { input: tTile2, left: 200, top: 0 },
      { input: tTile1, left: 240, top: 0 },
    ])
    .png()
    .toBuffer();
  const tBridgeL = await sharp(tBridgeStrip)
    .resize(284, topRailH, { fit: "fill" })
    .png()
    .toBuffer();
  const tBridgeR = await sharp(tBridgeL).flop().png().toBuffer();

  const headerStitched = await sharp({
    create: {
      width: W,
      height: headerH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      { input: hLeft, left: 0, top: 0 },
      { input: hBridgeL, left: 146, top: 0 },
      { input: hCenter, left: 430, top: 0 },
      { input: hBridgeR, left: 530, top: 0 },
      { input: hRight, left: 814, top: 0 },
      { input: tBridgeL, left: 146, top: 0 },
      { input: tBridgeR, left: 530, top: 0 },
    ])
    .raw()
    .toBuffer();

  // Sample crisp 1:1 native leather grain from the clean upper-center of the portrait enamel band
  // (x=250..518, y=108..216 -> 268x108) and tile/mirror gently across the interior enamel
  // so there are no stretched streaks or repeated diagonal scratches.
  const leatherRaw = await sharp(src768)
    .extract({ left: 276, top: 112, width: 216, height: 102 })
    .resize(284, 108, { fit: "fill" })
    .raw()
    .toBuffer();

  const headerBuf = Buffer.from(headerStitched);
  const enamelTop = 44;
  const enamelBot = 148;
  for (let y = enamelTop; y < enamelBot; y++) {
    const vy = Math.min(
      clamp01((y - enamelTop) / 14),
      clamp01((enamelBot - 1 - y) / 16),
    );
    const ly = clamp(
      Math.round(((y - enamelTop) / (enamelBot - enamelTop)) * 107),
      0,
      107,
    );
    for (const [x0, x1, flip] of [
      [146, 430, false],
      [530, 814, true],
    ] as const) {
      const span = x1 - x0;
      for (let x = x0; x < x1; x++) {
        const vx = Math.min(
          clamp01((x - x0) / 22),
          clamp01((x1 - 1 - x) / 22),
        );
        const idx = (y * W + x) * 4;
        const [, s, l] = rgbToHsl(
          headerBuf[idx],
          headerBuf[idx + 1],
          headerBuf[idx + 2],
        );
        if (l > 0.44 || (l > 0.34 && s > 0.42)) continue;
        const wBlend = vy * vx * clamp01((0.44 - l) / 0.14) * 0.9;
        if (wBlend <= 0.01) continue;
        const lx = flip ? span - 1 - (x - x0) : x - x0;
        const lIdx = (ly * 284 + clamp(lx, 0, 283)) * 4;
        headerBuf[idx] = Math.round(
          headerBuf[idx] * (1 - wBlend) + leatherRaw[lIdx] * wBlend,
        );
        headerBuf[idx + 1] = Math.round(
          headerBuf[idx + 1] * (1 - wBlend) + leatherRaw[lIdx + 1] * wBlend,
        );
        headerBuf[idx + 2] = Math.round(
          headerBuf[idx + 2] * (1 - wBlend) + leatherRaw[lIdx + 2] * wBlend,
        );
      }
    }
  }
  softenVerticalSeams(headerBuf, W, headerH, [146, 430, 530, 814], 5, 0, topRailH);
  const headerPng = await sharp(headerBuf, {
    raw: { width: W, height: headerH, channels: 4 },
  })
    .png()
    .toBuffer();

  // Middle rails (left & right carved wood + 1:1 circular side brass studs):
  // Portrait y = 336..950 (614px) scaled at exact 0.625 -> 480x384, center-cropped to midH (322px)
  const bodyFull = await sharp(src768)
    .extract({ left: 0, top: 336, width: 768, height: 614 })
    .resize(480, 384, { fit: "fill" })
    .png()
    .toBuffer();
  const midCropTop = Math.round((384 - midH) / 2); // 31px -> keeps side stud centered!
  const railW = 58;
  const midLeft = await sharp(bodyFull)
    .extract({ left: 0, top: midCropTop, width: railW, height: midH })
    .png()
    .toBuffer();
  const midRight = await sharp(bodyFull)
    .extract({ left: 480 - railW, top: midCropTop, width: railW, height: midH })
    .png()
    .toBuffer();

  // Pure interior parchment from the lossless source (avoiding side rails & borders)
  // Fill full width between rails (with 10px overlap under rails for feathering)
  const parchW = W - railW * 2; // 844px
  const parchment = await sharp(src768)
    .extract({ left: 96, top: 348, width: 576, height: 640 })
    .resize(parchW, midH + 8, { fit: "fill" })
    .extract({ left: 0, top: 4, width: parchW, height: midH })
    .png()
    .toBuffer();

  // Bottom corners + full corner brackets + bottom center diamond stud:
  // Portrait y = 950..1152 (202px) scaled at exact 0.625 -> 480x126!
  const botSrc = await sharp(src768)
    .extract({ left: 0, top: 950, width: 768, height: 202 })
    .resize(480, bottomH, { fit: "fill" })
    .png()
    .toBuffer();
  // Bottom corner brackets reach x≈136 (left) and x≈344 (right) on the 480px width;
  // use x = 0..144 for left corner, 336..480 for right corner, 190..290 for center diamond stud!
  const bLeft = await sharp(botSrc)
    .extract({ left: 0, top: 0, width: 144, height: bottomH })
    .png()
    .toBuffer();
  const bCenter = await sharp(botSrc)
    .extract({ left: 190, top: 0, width: 100, height: bottomH })
    .png()
    .toBuffer();
  const bRight = await sharp(botSrc)
    .extract({ left: 336, top: 0, width: 144, height: bottomH })
    .png()
    .toBuffer();
  // Pure clean bottom rail + parchment lip (x = 152..186, width 34px, 100% clear of corner brackets!)
  const bTile1 = await sharp(botSrc)
    .extract({ left: 152, top: 0, width: 34, height: bottomH })
    .png()
    .toBuffer();
  const bTile2 = await sharp(bTile1).flop().png().toBuffer();
  const bBridgeStrip = await sharp({
    create: {
      width: 272,
      height: bottomH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      { input: bTile1, left: 0, top: 0 },
      { input: bTile2, left: 34, top: 0 },
      { input: bTile1, left: 68, top: 0 },
      { input: bTile2, left: 102, top: 0 },
      { input: bTile1, left: 136, top: 0 },
      { input: bTile2, left: 170, top: 0 },
      { input: bTile1, left: 204, top: 0 },
      { input: bTile2, left: 238, top: 0 },
    ])
    .png()
    .toBuffer();
  const bBridgeL = await sharp(bBridgeStrip)
    .resize(286, bottomH, { fit: "fill" })
    .png()
    .toBuffer();
  const bBridgeR = await sharp(bBridgeL).flop().png().toBuffer();

  const bottomRaw = await sharp({
    create: {
      width: W,
      height: bottomH,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 1 },
    },
  })
    .composite([
      { input: bLeft, left: 0, top: 0 },
      { input: bBridgeL, left: 144, top: 0 },
      { input: bCenter, left: 430, top: 0 },
      { input: bBridgeR, left: 530, top: 0 },
      { input: bRight, left: 816, top: 0 },
    ])
    .raw()
    .toBuffer();
  softenVerticalSeams(bottomRaw, W, bottomH, [144, 430, 530, 816], 5, 0, bottomH);
  const bottomPng = await sharp(bottomRaw, {
    raw: { width: W, height: bottomH, channels: 4 },
  })
    .png()
    .toBuffer();

  // Assemble the full 960x640 landscape front
  const assembled = await sharp({
    create: {
      width: W,
      height: H,
      channels: 4,
      background: { r: 244, g: 223, b: 180, alpha: 1 },
    },
  })
    .composite([
      { input: parchment, left: railW, top: headerH },
      { input: midLeft, left: 0, top: headerH },
      { input: midRight, left: W - railW, top: headerH },
      { input: headerPng, left: 0, top: 0 },
      { input: bottomPng, left: 0, top: headerH + midH },
    ])
    .raw()
    .toBuffer();

  const finalBuf = Buffer.from(assembled);
  // Smoothly blend the parchment horizontal joins at y = headerH and y = headerH + midH
  for (const seamY of [headerH, headerH + midH]) {
    for (let x = railW + 4; x < W - railW - 4; x++) {
      const aboveIdx = ((seamY - 5) * W + x) * 4;
      const belowIdx = ((seamY + 5) * W + x) * 4;
      const lAbove =
        (finalBuf[aboveIdx] + finalBuf[aboveIdx + 1] + finalBuf[aboveIdx + 2]) /
        765;
      const lBelow =
        (finalBuf[belowIdx] + finalBuf[belowIdx + 1] + finalBuf[belowIdx + 2]) /
        765;
      if (lAbove < 0.54 || lBelow < 0.54) continue;
      for (let dy = -5; dy <= 5; dy++) {
        const t = (dy + 5) / 10;
        const idx = ((seamY + dy) * W + x) * 4;
        finalBuf[idx] = Math.round(
          finalBuf[aboveIdx] * (1 - t) + finalBuf[belowIdx] * t,
        );
        finalBuf[idx + 1] = Math.round(
          finalBuf[aboveIdx + 1] * (1 - t) + finalBuf[belowIdx + 1] * t,
        );
        finalBuf[idx + 2] = Math.round(
          finalBuf[aboveIdx + 2] * (1 - t) + finalBuf[belowIdx + 2] * t,
        );
      }
    }
  }
  // Smoothly blend the parchment vertical joins at x = railW and x = W - railW
  softenVerticalSeams(
    finalBuf,
    W,
    H,
    [railW, W - railW],
    6,
    headerH + 4,
    headerH + midH - 4,
  );

  await sharp(finalBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 76, effort: 6 })
    .toFile(outPath);

  const bytes = (await stat(outPath)).size;
  if (bytes > 500 * 1024) throw Error(`${outPath} exceeds 500 KiB (${bytes})`);
  console.log(`${outPath}: ${W}x${H} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

/**
 * Generates `src/presentation/art/landscape/title-enamel.webp` (480x320) directly
 * from `ornate-teal-frame.webp` so every pack/type/region/foil enamel matches subpixel-perfect.
 */
async function buildLandscapeEnamelMask(frontPath: string, outPath: string) {
  const { data, info } = await sharp(frontPath)
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const alpha = Buffer.alloc(width * height);
  const bandLimit = Math.round(height * 0.31);

  for (let y = 0; y < bandLimit; y++) {
    for (let x = 0; x < width; x++) {
      if (x < width * 0.06 || x > width * 0.94 || y < height * 0.05) continue;
      const i = (y * width + x) * channels;
      const [h, s] = rgbToHsl(data[i], data[i + 1], data[i + 2]);
      const inBand =
        h >= 160 && h <= 205
          ? 1
          : h > 140 && h < 160
            ? (h - 140) / 20
            : h > 205 && h < 225
              ? (225 - h) / 20
              : 0;
      const w = inBand * Math.min(1, Math.max(0, (s - 0.05) / 0.1));
      alpha[y * width + x] = Math.round(w * 255);
    }
  }

  const soft = await sharp(alpha, { raw: { width, height, channels: 1 } })
    .blur(1.2)
    .linear(1.6, -50)
    .extractChannel(0)
    .raw()
    .toBuffer();

  const rgba = Buffer.alloc(width * height * 4);
  for (let p = 0; p < width * height; p++) rgba[p * 4 + 3] = soft[p];

  await sharp(rgba, { raw: { width, height, channels: 4 } })
    .resize(Math.round(width / 2), Math.round(height / 2))
    .webp({ quality: 80, alphaQuality: 70, effort: 6 })
    .toFile(outPath);

  const bytes = (await stat(outPath)).size;
  console.log(
    `${outPath}: ${width / 2}x${height / 2} — ${(bytes / 1024).toFixed(1)} KiB`,
  );
  return bytes;
}

/**
 * Automatically detects the exact medallion center `(cx, cy)` and inner bezel
 * opening radius `rIn` on a 768x1152 portrait card back using signed radial
 * gradients (metal bezel brighter than outer leather and inner recess shadow).
 * Guarantees zero "partially rotated" inner-art bleed on any card back design.
 */
function detectPortraitMedallion(
  portrait: Buffer,
  W = 768,
  H = 1152,
): { cx: number; cy: number; rIn: number; rOut: number } {
  const lum = (x: number, y: number) => {
    const ix = Math.max(0, Math.min(W - 1, Math.round(x)));
    const iy = Math.max(0, Math.min(H - 1, Math.round(y)));
    const p = (iy * W + ix) * 4;
    return 0.299 * portrait[p] + 0.587 * portrait[p + 1] + 0.114 * portrait[p + 2];
  };
  const ANGLES = 96;
  const cosA = Array.from({ length: ANGLES }, (_, a) =>
    Math.cos((a / ANGLES) * Math.PI * 2),
  );
  const sinA = Array.from({ length: ANGLES }, (_, a) =>
    Math.sin((a / ANGLES) * Math.PI * 2),
  );
  const outerScore = (cx: number, cy: number, r: number) => {
    let s = 0;
    for (let a = 0; a < ANGLES; a++) {
      const ca = cosA[a];
      const sa = sinA[a];
      s +=
        lum(cx + (r - 4) * ca, cy + (r - 4) * sa) -
        lum(cx + (r + 5) * ca, cy + (r + 5) * sa);
    }
    return s / ANGLES;
  };
  const innerScore = (cx: number, cy: number, r: number) => {
    let s = 0;
    for (let a = 0; a < ANGLES; a++) {
      const ca = cosA[a];
      const sa = sinA[a];
      s +=
        lum(cx + (r + 5) * ca, cy + (r + 5) * sa) -
        lum(cx + (r - 4) * ca, cy + (r - 4) * sa);
    }
    return s / ANGLES;
  };

  let best = { sc: -1e9, cx: 384, cy: 576, rOut: 220, rIn: 180 };
  for (let cy = 564; cy <= 588; cy += 2) {
    for (let cx = 374; cx <= 394; cx += 2) {
      let bOut = -1e9;
      let rOut = 220;
      for (let r = 195; r <= 265; r += 2) {
        const s = outerScore(cx, cy, r);
        if (s > bOut) {
          bOut = s;
          rOut = r;
        }
      }
      let bIn = -1e9;
      let rIn = rOut - 34;
      for (let r = rOut - 54; r <= rOut - 16; r += 2) {
        const s = innerScore(cx, cy, r);
        if (s > bIn) {
          bIn = s;
          rIn = r;
        }
      }
      const tot = bOut + bIn;
      if (tot > best.sc) best = { sc: tot, cx, cy, rOut, rIn };
    }
  }
  return { cx: best.cx, cy: best.cy, rIn: best.rIn, rOut: best.rOut };
}

/**
 * Composes a 960x640 (3:2) landscape card back from any 768x1152 symmetric portrait back:
 *   1. Rotates the 4-way symmetric carved border, scrollwork, AND hammered bezel 90° -> 1152x768
 *   2. Auto-detects the exact inner bezel opening `(cx, cy, rIn)` and composites ONLY the 0°
 *      upright circular inner artwork disc strictly inside `rIn - 3` (feather 4px) so ZERO
 *      rotated inner art ever leaks out and ZERO unrotated art touches the metal bezel!
 */
async function buildLandscapeBack(
  srcPath: string,
  outPath: string,
  innerRadiusOverride?: number,
) {
  const portrait = await sharp(srcPath)
    .resize(768, 1152, { fit: "fill" })
    .ensureAlpha()
    .raw()
    .toBuffer();

  const det = detectPortraitMedallion(portrait);
  const cxP = det.cx;
  const cyP = det.cy;
  const innerRadius = innerRadiusOverride ?? det.rIn - 3;

  const rotated = await sharp(portrait, {
    raw: { width: 768, height: 1152, channels: 4 },
  })
    .rotate(90)
    .raw()
    .toBuffer();

  const rw = 1152;
  const rh = 768;
  // Exact 90° CW image of portrait (cxP, cyP) in 1152x768 coordinates:
  const cxR = 1152 - cyP;
  const cyR = cxP;
  const feather = 4;
  const outBuf = Buffer.from(rotated);

  // Composite the 0° upright circular inner artwork disc cleanly inside the
  // exact inner bezel groove (`innerRadius`) with a crisp 4px feather.
  for (let y = 0; y < rh; y++) {
    const dy = y - cyR;
    for (let x = 0; x < rw; x++) {
      const dx = x - cxR;
      const dist = Math.hypot(dx, dy);
      if (dist > innerRadius + feather) continue;
      const t = clamp01(1 - (dist - innerRadius) / feather);
      const smooth = t * t * (3 - 2 * t);
      const px = Math.round(cxP + dx);
      const py = Math.round(cyP + dy);
      if (px < 0 || px >= 768 || py < 0 || py >= 1152) continue;
      const rIdx = (y * rw + x) * 4;
      const pIdx = (py * 768 + px) * 4;
      outBuf[rIdx] = Math.round(
        outBuf[rIdx] * (1 - smooth) + portrait[pIdx] * smooth,
      );
      outBuf[rIdx + 1] = Math.round(
        outBuf[rIdx + 1] * (1 - smooth) + portrait[pIdx + 1] * smooth,
      );
      outBuf[rIdx + 2] = Math.round(
        outBuf[rIdx + 2] * (1 - smooth) + portrait[pIdx + 2] * smooth,
      );
    }
  }

  await sharp(outBuf, { raw: { width: rw, height: rh, channels: 4 } })
    .resize(W, H, { fit: "fill" })
    .webp({ quality: 75, effort: 6 })
    .toFile(outPath);

  const bytes = (await stat(outPath)).size;
  if (bytes > 500 * 1024) throw Error(`${outPath} exceeds 500 KiB (${bytes})`);
  console.log(`${outPath}: ${W}x${H} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

/**
 * Composes a 1024x576 (16:9) widescreen tabletop surface from a 2:3 portrait tabletop.
 */
async function buildLandscapeTable(srcPath: string, outPath: string) {
  await sharp(srcPath)
    .rotate(90)
    .resize(1024, 576, { fit: "fill" })
    .webp({ quality: 74, effort: 6 })
    .toFile(outPath);
  const bytes = (await stat(outPath)).size;
  if (bytes > 500 * 1024) throw Error(`${outPath} exceeds 500 KiB (${bytes})`);
  console.log(`${outPath}: 1024x576 — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

await mkdir("src/presentation/art/landscape", { recursive: true });
await mkdir("public/art/landscape/tables", { recursive: true });

let totalFronts = 0;
const fronts: [string, string][] = [
  [
    "src/presentation/art/ornate-teal-frame.webp",
    "src/presentation/art/landscape/ornate-teal-frame.webp",
  ],
  [
    "src/presentation/art/speakeasy-front.webp",
    "src/presentation/art/landscape/speakeasy-front.webp",
  ],
  [
    "src/presentation/art/vip-front.webp",
    "src/presentation/art/landscape/vip-front.webp",
  ],
  [
    "src/presentation/art/cabin-front.webp",
    "src/presentation/art/landscape/cabin-front.webp",
  ],
  [
    "src/presentation/art/observatory-front.webp",
    "src/presentation/art/landscape/observatory-front.webp",
  ],
  [
    "src/presentation/art/spring-front.webp",
    "src/presentation/art/landscape/spring-front.webp",
  ],
  [
    "src/presentation/art/summer-front.webp",
    "src/presentation/art/landscape/summer-front.webp",
  ],
  [
    "src/presentation/art/autumn-front.webp",
    "src/presentation/art/landscape/autumn-front.webp",
  ],
  [
    "src/presentation/art/winter-front.webp",
    "src/presentation/art/landscape/winter-front.webp",
  ],
  [
    "src/presentation/art/dealer-front.webp",
    "src/presentation/art/landscape/dealer-front.webp",
  ],
  [
    "src/presentation/art/last-call-front.webp",
    "src/presentation/art/landscape/last-call-front.webp",
  ],
  [
    "src/presentation/art/quest-front.webp",
    "src/presentation/art/landscape/quest-front.webp",
  ],
  [
    "src/presentation/art/quest-heroic-front.webp",
    "src/presentation/art/landscape/quest-heroic-front.webp",
  ],
  [
    "src/presentation/art/lair-fire.webp",
    "src/presentation/art/landscape/lair-fire.webp",
  ],
  [
    "src/presentation/art/lair-frost.webp",
    "src/presentation/art/landscape/lair-frost.webp",
  ],
  [
    "src/presentation/art/lair-tide.webp",
    "src/presentation/art/landscape/lair-tide.webp",
  ],
  [
    "src/presentation/art/league-front.webp",
    "src/presentation/art/landscape/league-front.webp",
  ],
  [
    "src/presentation/art/arcane-sanctum-front.webp",
    "src/presentation/art/landscape/arcane-sanctum-front.webp",
  ],
  [
    "src/presentation/art/gilded-crusade-front.webp",
    "src/presentation/art/landscape/gilded-crusade-front.webp",
  ],
  [
    "src/presentation/art/championship-gold-front.webp",
    "src/presentation/art/landscape/championship-gold-front.webp",
  ],
  [
    "src/presentation/art/shadow-syndicate-front.webp",
    "src/presentation/art/landscape/shadow-syndicate-front.webp",
  ],
  [
    "src/presentation/art/league-relic-frame.webp",
    "src/presentation/art/landscape/league-relic-frame.webp",
  ],
];

for (const [src, out] of fronts) {
  totalFronts += await buildLandscapeFront(src, out);
}

const maskBytes = await buildLandscapeEnamelMask(
  "src/presentation/art/landscape/ornate-teal-frame.webp",
  "src/presentation/art/landscape/title-enamel.webp",
);

// Exact centered medallion coordinates (384, 576) & inner opening radii (inside the hammered metal ring & rivets)
let totalBacks = 0;
const backs: [string, string, number, number, number][] = [
  ["public/art/card-back.webp", "public/art/landscape/card-back.webp", 384, 576, 206],
  [
    "public/art/card-back-speakeasy.webp",
    "public/art/landscape/card-back-speakeasy.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-vip.webp",
    "public/art/landscape/card-back-vip.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-cabin.webp",
    "public/art/landscape/card-back-cabin.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-observatory.webp",
    "public/art/landscape/card-back-observatory.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-spring.webp",
    "public/art/landscape/card-back-spring.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-summer.webp",
    "public/art/landscape/card-back-summer.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-autumn.webp",
    "public/art/landscape/card-back-autumn.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-winter.webp",
    "public/art/landscape/card-back-winter.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-quest.webp",
    "public/art/landscape/card-back-quest.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-quest-heroic.webp",
    "public/art/landscape/card-back-quest-heroic.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-arcane-sanctum.webp",
    "public/art/landscape/card-back-arcane-sanctum.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-gilded-crusade.webp",
    "public/art/landscape/card-back-gilded-crusade.webp",
    384,
    576,
    160,
  ],
  [
    "public/art/card-back-league.webp",
    "public/art/landscape/card-back-league.webp",
    384,
    576,
    206,
  ],
  [
    "public/art/card-back-championship-gold.webp",
    "public/art/landscape/card-back-championship-gold.webp",
    384,
    574,
    172,
  ],
  [
    "public/art/card-back-shadow-syndicate.webp",
    "public/art/landscape/card-back-shadow-syndicate.webp",
    386,
    576,
    176,
  ],
];

for (const [src, out, , , rOverride] of backs) {
  totalBacks += await buildLandscapeBack(
    src,
    out,
    src.includes("gilded-crusade") ? rOverride : undefined,
  );
}

// Note: Night Theme 16:9 tabletops (`table-{speakeasy,vip,cabin,observatory}.webp`)
// are synthesized directly at 1024x576 by `scripts/art-synth/night-tables.ts`.
let totalTables = 0;
const tables: [string, string][] = [
  ["public/art/table.webp", "public/art/landscape/table.webp"],
  ["public/art/table-quest.webp", "public/art/landscape/table-quest.webp"],
  ["public/art/table-league.webp", "public/art/landscape/table-league.webp"],
  ["public/art/tables/biome-forest.webp", "public/art/landscape/tables/biome-forest.webp"],
  ["public/art/tables/biome-mines.webp", "public/art/landscape/tables/biome-mines.webp"],
  ["public/art/tables/biome-crypt.webp", "public/art/landscape/tables/biome-crypt.webp"],
  ["public/art/tables/biome-tower.webp", "public/art/landscape/tables/biome-tower.webp"],
  ["public/art/tables/biome-frost.webp", "public/art/landscape/tables/biome-frost.webp"],
  ["public/art/tables/biome-fire.webp", "public/art/landscape/tables/biome-fire.webp"],
  ["public/art/tables/biome-coast.webp", "public/art/landscape/tables/biome-coast.webp"],
  ["public/art/tables/league-route.webp", "public/art/landscape/tables/league-route.webp"],
  ["public/art/tables/league-champion.webp", "public/art/landscape/tables/league-champion.webp"],
];

for (const [src, out] of tables) {
  totalTables += await buildLandscapeTable(src, out);
}

const total = totalFronts + maskBytes + totalBacks + totalTables;
console.log(
  `\nLandscape pipeline complete: fronts ${(totalFronts / 1024).toFixed(1)} KiB, mask ${(maskBytes / 1024).toFixed(1)} KiB, backs ${(totalBacks / 1024).toFixed(1)} KiB, tables ${(totalTables / 1024).toFixed(1)} KiB (total ${(total / 1024).toFixed(1)} KiB).`,
);
