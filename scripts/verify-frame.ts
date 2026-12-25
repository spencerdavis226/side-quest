/**
 * Generates safe-zone verification previews and programmatically verifies the
 * untouched `#f4dfb4`-range parchment reading field for 2:3 portrait (768x1152)
 * and 3:2 landscape (960x640, `--landscape`) card fronts.
 *
 * Composites the exact CSS title recess and parchment `.study-body` guides
 * onto candidate frame images, and fails non-zero if dark border/ornament
 * bleeds inside the safe reading field or parchment luminance/variance drifts.
 *
 * Usage:
 *   npx tsx scripts/verify-frame.ts <input> <output-preview.png> [--landscape]
 */
import sharp from "sharp";
import { mkdir } from "node:fs/promises";
import { dirname } from "node:path";

const args = process.argv.slice(2);
const landscape = args.includes("--landscape");
const positional = args.filter((a) => !a.startsWith("--"));
const [input, output] = positional;

if (!input || !output) {
  console.error(
    "Usage: npx tsx scripts/verify-frame.ts <input> <output-preview.png> [--landscape]",
  );
  process.exit(1);
}

const W = landscape ? 960 : 768;
const H = landscape ? 640 : 1152;
const targetRatio = W / H;

const meta = await sharp(input).metadata();
if (!meta.width || !meta.height) throw Error(`Unreadable image: ${input}`);
const ratio = meta.width / meta.height;
console.log(
  `${input}: ${meta.width}x${meta.height} (ratio ${ratio.toFixed(4)}, target ${targetRatio.toFixed(4)})`,
);
if (meta.width !== W || meta.height !== H) {
  throw Error(
    `Expected exact ${W}x${H} dimensions for ${landscape ? "landscape" : "portrait"} frame, got ${meta.width}x${meta.height}`,
  );
}

// Exact CSS safe regions:
// Portrait (`src/presentation/card-front.css`):
//   .study-title: inset: 9.75% 21% auto; height: 11.75%;
//   .study-body:  inset: 32% 12% 12.5%;
// Landscape (`src/presentation/landscape.css`):
//   .study-title: inset: 8.2% 13.5% auto; height: 14.5%;
//   .study-body:  inset: 29.8% 8.2% 10.5%;
const titleX = W * (landscape ? 0.135 : 0.21);
const titleY = H * (landscape ? 0.082 : 0.0975);
const titleW = W * (landscape ? 0.73 : 0.58);
const titleH = H * (landscape ? 0.145 : 0.1175);

const bodyX = W * (landscape ? 0.082 : 0.12);
const bodyY = H * (landscape ? 0.298 : 0.32);
const bodyW = W * (landscape ? 0.836 : 0.76);
const bodyH = H * (landscape ? 0.597 : 0.555);

// Programmatic parchment interior check inside `.study-body`
const { data } = await sharp(input)
  .ensureAlpha()
  .raw()
  .toBuffer({ resolveWithObject: true });

let sumL = 0;
let sumL2 = 0;
let sumR = 0;
let sumG = 0;
let sumB = 0;
let minL = 255;
let darkCount = 0;
let n = 0;

const xStart = Math.round(bodyX);
const xEnd = Math.round(bodyX + bodyW);
const yStart = Math.round(bodyY);
const yEnd = Math.round(bodyY + bodyH);

for (let y = yStart; y < yEnd; y++) {
  for (let x = xStart; x < xEnd; x++) {
    const i = (y * W + x) * 4;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const l = 0.299 * r + 0.587 * g + 0.114 * b;
    sumL += l;
    sumL2 += l * l;
    sumR += r;
    sumG += g;
    sumB += b;
    if (l < minL) minL = l;
    if (l < 142) darkCount++;
    n++;
  }
}

const meanL = sumL / n;
const stdL = Math.sqrt(Math.max(0, sumL2 / n - meanL * meanL));
const meanR = sumR / n;
const meanG = sumG / n;
const meanB = sumB / n;
const darkRatio = darkCount / n;

console.log(
  `Parchment interior (.study-body): meanLum=${meanL.toFixed(1)}, std=${stdL.toFixed(1)}, minLum=${minL.toFixed(0)}, dark(<142)=${(darkRatio * 100).toFixed(2)}%, rgb=(${meanR.toFixed(0)},${meanG.toFixed(0)},${meanB.toFixed(0)})`,
);

const problems: string[] = [];
if (meanL < 195 || meanL > 245) {
  problems.push(`mean luminance ${meanL.toFixed(1)} outside [195, 245]`);
}
if (stdL > 18) {
  problems.push(`luminance std ${stdL.toFixed(1)} exceeds 18 (noisy/obstructed field)`);
}
if (darkRatio > 0.005) {
  problems.push(
    `${(darkRatio * 100).toFixed(2)}% dark pixels (<142 lum) inside .study-body (border/ornament bleed)`,
  );
}
if (!(meanR > meanG - 2 && meanG > meanB + 12)) {
  problems.push(
    `RGB (${meanR.toFixed(0)},${meanG.toFixed(0)},${meanB.toFixed(0)}) is not warm #f4dfb4-range parchment`,
  );
}

const titleFontSize = landscape ? 34 : 44;
const bodyFontSize = landscape ? 30 : 38;

const overlay = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect x="${titleX}" y="${titleY}" width="${titleW}" height="${titleH}"
        fill="rgba(0,255,255,0.12)" stroke="#00ffff" stroke-width="3" stroke-dasharray="10 6" />
  <text x="${W / 2}" y="${titleY + titleH * 0.66}" text-anchor="middle"
        font-family="Georgia, serif" font-weight="700" font-size="${titleFontSize}" fill="#fff0cf">
    Stormcrown the Ash
  </text>
  <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}"
        fill="rgba(0,255,128,0.08)" stroke="#00ff80" stroke-width="3" stroke-dasharray="10 6" />
  <text x="${W / 2}" y="${bodyY + bodyH * 0.44}" text-anchor="middle"
        font-family="Georgia, serif" font-size="${bodyFontSize}" fill="#372412">
    Roll d20 against the dragon.
  </text>
  <text x="${W / 2}" y="${bodyY + bodyH * 0.56}" text-anchor="middle"
        font-family="Georgia, serif" font-size="${bodyFontSize}" fill="#372412">
    Everyone drinks 3 on a miss.
  </text>
</svg>`);

await mkdir(dirname(output), { recursive: true });
await sharp(input)
  .resize(W, H, { fit: "fill" })
  .composite([{ input: overlay, top: 0, left: 0 }])
  .png()
  .toFile(output);
console.log(`Wrote safe-zone preview -> ${output}`);

if (problems.length > 0) {
  throw Error(`Safe-zone verification FAILED for ${input}: ${problems.join("; ")}`);
}
