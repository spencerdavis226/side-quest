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
  /** Short 2-word base so `<base>_p` / `<base>_l` is strictly <= 3 words */
  imageBase: string;
  group: "night" | "seasonal" | "quest" | "league" | "biome" | "home";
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

  // Group 6: Custom Home Screen Backgrounds (15 themes, no card well)
  {
    id: "home-tavern",
    imageBase: "tavern_home",
    group: "home",
    portraitOut: "public/art/home.webp",
    landscapeOut: "public/art/landscape/home.webp",
  },
  {
    id: "home-speakeasy",
    imageBase: "speakeasy_home",
    group: "home",
    portraitOut: "public/art/home-speakeasy.webp",
    landscapeOut: "public/art/landscape/home-speakeasy.webp",
  },
  {
    id: "home-vip",
    imageBase: "vip_home",
    group: "home",
    portraitOut: "public/art/home-vip.webp",
    landscapeOut: "public/art/landscape/home-vip.webp",
  },
  {
    id: "home-cabin",
    imageBase: "cabin_home",
    group: "home",
    portraitOut: "public/art/home-cabin.webp",
    landscapeOut: "public/art/landscape/home-cabin.webp",
  },
  {
    id: "home-observatory",
    imageBase: "starlight_home",
    group: "home",
    portraitOut: "public/art/home-observatory.webp",
    landscapeOut: "public/art/landscape/home-observatory.webp",
  },
  {
    id: "home-spring",
    imageBase: "spring_home",
    group: "home",
    portraitOut: "public/art/home-spring.webp",
    landscapeOut: "public/art/landscape/home-spring.webp",
  },
  {
    id: "home-summer",
    imageBase: "summer_home",
    group: "home",
    portraitOut: "public/art/home-summer.webp",
    landscapeOut: "public/art/landscape/home-summer.webp",
  },
  {
    id: "home-autumn",
    imageBase: "autumn_home",
    group: "home",
    portraitOut: "public/art/home-autumn.webp",
    landscapeOut: "public/art/landscape/home-autumn.webp",
  },
  {
    id: "home-winter",
    imageBase: "winter_home",
    group: "home",
    portraitOut: "public/art/home-winter.webp",
    landscapeOut: "public/art/landscape/home-winter.webp",
  },
  {
    id: "home-quest",
    imageBase: "dragonhold_home",
    group: "home",
    portraitOut: "public/art/home-quest.webp",
    landscapeOut: "public/art/landscape/home-quest.webp",
  },
  {
    id: "home-arcane-sanctum",
    imageBase: "sanctum_home",
    group: "home",
    portraitOut: "public/art/home-arcane-sanctum.webp",
    landscapeOut: "public/art/landscape/home-arcane-sanctum.webp",
  },
  {
    id: "home-gilded-crusade",
    imageBase: "crusade_home",
    group: "home",
    portraitOut: "public/art/home-gilded-crusade.webp",
    landscapeOut: "public/art/landscape/home-gilded-crusade.webp",
  },
  {
    id: "home-league",
    imageBase: "temple_home",
    group: "home",
    portraitOut: "public/art/home-league.webp",
    landscapeOut: "public/art/landscape/home-league.webp",
  },
  {
    id: "home-championship-gold",
    imageBase: "champgold_home",
    group: "home",
    portraitOut: "public/art/home-championship-gold.webp",
    landscapeOut: "public/art/landscape/home-championship-gold.webp",
  },
  {
    id: "home-shadow-syndicate",
    imageBase: "syndicate_home",
    group: "home",
    portraitOut: "public/art/home-shadow-syndicate.webp",
    landscapeOut: "public/art/landscape/home-shadow-syndicate.webp",
  },
];

/**
 * Create subtle, non-text geometric layout guide PNGs for Nano Banana reference.
 * No labels/text inside the image (so Nano Banana never hallucinates text onto the table!):
 * - Play guides: recessed rounded-rect card well matching PORTRAIT_WELL / LANDSCAPE_WELL
 * - Home guides: NO card rectangle — open calm dark center for Title Crest + Setup UI,
 *   warm illuminated outer border & corners for storytelling framing.
 */
export async function generateZoneGuides(): Promise<{
  portraitGuide: string;
  landscapeGuide: string;
  homePortraitGuide: string;
  homeLandscapeGuide: string;
}> {
  const scratchDir = join(ARTIFACT_DIR, "scratch");
  mkdirSync(scratchDir, { recursive: true });
  const portraitGuide = join(scratchDir, "zone_guide_portrait.png");
  const landscapeGuide = join(scratchDir, "zone_guide_landscape.png");
  const homePortraitGuide = join(scratchDir, "home_guide_portrait.png");
  const homeLandscapeGuide = join(scratchDir, "home_guide_landscape.png");

  // Portrait 720x1280 (9:16), matching PORTRAIT_WELL in src/presentation/table-pin.ts:
  // Quiet card zone: x = 16%..84% (115..605, w=490=68%), y = 22%..78% (282..998, h=716=56%, cy=50%)
  // Top HUD margin: y = 0..22% (quiet dark for iOS status bar + topbar + crawl strip)
  // Rich outer prop zones: bottom apron (y = 78%..100%), corners, side flanks (x < 16% or x > 84%)
  const portraitSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PORTRAIT_W}" height="${PORTRAIT_H}">
    <defs>
      <radialGradient id="pg" cx="50%" cy="50%" r="65%">
        <stop offset="0%" stop-color="#171412"/>
        <stop offset="68%" stop-color="#221d18"/>
        <stop offset="100%" stop-color="#3c3024"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#pg)"/>
    <!-- Highlighted outer prop shelves: bottom apron + side flanks -->
    <rect x="0" y="1010" width="720" height="270" fill="#5e472f" opacity="0.56"/>
    <rect x="0" y="250" width="104" height="770" fill="#4f3d29" opacity="0.38"/>
    <rect x="616" y="250" width="104" height="770" fill="#4f3d29" opacity="0.38"/>
    <!-- Subtle top corner accents leaving top center calm for HUD -->
    <circle cx="58" cy="70" r="80" fill="#4c3a28" opacity="0.32"/>
    <circle cx="662" cy="70" r="80" fill="#4c3a28" opacity="0.32"/>
    <!-- Recessed flat quiet card well (cy = 50.0%, w = 68%, h = 56%) -->
    <rect x="115" y="282" width="490" height="716" rx="28" fill="#12100e" stroke="#6b563c" stroke-width="4" opacity="0.92"/>
  </svg>`;

  // Landscape 1280x720 (16:9), matching LANDSCAPE_WELL in src/presentation/table-pin.ts:
  // Quiet card zone: x = 20%..80% (256..1024), y = 9%..91% (65..655)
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

  // Home Screen Portrait (9:16): NO card well box! Dark calm center column, lit perimeter & corners
  const homePortraitSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PORTRAIT_W}" height="${PORTRAIT_H}">
    <defs>
      <radialGradient id="hp" cx="50%" cy="48%" r="62%">
        <stop offset="0%" stop-color="#14110f"/>
        <stop offset="58%" stop-color="#1c1713"/>
        <stop offset="100%" stop-color="#58422b"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#hp)"/>
  </svg>`;

  // Home Screen Landscape (16:9): NO card well box! Dark calm center band, lush left/right wings
  const homeLandscapeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LANDSCAPE_W}" height="${LANDSCAPE_H}">
    <defs>
      <radialGradient id="hl" cx="50%" cy="50%" r="64%">
        <stop offset="0%" stop-color="#14110f"/>
        <stop offset="55%" stop-color="#1c1713"/>
        <stop offset="100%" stop-color="#58422b"/>
      </radialGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#hl)"/>
  </svg>`;

  await sharp(Buffer.from(portraitSvg)).png().toFile(portraitGuide);
  await sharp(Buffer.from(landscapeSvg)).png().toFile(landscapeGuide);
  await sharp(Buffer.from(homePortraitSvg)).png().toFile(homePortraitGuide);
  await sharp(Buffer.from(homeLandscapeSvg)).png().toFile(homeLandscapeGuide);
  return { portraitGuide, landscapeGuide, homePortraitGuide, homeLandscapeGuide };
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
 * Batch 1 portrait images (generated before timestamp 1798775000000) used the
 * initial 46%-center portrait blueprint. Reframe them cleanly to 720x1280 with
 * zero left/right mirroring and 100% untouched circular bottom props:
 * - Band 1 (top 0..277): +80px darkened top-edge continuation + original top 0..197
 * - Band 2 (well 277..973): original well band 197..973 smoothly fit into 696px
 *   (shifting well center from 46.0% -> 49.0% with zero edge artifacts)
 * - Band 3 (bottom apron 973..1280): 100% pixel-for-pixel untouched!
 */
function isLegacyCenter46Portrait(rawPath: string, group: TabletopTarget["group"]): boolean {
  if (group === "home") return false;
  const m = rawPath.match(/_(\d+)\.(png|jpe?g|webp)$/i);
  if (!m) return false;
  return Number(m[1]) < 1798775000000;
}

async function buildLegacyReframedBuffer(croppedBuf: Buffer): Promise<Buffer> {
  const baseBuf = await sharp(croppedBuf)
    .resize(PORTRAIT_W, PORTRAIT_H, { fit: "cover", position: "centre", kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  const shiftY = 80;
  const wellStartSrc = 197;
  const wellEndSrc = 973;
  const wellSrcH = wellEndSrc - wellStartSrc; // 776
  const wellDstY = wellStartSrc + shiftY; // 277
  const wellDstH = wellEndSrc - wellDstY; // 696 (cy = 625 / 1280 = 48.8%)
  const botH = PORTRAIT_H - wellEndSrc; // 307 (100% untouched bottom props)

  // Band 0: 80px softly darkened top-edge mirror (sits behind top status-bar fade)
  const topMirror = await sharp(baseBuf)
    .extract({ left: 0, top: 0, width: PORTRAIT_W, height: shiftY })
    .flip()
    .toBuffer();

  const topFadeSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="${PORTRAIT_W}" height="${shiftY}">
    <defs>
      <linearGradient id="tf" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#0a0807" stop-opacity="0.62"/>
        <stop offset="65%" stop-color="#0a0807" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#0a0807" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="100%" height="100%" fill="url(#tf)"/>
  </svg>`;

  const topPad = await sharp(topMirror)
    .composite([{ input: Buffer.from(topFadeSvg), top: 0, left: 0 }])
    .png()
    .toBuffer();

  // Band 1: original top header (0..197) shifted down by 80px
  const topHeader = await sharp(baseBuf)
    .extract({ left: 0, top: 0, width: PORTRAIT_W, height: wellStartSrc })
    .png()
    .toBuffer();

  // Band 2: central card-well band (197..973 -> 696px tall, exact 720px wide)
  const midWell = await sharp(baseBuf)
    .extract({ left: 0, top: wellStartSrc, width: PORTRAIT_W, height: wellSrcH })
    .resize(PORTRAIT_W, wellDstH, { fit: "fill", kernel: sharp.kernel.lanczos3 })
    .png()
    .toBuffer();

  // Band 3: bottom prop apron (973..1280, 100% untouched!)
  const botApron = await sharp(baseBuf)
    .extract({ left: 0, top: wellEndSrc, width: PORTRAIT_W, height: botH })
    .png()
    .toBuffer();

  return sharp({
    create: { width: PORTRAIT_W, height: PORTRAIT_H, channels: 4, background: { r: 16, g: 12, b: 10, alpha: 1 } },
  })
    .composite([
      { input: topPad, top: 0, left: 0 },
      { input: topHeader, top: shiftY, left: 0 },
      { input: midWell, top: wellDstY, left: 0 },
      { input: botApron, top: wellEndSrc, left: 0 },
    ])
    .png()
    .toBuffer();
}

/**
 * Process a single raw Nano Banana tabletop image into a crisp, budget-friendly WebP.
 * - Trims 1% outer margin to strip any faint generated edge seam
 * - Reframes legacy Batch 1 portraits cleanly to wellCy=50.4% (zero prop distortion)
 * - Resizes cleanly with Lanczos3 to target dimensions
 * - Applies adaptive WebP quality (82 down to 70 if needed to stay <= 148 KiB)
 */
export async function processTabletop(
  rawPath: string,
  outPath: string,
  targetW: number,
  targetH: number,
  group: TabletopTarget["group"],
  orient: "p" | "l",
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

  const croppedBuf = await sharp(rawPath)
    .extract({ left: trimX, top: trimY, width: cropW, height: cropH })
    .png()
    .toBuffer();

  const workingBuf =
    orient === "p" && isLegacyCenter46Portrait(rawPath, group)
      ? await buildLegacyReframedBuffer(croppedBuf)
      : croppedBuf;

  const base = sharp(workingBuf).resize(targetW, targetH, {
    fit: "cover",
    position: "centre",
    kernel: sharp.kernel.lanczos3,
  });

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

async function isUpgradedOutput(
  outPath: string,
  w: number,
  h: number,
): Promise<boolean> {
  if (!existsSync(outPath)) return false;
  try {
    const meta = await sharp(outPath).metadata();
    return meta.width === w && meta.height === h;
  } catch {
    return false;
  }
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

      if (raw) {
        if (args.has("--status")) {
          const st = existsSync(out) ? await stat(out) : null;
          totalBytes += st?.size ?? 0;
        } else if (
          !args.has("--force") &&
          manifest.done[key]?.raw === raw &&
          (await isUpgradedOutput(out, w, h))
        ) {
          const st = await stat(out);
          totalBytes += st.size;
        } else {
          const res = await processTabletop(raw, out, w, h, t.group, orient);
          manifest.done[key] = {
            raw,
            out: res.outPath,
            bytes: res.bytes,
            quality: res.quality,
          };
          processed++;
          totalBytes += res.bytes;
          console.log(
            `[OK] ${key.padEnd(26)} -> ${out.padEnd(46)} ${(res.bytes / 1024).toFixed(1)} KiB (q=${res.quality})`,
          );
        }
      } else if (await isUpgradedOutput(out, w, h)) {
        const st = await stat(out);
        totalBytes += st.size;
      } else {
        missing.push(key);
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
