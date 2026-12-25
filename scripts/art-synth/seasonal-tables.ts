/**
 * Renders the 4 Seasonal Theme tabletops (Spring, Summer, Autumn, Winter) in
 * both Portrait (768x1152) and 16:9 AirPlay Landscape (1024x576) using the
 * shared WebGL2 + Canvas2D painterly studio.
 *
 * Run with: npx tsx scripts/art-synth/seasonal-tables.ts
 */
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { withSynthBrowser } from "./browser";
import { renderTabletop, type TabletopStyle } from "./tabletop";

export const SEASONAL_TABLE_STYLES: TabletopStyle[] = [
  {
    id: "spring",
    material: "custom",
    customBase: "velvet",
    ornament: "vip-filigree",
    seed: 112.7,
    centerBase: [0.065, 0.145, 0.105], // deep botanical sage-meadow
    centerHighlight: [0.135, 0.255, 0.185],
    railBase: [0.155, 0.095, 0.058], // warm honey-birch / walnut rim
    railAccent: [0.31, 0.20, 0.125],
    rimGlowColor: [0.95, 0.72, 0.78], // soft cherry-blossom morning rim light
    rimGlowStrength: 0.42,
    metalHi: "#f9deb8",
    metalMid: "#d4a168",
    metalLo: "#6f4b28",
    metalAccent: "#e49ab0",
  },
  {
    id: "summer",
    material: "custom",
    customBase: "velvet",
    ornament: "speakeasy-deco",
    seed: 138.4,
    centerBase: [0.045, 0.145, 0.195], // deep Aegean coastal turquoise
    centerHighlight: [0.095, 0.265, 0.34],
    railBase: [0.19, 0.11, 0.048], // sun-warmed golden teak
    railAccent: [0.38, 0.23, 0.105],
    rimGlowColor: [0.98, 0.78, 0.36], // warm solstice sunlight rim
    rimGlowStrength: 0.48,
    metalHi: "#ffe69e",
    metalMid: "#d9a544",
    metalLo: "#724d14",
    metalAccent: "#38a8b8",
  },
  {
    id: "autumn",
    material: "custom",
    customBase: "wood",
    ornament: "cabin-lodge",
    seed: 164.2,
    centerBase: [0.155, 0.068, 0.032], // rich harvest russet & oak
    centerHighlight: [0.285, 0.132, 0.058],
    railBase: [0.115, 0.052, 0.024], // weathered autumn oak
    railAccent: [0.32, 0.155, 0.065],
    rimGlowColor: [0.96, 0.56, 0.22], // golden harvest amber rim glow
    rimGlowStrength: 0.46,
    metalHi: "#f6c188",
    metalMid: "#c77438",
    metalLo: "#5e2d10",
  },
  {
    id: "winter",
    material: "custom",
    customBase: "slate",
    ornament: "observatory-astrolabe",
    seed: 191.9,
    centerBase: [0.045, 0.095, 0.185], // deep glacial frost-indigo slate
    centerHighlight: [0.095, 0.185, 0.32],
    railBase: [0.05, 0.075, 0.13], // frost-weathered silver slate
    railAccent: [0.18, 0.25, 0.38],
    rimGlowColor: [0.68, 0.88, 1.0], // crisp glacial ice rim glow
    rimGlowStrength: 0.42,
    metalHi: "#edf7ff",
    metalMid: "#a6c2da",
    metalLo: "#4a6178",
    metalAccent: "#8ed4ff",
  },
];

export async function generateSeasonalTables(): Promise<number> {
  let total = 0;
  await withSynthBrowser(async (ctx) => {
    for (const style of SEASONAL_TABLE_STYLES) {
      total += await renderTabletop(
        ctx,
        style,
        768,
        1152,
        `public/art/table-${style.id}.webp`,
        78,
      );
      total += await renderTabletop(
        ctx,
        style,
        1024,
        576,
        `public/art/landscape/table-${style.id}.webp`,
        78,
      );
    }
  });
  console.log(
    `Seasonal tabletops complete: ${(total / 1024).toFixed(1)} KiB across ${SEASONAL_TABLE_STYLES.length * 2} files.`,
  );
  return total;
}

if (resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  generateSeasonalTables().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
