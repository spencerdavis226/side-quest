/**
 * Generates safe-zone verification previews for candidate 2:3 card frames.
 * Composites the exact CSS title recess (x21-79%, y9.75-21.5%) and parchment
 * rules field (x12-88%, y32-87.5%) guides onto candidate frame images so
 * alignment, clearances, and contrast can be inspected visually before shipping.
 *
 * Usage: npx tsx scripts/verify-frame.ts <input.png> <output-preview.png>
 */
import sharp from "sharp";

const [input, output] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: npx tsx scripts/verify-frame.ts <input> <output>");
  process.exit(1);
}

const meta = await sharp(input).metadata();
if (!meta.width || !meta.height) throw Error(`Unreadable image: ${input}`);
const ratio = meta.width / meta.height;
console.log(
  `${input}: ${meta.width}x${meta.height} (ratio ${ratio.toFixed(4)}, target 0.6667)`,
);

const W = 768;
const H = 1152;
// Exact CSS safe regions from src/presentation/card-front.css:
// .study-title: inset: 9.75% 21% auto; height: 11.75%;
// .study-body:  inset: 32% 12% 12.5%;
const titleX = W * 0.21;
const titleY = H * 0.0975;
const titleW = W * 0.58;
const titleH = H * 0.1175;
const bodyX = W * 0.12;
const bodyY = H * 0.32;
const bodyW = W * 0.76;
const bodyH = H * 0.555;

const overlay = Buffer.from(`
<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <rect x="${titleX}" y="${titleY}" width="${titleW}" height="${titleH}"
        fill="rgba(0,255,255,0.12)" stroke="#00ffff" stroke-width="3" stroke-dasharray="10 6" />
  <text x="${W / 2}" y="${titleY + titleH * 0.64}" text-anchor="middle"
        font-family="Georgia, serif" font-weight="700" font-size="44" fill="#fff0cf">
    Stormcrown the Ash
  </text>
  <rect x="${bodyX}" y="${bodyY}" width="${bodyW}" height="${bodyH}"
        fill="rgba(0,255,128,0.08)" stroke="#00ff80" stroke-width="3" stroke-dasharray="10 6" />
  <text x="${W / 2}" y="${bodyY + bodyH * 0.45}" text-anchor="middle"
        font-family="Georgia, serif" font-size="38" fill="#372412">
    Roll d20 against the dragon.
  </text>
  <text x="${W / 2}" y="${bodyY + bodyH * 0.56}" text-anchor="middle"
        font-family="Georgia, serif" font-size="38" fill="#372412">
    Everyone drinks 3 on a miss.
  </text>
</svg>`);

await sharp(input)
  .resize(W, H, { fit: "fill" })
  .composite([{ input: overlay, top: 0, left: 0 }])
  .png()
  .toFile(output);
console.log(`Wrote safe-zone preview -> ${output}`);
