/**
 * Phase 9 — Living Biome Tabletops for The Quest & Pokémon League Progression.
 *
 * Produces 9 quiet-center painted tabletop surfaces in `public/art/tables/` so
 * stepping into a new region, inn, route, or championship stage physically
 * transforms the tabletop while preserving effortless 5-foot card contrast.
 *
 * Run with: npx tsx scripts/phase9-art.ts
 */
import sharp, { type Blend } from "sharp";
import { mkdir, stat } from "node:fs/promises";

await mkdir("public/art/tables", { recursive: true });

const W = 768;
const H = 1152;

function rimGlowSvg(
  rimColor: string,
  accentColor: string,
  centerDark = "#090a0c",
  rimAlpha = 0.42,
  extra = "",
) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="centerQuiet" cx="50%" cy="50%" r="60%">
        <stop offset="0%" stop-color="${centerDark}" stop-opacity="0.62"/>
        <stop offset="56%" stop-color="${centerDark}" stop-opacity="0.28"/>
        <stop offset="100%" stop-color="${centerDark}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="rimTop" cx="50%" cy="0%" r="68%">
        <stop offset="0%" stop-color="${rimColor}" stop-opacity="${rimAlpha}"/>
        <stop offset="58%" stop-color="${accentColor}" stop-opacity="${(rimAlpha * 0.35).toFixed(2)}"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="rimBot" cx="50%" cy="100%" r="66%">
        <stop offset="0%" stop-color="${accentColor}" stop-opacity="${(rimAlpha * 0.9).toFixed(2)}"/>
        <stop offset="56%" stop-color="${rimColor}" stop-opacity="${(rimAlpha * 0.3).toFixed(2)}"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#centerQuiet)"/>
    <rect width="${W}" height="${H}" fill="url(#rimTop)"/>
    <rect width="${W}" height="${H}" fill="url(#rimBot)"/>
    ${extra}
  </svg>`;
}

const ARCANE_RINGS = `
  <g fill="none" stroke="#b8a8ff" stroke-opacity="0.24" stroke-linecap="round">
    <circle cx="384" cy="576" r="465" stroke-width="1.6" stroke-dasharray="12 18"/>
    <circle cx="384" cy="576" r="525" stroke-width="2" stroke="#d8c0ff" stroke-opacity="0.2"/>
    <circle cx="384" cy="576" r="575" stroke-width="1.2" stroke-dasharray="4 14"/>
  </g>`;

const CHAMPION_ARENA_RINGS = `
  <g fill="none" stroke="#f5d47a" stroke-opacity="0.28" stroke-linecap="round">
    <circle cx="384" cy="576" r="455" stroke-width="2.2"/>
    <circle cx="384" cy="576" r="505" stroke-width="1.4" stroke-dasharray="16 14"/>
    <circle cx="384" cy="576" r="555" stroke-width="1.8" stroke="#ffeab0" stroke-opacity="0.22"/>
  </g>`;

async function buildTable(
  src: string,
  out: string,
  options: {
    modulate?: { brightness?: number; saturation?: number; hue?: number };
    tint?: { r: number; g: number; b: number };
    overlays: Array<{ svg: string; blend?: Blend }>;
  },
) {
  let pipe = sharp(src).resize(W, H, { fit: "fill" });
  if (options.modulate) pipe = pipe.modulate(options.modulate);
  if (options.tint) pipe = pipe.tint(options.tint);
  pipe = pipe.composite(
    options.overlays.map((o) => ({
      input: Buffer.from(o.svg),
      blend: o.blend ?? "over",
    })),
  );
  await pipe.webp({ quality: 76, effort: 6 }).toFile(out);
  const bytes = (await stat(out)).size;
  if (bytes > 500 * 1024)
    throw Error(`${out} exceeds 500 KiB (${bytes} bytes)`);
  console.log(`${out}: ${W}x${H} — ${(bytes / 1024).toFixed(1)} KiB`);
  return bytes;
}

let total = 0;

// 1. Old Forest & Marsh — mossy emerald flagstones with dappled jade outer glow
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-forest.webp",
  {
    modulate: { brightness: 0.9, saturation: 1.1 },
    tint: { r: 162, g: 215, b: 158 },
    overlays: [{ svg: rimGlowSvg("#4ea844", "#86c852", "#09120a", 0.36) }],
  },
);

// 2. Goblin Mines — warm lantern-gold hewn timber & ironstone
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-mines.webp",
  {
    modulate: { brightness: 0.94, saturation: 1.25 },
    tint: { r: 235, g: 190, b: 124 },
    overlays: [{ svg: rimGlowSvg("#e8a432", "#c97a20", "#120c06", 0.4) }],
  },
);

// 3. Haunted Crypt — cold bone-slate flagstones with spectral jade edge mist
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-crypt.webp",
  {
    modulate: { brightness: 0.84, saturation: 0.72 },
    tint: { r: 168, g: 205, b: 192 },
    overlays: [{ svg: rimGlowSvg("#6ab89a", "#9cd8b8", "#070c0b", 0.34) }],
  },
);

// 4. Wizard's Tower & Hidden Room — midnight obsidian slate & arcane rings
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-tower.webp",
  {
    modulate: { brightness: 0.82, saturation: 1.15 },
    tint: { r: 146, g: 156, b: 235 },
    overlays: [
      {
        svg: rimGlowSvg("#5c68e0", "#9868e8", "#08091a", 0.4, ARCANE_RINGS),
      },
    ],
  },
);

// 5. Frozen Pass — glaciated alpine slate with crystalline frost rim
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-frost.webp",
  {
    modulate: { brightness: 0.92, saturation: 0.95 },
    tint: { r: 165, g: 218, b: 250 },
    overlays: [{ svg: rimGlowSvg("#7ec8ff", "#bfe6ff", "#07101a", 0.38) }],
  },
);

// 6. Fire Caverns & Dragon Lair — charred volcanic basalt with glowing ember edges
total += await buildTable(
  "assets/source/phase2/table-quest.jpg",
  "public/art/tables/biome-fire.webp",
  {
    modulate: { brightness: 0.8, saturation: 1.3 },
    tint: { r: 235, g: 132, b: 92 },
    overlays: [{ svg: rimGlowSvg("#ff5a1f", "#e8341c", "#140705", 0.46) }],
  },
);

// 7. Sunken Coast — weathered shipwreck planks with bioluminescent tide rim
total += await buildTable(
  "assets/source/table.png",
  "public/art/tables/biome-coast.webp",
  {
    modulate: { brightness: 0.82, saturation: 0.85 },
    tint: { r: 136, g: 212, b: 216 },
    overlays: [{ svg: rimGlowSvg("#2ec8c4", "#5ef0e0", "#061114", 0.38) }],
  },
);

// 8. Pokémon League — Routes 1-8 (sun-dappled mossy cobblestone route arena)
total += await buildTable(
  "assets/source/phase2/table-league.jpg",
  "public/art/tables/league-route.webp",
  {
    modulate: { brightness: 0.95, saturation: 1.12 },
    tint: { r: 168, g: 216, b: 184 },
    overlays: [{ svg: rimGlowSvg("#52b86e", "#a8dc7a", "#091410", 0.34) }],
  },
);

// 9. Pokémon League — Victory Road / Legendary / Elite Four / Champion
total += await buildTable(
  "assets/source/phase2/table-league.jpg",
  "public/art/tables/league-champion.webp",
  {
    modulate: { brightness: 0.92, saturation: 1.25 },
    tint: { r: 242, g: 204, b: 132 },
    overlays: [
      {
        svg: rimGlowSvg(
          "#f2c44c",
          "#c84848",
          "#100d14",
          0.42,
          CHAMPION_ARENA_RINGS,
        ),
      },
    ],
  },
);

console.log(
  `Phase 9 total exported: ${(total / 1024).toFixed(1)} KiB across 9 biome tabletops.`,
);
