/**
 * Programmatic Card-Back Medallion Centering Audit.
 *
 * Audits all portrait (`public/art/card-back*.webp`, 768x1152) and landscape
 * (`public/art/landscape/card-back*.webp`, 960x640) card backs.
 *
 * Combines multi-radius Sobel radial ring detection with medallion-annulus
 * bilateral/quadrant symmetry scoring to locate the exact center `(cx, cy)`
 * and radius `r` of the circular medallion bezel.
 *
 * Asserts exact image dimensions, file size <= 500 KiB, and center offset
 * |cx - W/2| <= 2 and |cy - H/2| <= 2. Exits non-zero on failure.
 *
 * Run with: npx tsx scripts/audit-card-backs.ts
 */
import sharp from "sharp";
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";

const MAX_BYTES = 500 * 1024;
const MAX_OFFSET_PX = 2;

export interface RingMeasurement {
  cx: number;
  cy: number;
  dx: number;
  dy: number;
  r: number;
  sobelScore: number;
  symScore: number;
}

/**
 * Computes Sobel gradients and locates the circular medallion ring center `(cx, cy)`
 * and dominant bezel radius `r` inside `[rMin, rMax]`.
 */
export async function measureMedallionCenter(
  imgPath: string,
  rMin: number,
  rMax: number,
): Promise<{ width: number; height: number; bytes: number; m: RingMeasurement }> {
  const bytes = (await stat(imgPath)).size;
  const { data, info } = await sharp(imgPath)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const W = info.width;
  const H = info.height;
  const m = measureMedallionFromRaw(data, W, H, rMin, rMax);
  return { width: W, height: H, bytes, m };
}

export function measureMedallionFromRaw(
  rgba: Buffer,
  W: number,
  H: number,
  rMin: number,
  rMax: number,
): RingMeasurement {
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) {
    const p = i * 4;
    lum[i] = 0.299 * rgba[p] + 0.587 * rgba[p + 1] + 0.114 * rgba[p + 2];
  }

  const gx = new Float32Array(W * H);
  const gy = new Float32Array(W * H);
  for (let y = 1; y < H - 1; y++) {
    const row = y * W;
    for (let x = 1; x < W - 1; x++) {
      const idx = row + x;
      const tl = lum[idx - W - 1];
      const tc = lum[idx - W];
      const tr = lum[idx - W + 1];
      const ml = lum[idx - 1];
      const mr = lum[idx + 1];
      const bl = lum[idx + W - 1];
      const bc = lum[idx + W];
      const br = lum[idx + W + 1];
      gx[idx] = -tl + tr - 2 * ml + 2 * mr - bl + br;
      gy[idx] = -tl - 2 * tc - tr + bl + 2 * bc + br;
    }
  }

  const sampleLum = (x: number, y: number): number => {
    const x0 = Math.max(0, Math.min(W - 2, Math.floor(x)));
    const y0 = Math.max(0, Math.min(H - 2, Math.floor(y)));
    const fx = x - x0;
    const fy = y - y0;
    const i00 = y0 * W + x0;
    const a = lum[i00] * (1 - fx) + lum[i00 + 1] * fx;
    const b = lum[i00 + W] * (1 - fx) + lum[i00 + W + 1] * fx;
    return a * (1 - fy) + b * fy;
  };

  const sampleGrad = (x: number, y: number): [number, number] => {
    const x0 = Math.max(0, Math.min(W - 2, Math.floor(x)));
    const y0 = Math.max(0, Math.min(H - 2, Math.floor(y)));
    const fx = x - x0;
    const fy = y - y0;
    const i00 = y0 * W + x0;
    const rx =
      (gx[i00] * (1 - fx) + gx[i00 + 1] * fx) * (1 - fy) +
      (gx[i00 + W] * (1 - fx) + gx[i00 + W + 1] * fx) * fy;
    const ry =
      (gy[i00] * (1 - fx) + gy[i00 + 1] * fx) * (1 - fy) +
      (gy[i00 + W] * (1 - fx) + gy[i00 + W + 1] * fx) * fy;
    return [rx, ry];
  };

  // Precompute unit circle directions (96 angles)
  const ANGLES = 96;
  const cosA = new Float32Array(ANGLES);
  const sinA = new Float32Array(ANGLES);
  for (let a = 0; a < ANGLES; a++) {
    const theta = (a / ANGLES) * Math.PI * 2;
    cosA[a] = Math.cos(theta);
    sinA[a] = Math.sin(theta);
  }

  const radialScore = (cx: number, cy: number, r: number): number => {
    let sum = 0;
    for (let a = 0; a < ANGLES; a++) {
      const ca = cosA[a];
      const sa = sinA[a];
      const [rx, ry] = sampleGrad(cx + r * ca, cy + r * sa);
      // Alignment with radial normal (unsigned so bright-on-dark and dark-on-bright both contribute)
      sum += Math.abs(rx * ca + ry * sa);
    }
    return sum / ANGLES;
  };

  // Quadrant symmetry score of gradient magnitude & luminance along the bezel annulus
  // around (cx, cy) over [rCenter - 14, rCenter + 14]
  const annulusSymmetryScore = (
    cx: number,
    cy: number,
    rCenter: number,
  ): number => {
    let diffSum = 0;
    let count = 0;
    const radii = [rCenter - 12, rCenter - 4, rCenter, rCenter + 4, rCenter + 12];
    const Q_ANGLES = 18; // first quadrant (excluding exact 0/90 to sample smoothly)
    for (const r of radii) {
      for (let k = 0; k < Q_ANGLES; k++) {
        const theta = ((k + 0.5) / Q_ANGLES) * (Math.PI / 2);
        const dx = r * Math.cos(theta);
        const dy = r * Math.sin(theta);
        const l1 = sampleLum(cx + dx, cy + dy);
        const l2 = sampleLum(cx - dx, cy + dy);
        const l3 = sampleLum(cx + dx, cy - dy);
        const l4 = sampleLum(cx - dx, cy - dy);
        const mean = (l1 + l2 + l3 + l4) * 0.25;
        // Compensate gently for natural top-to-bottom lighting gradient on l1/l2 vs l3/l4
        // by scoring horizontal bilateral symmetry strongly + vertical luminance variance lightly
        const horizDiff = Math.abs(l1 - l2) + Math.abs(l3 - l4);
        const vertDiff = Math.abs((l1 + l2) * 0.5 - (l3 + l4) * 0.5);
        diffSum += horizDiff * 0.65 + vertDiff * 0.35 + 0.02 * Math.abs(l1 - mean);
        count++;
      }
    }
    // Convert mean difference (0..255) into a [0..1] similarity score
    const meanDiff = diffSum / Math.max(1, count);
    return 1 / (1 + meanDiff / 20);
  };

  const cx0 = W / 2;
  const cy0 = H / 2;

  // Stage 1: Coarse search over center offset [-55..55] step 4, radius [rMin..rMax] step 3
  let coarseCx = cx0;
  let coarseCy = cy0;
  let coarseR = (rMin + rMax) / 2;
  let coarseBest = -1;

  for (let dy = -56; dy <= 56; dy += 4) {
    for (let dx = -56; dx <= 56; dx += 4) {
      const cx = cx0 + dx;
      const cy = cy0 + dy;
      let maxR = -1;
      let maxRVal = rMin;
      let sumBand = 0;
      let nBand = 0;
      for (let r = rMin; r <= rMax; r += 3) {
        const s = radialScore(cx, cy, r);
        sumBand += s;
        nBand++;
        if (s > maxR) {
          maxR = s;
          maxRVal = r;
        }
      }
      const multiRadius = maxR * 0.72 + (sumBand / nBand) * 0.28;
      if (multiRadius > coarseBest) {
        coarseBest = multiRadius;
        coarseCx = cx;
        coarseCy = cy;
        coarseR = maxRVal;
      }
    }
  }

  // Stage 2: Medium search around coarse peak (±8px step 1, radius ±18px step 1)
  let medCx = coarseCx;
  let medCy = coarseCy;
  let medR = coarseR;
  let medBest = -1;
  const rLo = Math.max(rMin, coarseR - 18);
  const rHi = Math.min(rMax, coarseR + 18);

  for (let cy = coarseCy - 8; cy <= coarseCy + 8; cy += 1) {
    for (let cx = coarseCx - 8; cx <= coarseCx + 8; cx += 1) {
      let bestLocal = -1;
      let bestLocalR = coarseR;
      for (let r = rLo; r <= rHi; r += 1) {
        const s = radialScore(cx, cy, r);
        if (s > bestLocal) {
          bestLocal = s;
          bestLocalR = r;
        }
      }
      const sym = annulusSymmetryScore(cx, cy, bestLocalR);
      const combined = bestLocal * (0.78 + 0.22 * sym);
      if (combined > medBest) {
        medBest = combined;
        medCx = cx;
        medCy = cy;
        medR = bestLocalR;
      }
    }
  }

  // Stage 3: Sub-pixel refinement (±2px step 0.25, radius ±3px step 0.5)
  let bestCx = medCx;
  let bestCy = medCy;
  let bestR = medR;
  let bestSobel = 0;
  let bestSym = 0;
  let bestCombined = -1;

  for (let cy = medCy - 2; cy <= medCy + 2; cy += 0.25) {
    for (let cx = medCx - 2; cx <= medCx + 2; cx += 0.25) {
      let localSobel = -1;
      let localR = medR;
      for (
        let r = Math.max(rMin, medR - 3);
        r <= Math.min(rMax, medR + 3);
        r += 0.5
      ) {
        const s = radialScore(cx, cy, r);
        if (s > localSobel) {
          localSobel = s;
          localR = r;
        }
      }
      const sym = annulusSymmetryScore(cx, cy, localR);
      const combined = localSobel * (0.78 + 0.22 * sym);
      if (combined > bestCombined) {
        bestCombined = combined;
        bestCx = cx;
        bestCy = cy;
        bestR = localR;
        bestSobel = localSobel;
        bestSym = sym;
      }
    }
  }

  return {
    cx: bestCx,
    cy: bestCy,
    dx: bestCx - cx0,
    dy: bestCy - cy0,
    r: bestR,
    sobelScore: bestSobel,
    symScore: bestSym,
  };
}

async function main() {
  const portraitDir = "public/art";
  const landscapeDir = "public/art/landscape";

  const portraitFiles = (await readdir(portraitDir))
    .filter((f) => /^card-back.*\.webp$/.test(f))
    .sort()
    .map((f) => join(portraitDir, f));

  const landscapeFiles = (await readdir(landscapeDir))
    .filter((f) => /^card-back.*\.webp$/.test(f))
    .sort()
    .map((f) => join(landscapeDir, f));

  if (portraitFiles.length === 0 || landscapeFiles.length === 0) {
    throw Error("No card-back*.webp files found to audit.");
  }

  let failures = 0;

  interface Row {
    file: string;
    dim: string;
    kib: string;
    cx: string;
    cy: string;
    dx: string;
    dy: string;
    r: string;
    status: string;
  }

  const rows: Row[] = [];

  for (const file of portraitFiles) {
    const res = await measureMedallionCenter(file, 150, 240);
    const dimOk = res.width === 768 && res.height === 1152;
    const sizeOk = res.bytes <= MAX_BYTES;
    const centerOk =
      Math.abs(res.m.dx) <= MAX_OFFSET_PX &&
      Math.abs(res.m.dy) <= MAX_OFFSET_PX;
    const ok = dimOk && sizeOk && centerOk;
    if (!ok) failures++;
    rows.push({
      file,
      dim: `${res.width}x${res.height}`,
      kib: (res.bytes / 1024).toFixed(1),
      cx: res.m.cx.toFixed(2),
      cy: res.m.cy.toFixed(2),
      dx: (res.m.dx >= 0 ? "+" : "") + res.m.dx.toFixed(2),
      dy: (res.m.dy >= 0 ? "+" : "") + res.m.dy.toFixed(2),
      r: res.m.r.toFixed(1),
      status: ok
        ? "PASS"
        : [
            !dimOk ? `DIM(${res.width}x${res.height})` : "",
            !sizeOk ? `SIZE(${(res.bytes / 1024).toFixed(1)}K)` : "",
            !centerOk ? "OFF-CENTER" : "",
          ]
            .filter(Boolean)
            .join(","),
    });
  }

  for (const file of landscapeFiles) {
    const res = await measureMedallionCenter(file, 120, 200);
    const dimOk = res.width === 960 && res.height === 640;
    const sizeOk = res.bytes <= MAX_BYTES;
    const centerOk =
      Math.abs(res.m.dx) <= MAX_OFFSET_PX &&
      Math.abs(res.m.dy) <= MAX_OFFSET_PX;
    const ok = dimOk && sizeOk && centerOk;
    if (!ok) failures++;
    rows.push({
      file,
      dim: `${res.width}x${res.height}`,
      kib: (res.bytes / 1024).toFixed(1),
      cx: res.m.cx.toFixed(2),
      cy: res.m.cy.toFixed(2),
      dx: (res.m.dx >= 0 ? "+" : "") + res.m.dx.toFixed(2),
      dy: (res.m.dy >= 0 ? "+" : "") + res.m.dy.toFixed(2),
      r: res.m.r.toFixed(1),
      status: ok
        ? "PASS"
        : [
            !dimOk ? `DIM(${res.width}x${res.height})` : "",
            !sizeOk ? `SIZE(${(res.bytes / 1024).toFixed(1)}K)` : "",
            !centerOk ? "OFF-CENTER" : "",
          ]
            .filter(Boolean)
            .join(","),
    });
  }

  console.log(
    "File                                         | Dim      | KiB   |     cx |     cy |     dx |     dy |     r | Status",
  );
  console.log(
    "---------------------------------------------+----------+-------+--------+--------+--------+--------+-------+-------",
  );
  for (const row of rows) {
    console.log(
      `${row.file.padEnd(44)} | ${row.dim.padEnd(8)} | ${row.kib.padStart(5)} | ${row.cx.padStart(6)} | ${row.cy.padStart(6)} | ${row.dx.padStart(6)} | ${row.dy.padStart(6)} | ${row.r.padStart(5)} | ${row.status}`,
    );
  }

  if (failures > 0) {
    console.error(`\nAudit FAILED: ${failures} of ${rows.length} card backs failed.`);
    process.exit(1);
  }
  console.log(`\nAudit PASSED: all ${rows.length} card backs centered within ±${MAX_OFFSET_PX}px and <= 500 KiB.`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
