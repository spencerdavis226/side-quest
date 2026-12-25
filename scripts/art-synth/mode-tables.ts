/**
 * Renders the bespoke mode-exclusive tabletops for The Quest (Arcane Sanctum,
 * Gilded Crusade) and Pokémon League (Championship Gold, Shadow Syndicate) in
 * both Portrait (768x1152) and 16:9 AirPlay Landscape (1024x576) using the
 * shared WebGL2 + Canvas2D painterly studio.
 *
 * Run with: npx tsx scripts/art-synth/mode-tables.ts
 */
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { withSynthBrowser } from "./browser";
import { renderTabletop, type TabletopStyle } from "./tabletop";

export const QUEST_MODE_TABLE_STYLES: TabletopStyle[] = [
  {
    id: "arcane-sanctum",
    material: "custom",
    customBase: "slate",
    ornament: "observatory-astrolabe",
    seed: 218.5,
    centerBase: [0.075, 0.045, 0.145], // deep wizard-tower indigo-violet flagstones
    centerHighlight: [0.165, 0.095, 0.285],
    railBase: [0.06, 0.038, 0.105], // obsidian-violet carved stone rim
    railAccent: [0.22, 0.14, 0.34],
    rimGlowColor: [0.76, 0.48, 1.0], // luminous arcane amethyst rune rim light
    rimGlowStrength: 0.48,
    metalHi: "#ffe6a8",
    metalMid: "#d4a84e",
    metalLo: "#6a4c18",
    metalAccent: "#b57aff",
  },
  {
    id: "gilded-crusade",
    material: "custom",
    customBase: "velvet",
    ornament: "vip-filigree",
    seed: 244.3,
    centerBase: [0.165, 0.038, 0.045], // cathedral heraldic crimson velvet & marble
    centerHighlight: [0.31, 0.075, 0.088],
    railBase: [0.125, 0.065, 0.025], // cathedral walnut & sunlit gold rail
    railAccent: [0.36, 0.24, 0.09],
    rimGlowColor: [1.0, 0.82, 0.38], // warm stained-glass golden sunlight rim
    rimGlowStrength: 0.5,
    metalHi: "#fff0b2",
    metalMid: "#e2b24c",
    metalLo: "#7a5214",
    metalAccent: "#d93848",
  },
];

export async function generateModeTables(
  styles: TabletopStyle[] = QUEST_MODE_TABLE_STYLES,
): Promise<number> {
  let total = 0;
  await withSynthBrowser(async (ctx) => {
    for (const style of styles) {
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
    `Mode tabletops complete: ${(total / 1024).toFixed(1)} KiB across ${styles.length * 2} files.`,
  );
  return total;
}

if (resolve(fileURLToPath(import.meta.url)) === resolve(process.argv[1] ?? "")) {
  await generateModeTables();
}
