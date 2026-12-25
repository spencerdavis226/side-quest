/**
 * Renders the 4 lush Night Theme tabletops in both Portrait (768x1152) and
 * 16:9 AirPlay Landscape (1024x576) using the shared WebGL2 + Canvas2D studio.
 *
 * Run with: npx tsx scripts/art-synth/night-tables.ts
 */
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { withSynthBrowser } from "./browser";
import { renderTabletop, type TabletopStyle } from "./tabletop";

export const NIGHT_TABLE_STYLES: TabletopStyle[] = [
  {
    id: "speakeasy",
    material: "speakeasy",
    ornament: "speakeasy-deco",
    seed: 17.3,
    centerBase: [0.18, 0.035, 0.055], // deep oxblood-burgundy velvet
    centerHighlight: [0.34, 0.065, 0.10],
    railBase: [0.14, 0.048, 0.025], // dark lacquered mahogany
    railAccent: [0.30, 0.11, 0.055],
    rimGlowColor: [0.85, 0.56, 0.22], // warm amber grazing rim glow
    rimGlowStrength: 0.42,
    metalHi: "#f3cf86",
    metalMid: "#c99242",
    metalLo: "#6a4518",
  },
  {
    id: "vip",
    material: "vip",
    ornament: "vip-filigree",
    seed: 42.9,
    centerBase: [0.14, 0.055, 0.20], // crushed royal amethyst velvet
    centerHighlight: [0.27, 0.11, 0.36],
    railBase: [0.065, 0.055, 0.085], // black-veined dark marble
    railAccent: [0.24, 0.19, 0.28],
    rimGlowColor: [0.92, 0.78, 0.44], // warm champagne-gold edge highlights
    rimGlowStrength: 0.44,
    metalHi: "#f6e0a2",
    metalMid: "#d4af5e",
    metalLo: "#6f5322",
    metalAccent: "#6c2a8c",
  },
  {
    id: "cabin",
    material: "cabin",
    ornament: "cabin-lodge",
    seed: 68.1,
    centerBase: [0.13, 0.075, 0.045], // hand-hewn lodge cedar planks
    centerHighlight: [0.26, 0.145, 0.082],
    railBase: [0.09, 0.048, 0.026],
    railAccent: [0.31, 0.16, 0.078],
    rimGlowColor: [0.95, 0.52, 0.20], // subtle hearthside amber rim glow
    rimGlowStrength: 0.48,
    metalHi: "#efb184",
    metalMid: "#b86438",
    metalLo: "#562712",
  },
  {
    id: "observatory",
    material: "observatory",
    ornament: "observatory-astrolabe",
    seed: 93.4,
    centerBase: [0.045, 0.065, 0.15], // obsidian-indigo midnight-slate
    centerHighlight: [0.10, 0.14, 0.28],
    railBase: [0.035, 0.05, 0.11],
    railAccent: [0.14, 0.18, 0.34],
    rimGlowColor: [0.62, 0.74, 0.96], // cool starlit slate edge glow
    rimGlowStrength: 0.34,
    metalHi: "#dde6f4",
    metalMid: "#94a4be",
    metalLo: "#445066",
    metalAccent: "#d6b468",
  },
];

export async function generateNightTables(): Promise<number> {
  let total = 0;
  await withSynthBrowser(async (ctx) => {
    for (const style of NIGHT_TABLE_STYLES) {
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
    `Night Theme tabletops complete: ${(total / 1024).toFixed(1)} KiB across ${NIGHT_TABLE_STYLES.length * 2} files.`,
  );
  return total;
}

if (resolve(process.argv[1]) === resolve(fileURLToPath(import.meta.url))) {
  generateNightTables().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
