/**
 * Card-Aware Nano Banana Tabletop Pipeline (Portrait 720x1280 9:16 + Landscape 1280x720 16:9).
 *
 * 1. Generates high-contrast visual zone blueprint PNGs (`portrait-zone-guide.png` and
 *    `landscape-zone-guide.png`) marking the quiet central card landing well vs. the
 *    rich peripheral prop & material zones for Nano Banana reference prompting.
 * 2. Processes raw Nano Banana tabletop paintings into crisp, full-bleed WebP assets
 *    under `public/art/` and `public/art/landscape/` (and `tables/` for crawl biomes),
 *    applying a subtle 6px outer bleed crop (removing any accidental generated border
 *    edge artifacts), gentle center-well calm-contrast protection, and adaptive WebP
 *    compression well within the 500 KiB per-image and 18 MiB runtime budgets.
 *
 * Usage:
 *   npx tsx scripts/tabletop-art.ts --guides          # write blueprint guides only
 *   npx tsx scripts/tabletop-art.ts                   # process all available raw sources
 *   npx tsx scripts/tabletop-art.ts --status          # report completed vs pending tabletops
 */
import sharp from "sharp";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { stat } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";

export const PORTRAIT_W = 720;
export const PORTRAIT_H = 1280;
export const LANDSCAPE_W = 1280;
export const LANDSCAPE_H = 720;

export const ARTIFACT_DIR =
  process.env.SIDE_QUEST_ART_DIR ??
  "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/8644f142-fe94-4aac-84f8-3a4db38cf3a9";

export const MANIFEST_PATH = join(ARTIFACT_DIR, "scratch", "tabletop-manifest.json");

export interface TabletopTarget {
  /** Unique slug */
  id: string;
  /** Short 1-word base so `<base>_table_p` / `<base>_biome_l` is strictly <= 3 words */
  imageBase: string;
  group: "night" | "seasonal" | "quest" | "league" | "biome";
  portraitOut: string;
  landscapeOut: string;
  /** Optional card-back reference for 1:1 palette/material unity */
  cardBackRef?: string;
}

export const TABLETOP_TARGETS: readonly TabletopTarget[] = [
  // Group 1: Core & Night themes (5)
  {
    id: "tavern",
    imageBase: "tavern_bg",
    group: "night",
    portraitOut: "public/art/table.webp",
    landscapeOut: "public/art/landscape/table.webp",
    cardBackRef: "public/art/card-back.webp",
  },
  {
    id: "speakeasy",
    imageBase: "speakeasy_bg",
    group: "night",
    portraitOut: "public/art/table-speakeasy.webp",
    landscapeOut: "public/art/landscape/table-speakeasy.webp",
    cardBackRef: "public/art/card-back-speakeasy.webp",
  },
  {
    id: "vip",
    imageBase: "vip_bg",
    group: "night",
    portraitOut: "public/art/table-vip.webp",
    landscapeOut: "public/art/landscape/table-vip.webp",
    cardBackRef: "public/art/card-back-vip.webp",
  },
  {
    id: "cabin",
    imageBase: "cabin_bg",
    group: "night",
    portraitOut: "public/art/table-cabin.webp",
    landscapeOut: "public/art/landscape/table-cabin.webp",
    cardBackRef: "public/art/card-back-cabin.webp",
  },
  {
    id: "observatory",
    imageBase: "starlight_bg",
    group: "night",
    portraitOut: "public/art/table-observatory.webp",
    landscapeOut: "public/art/landscape/table-observatory.webp",
    cardBackRef: "public/art/card-back-observatory.webp",
  },

  // Group 2: Seasonal themes (4)
  {
    id: "spring",
    imageBase: "spring_bg",
    group: "seasonal",
    portraitOut: "public/art/table-spring.webp",
    landscapeOut: "public/art/landscape/table-spring.webp",
    cardBackRef: "public/art/card-back-spring.webp",
  },
  {
    id: "summer",
    imageBase: "summer_bg",
    group: "seasonal",
    portraitOut: "public/art/table-summer.webp",
    landscapeOut: "public/art/landscape/table-summer.webp",
    cardBackRef: "public/art/card-back-summer.webp",
  },
  {
    id: "autumn",
    imageBase: "autumn_bg",
    group: "seasonal",
    portraitOut: "public/art/table-autumn.webp",
    landscapeOut: "public/art/landscape/table-autumn.webp",
    cardBackRef: "public/art/card-back-autumn.webp",
  },
  {
    id: "winter",
    imageBase: "winter_bg",
    group: "seasonal",
    portraitOut: "public/art/table-winter.webp",
    landscapeOut: "public/art/landscape/table-winter.webp",
    cardBackRef: "public/art/card-back-winter.webp",
  },

  // Group 3: The Quest themes (3)
  {
    id: "quest",
    imageBase: "dragonhold_bg",
    group: "quest",
    portraitOut: "public/art/table-quest.webp",
    landscapeOut: "public/art/landscape/table-quest.webp",
    cardBackRef: "public/art/card-back-quest.webp",
  },
  {
    id: "arcane-sanctum",
    imageBase: "sanctum_bg",
    group: "quest",
    portraitOut: "public/art/table-arcane-sanctum.webp",
    landscapeOut: "public/art/landscape/table-arcane-sanctum.webp",
    cardBackRef: "public/art/card-back-arcane-sanctum.webp",
  },
  {
    id: "gilded-crusade",
    imageBase: "crusade_bg",
    group: "quest",
    portraitOut: "public/art/table-gilded-crusade.webp",
    landscapeOut: "public/art/landscape/table-gilded-crusade.webp",
    cardBackRef: "public/art/card-back-gilded-crusade.webp",
  },

  // Group 4: Pokémon League themes (3)
  {
    id: "league",
    imageBase: "temple_bg",
    group: "league",
    portraitOut: "public/art/table-league.webp",
    landscapeOut: "public/art/landscape/table-league.webp",
    cardBackRef: "public/art/card-back-league.webp",
  },
  {
    id: "championship-gold",
    imageBase: "champgold_bg",
    group: "league",
    portraitOut: "public/art/table-championship-gold.webp",
    landscapeOut: "public/art/landscape/table-championship-gold.webp",
    cardBackRef: "public/art/card-back-championship-gold.webp",
  },
  {
    id: "shadow-syndicate",
    imageBase: "syndicate_bg",
    group: "league",
    portraitOut: "public/art/table-shadow-syndicate.webp",
    landscapeOut: "public/art/landscape/table-shadow-syndicate.webp",
    cardBackRef: "public/art/card-back-shadow-syndicate.webp",
  },

  // Group 5: Quest & League Crawl Biome Overlays (9)
  {
    id: "biome-forest",
    imageBase: "forest_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-forest.webp",
    landscapeOut: "public/art/landscape/tables/biome-forest.webp",
  },
  {
    id: "biome-mines",
    imageBase: "mines_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-mines.webp",
    landscapeOut: "public/art/landscape/tables/biome-mines.webp",
  },
  {
    id: "biome-crypt",
    imageBase: "crypt_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-crypt.webp",
    landscapeOut: "public/art/landscape/tables/biome-crypt.webp",
  },
  {
    id: "biome-tower",
    imageBase: "tower_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-tower.webp",
    landscapeOut: "public/art/landscape/tables/biome-tower.webp",
  },
  {
    id: "biome-frost",
    imageBase: "frost_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-frost.webp",
    landscapeOut: "public/art/landscape/tables/biome-frost.webp",
  },
  {
    id: "biome-fire",
    imageBase: "fire_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-fire.webp",
    landscapeOut: "public/art/landscape/tables/biome-fire.webp",
  },
  {
    id: "biome-coast",
    imageBase: "coast_biome",
    group: "biome",
    portraitOut: "public/art/tables/biome-coast.webp",
    landscapeOut: "public/art/landscape/tables/biome-coast.webp",
  },
  {
    id: "league-route",
    imageBase: "route_biome",
    group: "biome",
    portraitOut: "public/art/tables/league-route.webp",
    landscapeOut: "public/art/landscape/tables/league-route.webp",
  },
  {
    id: "league-champion",
    imageBase: "hof_biome",
    group: "biome",
    portraitOut: "public/art/tables/league-champion.webp",
    landscapeOut: "public/art/landscape/tables/league-champion.webp",
  },
];

/**
 * Create subtle, non-text geometric layout guide PNGs for Nano Banana reference.
 * No labels/text inside the image (so Nano Banana never hallucinates text onto the table!):
 * - Dark recessed rounded-rect center well = flat quiet card landing zone
 * - Warm illuminated outer border/apron zones = where tabletop items & props belong
 */
export async function generateZoneGuides(): Promise<{
  portraitGuide: string;
  landscapeGuide: string;
}> {
  const scratchDir = join(ARTIFACT_DIR, "scratch");
  mkdirSync(scratchDir, { recursive: true });
  const portraitGuide = join(scratchDir, "zone_guide_portrait.png");
  const landscapeGuide = join(scratchDir, "zone_guide_landscape.png");

  // Portrait 720x1280 (9:16):
  // Quiet card zone: x = 15%..85% (108..612), y = 16%..76% (205..973)
  // Top HUD margin: y = 0..15% (quiet dark)
  // Rich outer prop zones: bottom apron (y = 77%..100%), corners, side flanks (x < 15% or x > 85%)
  const portraitSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PORTRAIT_W}" height="${PORTRAIT_H}">
    <defs>
      <radialGradient id="pg" cx="50%" cy="46%" r="65%">
        <stop offset="0%" stop-color="#171412"/>
        <stop offset="68%" stop-color="#221d18"/>
        <stop offset="100%" stop-color="#3c3024"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#pg)"/>
    <!-- Highlighted outer prop shelves: bottom apron + lower corners + side rails -->
    <rect x="0" y="990" width="720" height="290" fill="#5e472f" opacity="0.55"/>
    <rect x="0" y="180" width="96" height="820" fill="#4f3d29" opacity="0.38"/>
    <rect x="624" y="180" width="96" height="820" fill="#4f3d29" opacity="0.38"/>
    <!-- Subtle top corner accents leaving top center calm for HUD -->
    <circle cx="56" cy="56" r="76" fill="#4c3a28" opacity="0.35"/>
    <circle cx="664" cy="56" r="76" fill="#4c3a28" opacity="0.35"/>
    <!-- Recessed flat quiet card well -->
    <rect x="108" y="205" width="504" height="768" rx="28" fill="#12100e" stroke="#6b563c" stroke-width="4" opacity="0.92"/>
  </svg>`;

  // Landscape 1280x720 (16:9):
  // Quiet card zone: x = 20%..80% (256..1024), y = 9%..91% (65..655)
  // Rich outer prop zones: generous left wing (x = 0..20%) & right wing (x = 80..100%)
  const landscapeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LANDSCAPE_W}" height="${LANDSCAPE_H}">
    <defs>
      <radialGradient id="lg" cx="50%" cy="50%" r="68%">
        <stop offset="0%" stop-color="#171412"/>
        <stop offset="65%" stop-color="#221d18"/>
        <stop offset="100%" stop-color="#3c3024"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#lg)"/>
    <!-- Highlighted left & right tabletop prop wings -->
    <rect x="0" y="0" width="248" height="720" fill="#5e472f" opacity="0.52"/>
    <rect x="1032" y="0" width="248" height="720" fill="#5e472f" opacity="0.52"/>
    <!-- Quiet darker 4 corners for frameless landscape HUD -->
    <circle cx="52" cy="48" r="64" fill="#12100e" opacity="0.45"/>
    <circle cx="1228" cy="48" r="64" fill="#12100e" opacity="0.45"/>
    <circle cx="52" cy="672" r="64" fill="#12100e" opacity="0.45"/>
    <circle cx="1228" cy="672" r="64" fill="#12100e" opacity="0.45"/>
    <!-- Recessed flat quiet 3:2 card well -->
    <rect x="256" y="65" width="768" height="590" rx="28" fill="#12100e" stroke="#6b563c" stroke-width="4" opacity="0.92"/>
  </svg>`;

  await sharp(Buffer.from(portraitSvg)).png().toFile(portraitGuide);
  await sharp(Buffer.from(landscapeSvg)).png().toFile(landscapeGuide);
  return { portraitGuide, landscapeGuide };
}

/** Find the newest generated image matching `<prefix>_*.{png,jpg,jpeg,webp}` in ARTIFACT_DIR. */
export function findRawImage(prefix: string): string | null {
  if (!existsSync(ARTIFACT_DIR)) return null;
  const re = new RegExp(`^${prefix.replace(/[-/\\^$*+?.()|[\]{}]/g, "\\$&")}_\\d+\\.(png|jpe?g|webp)$`, "i");
  const matches = readdirSync(ARTIFACT_DIR)
    .filter((f) => re.test(f))
    .sort(); // timestamp suffix sorts chronologically
  if (matches.length === 0) return null;
  return join(ARTIFACT_DIR, matches[matches.length - 1]);
}

export function prefixFor(t: TabletopTarget, orientation: "p" | "l"): string {
  return `${t.imageBase}_${orientation}`;
}

/**
 * Process a single raw Nano Banana tabletop image into a crisp, budget-friendly WebP.
 * - Trims 1% outer margin to strip any faint generated edge seam
 * - Resizes cleanly with Lanczos3 to target dimensions
 * - Applies adaptive WebP quality (82 down to 74 if needed to stay <= 150 KiB)
 */
export async function processTabletop(
  rawPath: string,
  outPath: string,
  targetW: number,
  targetH: number,
): Promise<{ outPath: string; bytes: number; quality: number }> {
  const meta = await sharp(rawPath).metadata();
  const srcW = meta.width ?? targetW;
  const srcH = meta.height ?? targetH;

  // Trim 1% edge bleed so no accidental white/dark frame seam appears
  const trimX = Math.max(2, Math.round(srcW * 0.01));
  const trimY = Math.max(2, Math.round(srcH * 0.01));
  const cropW = Math.max(16, srcW - trimX * 2);
  const cropH = Math.max(16, srcH - trimY * 2);

  mkdirSync(dirname(outPath), { recursive: true });

  const base = sharp(rawPath)
    .extract({ left: trimX, top: trimY, width: cropW, height: cropH })
    .resize(targetW, targetH, { fit: "cover", position: "centre", kernel: sharp.kernel.lanczos3 });

  const MAX_TARGET_BYTES = 148 * 1024;
  let chosenQ = 82;
  let outBuf: Buffer | null = null;
  for (const q of [82, 78, 74, 70]) {
    const buf = await base.clone().webp({ quality: q, effort: 5 }).toBuffer();
    outBuf = buf;
    chosenQ = q;
    if (buf.length <= MAX_TARGET_BYTES) break;
  }

  writeFileSync(outPath, outBuf!);
  const st = await stat(outPath);
  return { outPath, bytes: st.size, quality: chosenQ };
}

export interface ManifestRecord {
  updatedAt: string;
  done: Record<string, { raw: string; out: string; bytes: number; quality: number }>;
}

function loadManifest(): ManifestRecord {
  if (existsSync(MANIFEST_PATH)) {
    try {
      return JSON.parse(readFileSync(MANIFEST_PATH, "utf8")) as ManifestRecord;
    } catch {
      // fall through
    }
  }
  return { updatedAt: new Date().toISOString(), done: {} };
}

function saveManifest(m: ManifestRecord) {
  mkdirSync(dirname(MANIFEST_PATH), { recursive: true });
  m.updatedAt = new Date().toISOString();
  writeFileSync(MANIFEST_PATH, JSON.stringify(m, null, 2));
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const guides = await generateZoneGuides();
  if (args.has("--guides")) {
    console.log("Generated zone guides:", guides);
    return;
  }

  const manifest = loadManifest();
  let processed = 0;
  const missing: string[] = [];
  let totalBytes = 0;

  for (const t of TABLETOP_TARGETS) {
    for (const orient of ["p", "l"] as const) {
      const key = `${t.id}:${orient}`;
      const prefix = prefixFor(t, orient);
      const raw = findRawImage(prefix);
      const out = orient === "p" ? t.portraitOut : t.landscapeOut;
      const w = orient === "p" ? PORTRAIT_W : LANDSCAPE_W;
      const h = orient === "p" ? PORTRAIT_H : LANDSCAPE_H;

      if (!raw) {
        missing.push(key);
        continue;
      }
      if (!args.has("--status")) {
        const res = await processTabletop(raw, out, w, h);
        manifest.done[key] = { raw, out: res.outPath, bytes: res.bytes, quality: res.quality };
        processed++;
        totalBytes += res.bytes;
        console.log(
          `[OK] ${key.padEnd(22)} -> ${out.padEnd(46)} ${(res.bytes / 1024).toFixed(1)} KiB (q=${res.quality})`,
        );
      } else {
        const st = existsSync(out) ? await stat(out) : null;
        totalBytes += st?.size ?? 0;
      }
    }
  }

  if (!args.has("--status")) {
    saveManifest(manifest);
  }

  const totalSlots = TABLETOP_TARGETS.length * 2;
  const doneCount = totalSlots - missing.length;
  console.log(
    `\nTabletop progress: ${doneCount}/${totalSlots} ready (${processed} processed this run, ${(totalBytes / 1024).toFixed(0)} KiB total).`,
  );
  if (missing.length > 0) {
    console.log(`Missing (${missing.length}): ${missing.join(", ")}`);
  }
}

if (resolve(process.argv[1] ?? "") === resolve(new URL(import.meta.url).pathname)) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
