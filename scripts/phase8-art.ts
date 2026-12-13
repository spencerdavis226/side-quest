/**
 * Phase 8 — Painted Prologue & Interlude Scenic Backdrops (The Quest + Pokémon League).
 *
 * Composes 8 atmospheric, dark-centered scenic backdrops in `public/art/scenes/`
 * from our studio painted halls, tabletops, and custom architectural/atmospheric
 * lighting overlays so every Prologue step feels like a distinct cinema stage
 * while keeping ivory typography razor-sharp from 5 feet away.
 *
 * Run with: npx tsx scripts/phase8-art.ts
 */
import sharp, { type Blend } from "sharp";
import { mkdir, stat } from "node:fs/promises";

await mkdir("public/art/scenes", { recursive: true });

const W = 768;
const H = 1024;

async function composeScene(
  baseSrc: string,
  out: string,
  options: {
    modulate?: { brightness?: number; saturation?: number; hue?: number };
    tint?: { r: number; g: number; b: number };
    blur?: number;
    overlays: Array<{ svg: string; blend?: Blend }>;
  },
) {
  let pipe = sharp(baseSrc).resize(W, H, { fit: "cover", position: "center" });
  if (options.modulate) pipe = pipe.modulate(options.modulate);
  if (options.tint) pipe = pipe.tint(options.tint);
  if (options.blur) pipe = pipe.blur(options.blur);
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

/** Shared dark-center legibility scrim so live ivory text pops effortlessly. */
function centerScrim(
  centerOpacity = 0.72,
  edgeColor = "#0a0604",
  glowColor = "#ffbe68",
  glowOpacity = 0.22,
) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="scrim" cx="50%" cy="48%" r="62%">
        <stop offset="0%" stop-color="${edgeColor}" stop-opacity="${centerOpacity}"/>
        <stop offset="58%" stop-color="${edgeColor}" stop-opacity="${(centerOpacity * 0.76).toFixed(2)}"/>
        <stop offset="100%" stop-color="${edgeColor}" stop-opacity="0.9"/>
      </radialGradient>
      <radialGradient id="halo" cx="50%" cy="34%" r="48%">
        <stop offset="0%" stop-color="${glowColor}" stop-opacity="${glowOpacity}"/>
        <stop offset="100%" stop-color="${glowColor}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#scrim)"/>
    <rect width="${W}" height="${H}" fill="url(#halo)"/>
  </svg>`;
}

/** Gothic stone archway framing for Quest threshold scenes. */
function gothicArch(color = "#0d0805", rimColor = "#f5b864", rimOpacity = 0.38) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="torchL" cx="14%" cy="42%" r="28%">
        <stop offset="0%" stop-color="${rimColor}" stop-opacity="${rimOpacity}"/>
        <stop offset="100%" stop-color="${rimColor}" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="torchR" cx="86%" cy="42%" r="28%">
        <stop offset="0%" stop-color="${rimColor}" stop-opacity="${rimOpacity}"/>
        <stop offset="100%" stop-color="${rimColor}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <path d="M0 0 H768 V1024 H690 V380 C690 190 560 95 384 62 C208 95 78 190 78 380 V1024 H0 Z" fill="${color}" fill-opacity="0.72"/>
    <path d="M78 1024 V380 C78 190 208 95 384 62 C560 95 690 190 690 380 V1024" fill="none" stroke="${rimColor}" stroke-opacity="0.32" stroke-width="3"/>
    <rect width="${W}" height="${H}" fill="url(#torchL)"/>
    <rect width="${W}" height="${H}" fill="url(#torchR)"/>
  </svg>`;
}

/** Mystical astrolabe & moon arcs for The Omen. */
const OMEN_ASTROLABE = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="mystic" cx="50%" cy="38%" r="54%">
      <stop offset="0%" stop-color="#c996ff" stop-opacity="0.28"/>
      <stop offset="55%" stop-color="#502280" stop-opacity="0.16"/>
      <stop offset="100%" stop-color="#090612" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#mystic)"/>
  <g fill="none" stroke="#e6c47a" stroke-opacity="0.26" stroke-linecap="round">
    <circle cx="384" cy="400" r="245" stroke-width="1.6"/>
    <circle cx="384" cy="400" r="295" stroke-width="1.2" stroke-dasharray="8 14"/>
    <circle cx="384" cy="400" r="345" stroke-width="2" stroke="#c8a8ff" stroke-opacity="0.22"/>
    <path d="M384 55 L384 115 M384 685 L384 745 M39 400 L99 400 M669 400 L729 400" stroke-width="1.5"/>
    <path d="M140 156 L185 201 M628 156 L583 201 M140 644 L185 599 M628 644 L583 599" stroke-width="1.1"/>
  </g>
</svg>`;

/** Royal study tapestry beams & heraldic gold border for The King's Summons. */
const SUMMONS_STUDY = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="shaft" x1="25%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#ffdfa0" stop-opacity="0.24"/>
      <stop offset="55%" stop-color="#d48c3a" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </linearGradient>
    <radialGradient id="sealGlow" cx="50%" cy="88%" r="45%">
      <stop offset="0%" stop-color="#c42828" stop-opacity="0.34"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <polygon points="120,0 370,0 590,1024 230,1024" fill="url(#shaft)"/>
  <rect x="28" y="28" width="712" height="968" rx="22" fill="none" stroke="#e4bc72" stroke-opacity="0.28" stroke-width="2"/>
  <rect x="42" y="42" width="684" height="940" rx="16" fill="none" stroke="#e4bc72" stroke-opacity="0.14" stroke-width="1" stroke-dasharray="10 10"/>
  <rect width="${W}" height="${H}" fill="url(#sealGlow)"/>
</svg>`;

/** Twilight dusk & distant dragon-peak horizon light for The Road Out. */
const ROAD_HORIZON = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#131932" stop-opacity="0.72"/>
      <stop offset="38%" stop-color="#482732" stop-opacity="0.46"/>
      <stop offset="68%" stop-color="#1b110c" stop-opacity="0.58"/>
      <stop offset="100%" stop-color="#0b0705" stop-opacity="0.9"/>
    </linearGradient>
    <radialGradient id="peakGlow" cx="62%" cy="24%" r="44%">
      <stop offset="0%" stop-color="#ff8644" stop-opacity="0.38"/>
      <stop offset="52%" stop-color="#c94b24" stop-opacity="0.14"/>
      <stop offset="100%" stop-color="#000" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="mistLow" cx="50%" cy="76%" r="58%">
      <stop offset="0%" stop-color="#2c3a42" stop-opacity="0.26"/>
      <stop offset="100%" stop-color="#0a0705" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#dusk)"/>
  <rect width="${W}" height="${H}" fill="url(#peakGlow)"/>
  <rect width="${W}" height="${H}" fill="url(#mistLow)"/>
</svg>`;

/** Storm-lit doorway & diagonal rain streaks for Your Rival. */
const RIVAL_STORM = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <radialGradient id="lightning" cx="50%" cy="22%" r="55%">
      <stop offset="0%" stop-color="#d896ff" stop-opacity="0.34"/>
      <stop offset="45%" stop-color="#5c2080" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#080510" stop-opacity="0.86"/>
    </radialGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#lightning)"/>
  <g stroke="#e4c6ff" stroke-opacity="0.18" stroke-width="1.4" stroke-linecap="round">
    <line x1="90" y1="40" x2="40" y2="210"/>
    <line x1="185" y1="90" x2="140" y2="250"/>
    <line x1="295" y1="20" x2="255" y2="170"/>
    <line x1="510" y1="60" x2="465" y2="230"/>
    <line x1="630" y1="30" x2="585" y2="205"/>
    <line x1="710" y1="120" x2="665" y2="290"/>
    <line x1="120" y1="680" x2="70" y2="870"/>
    <line x1="660" y1="640" x2="615" y2="830"/>
  </g>
</svg>`;

/** Sunlit League dawn glow & stadium arch framing (soft painterly radial light). */
function leagueArenaArch(dawn = true) {
  const topColor = dawn ? "#ffd88a" : "#ffe6a0";
  const sideColor = dawn ? "#52a8ff" : "#e0ae52";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
    <defs>
      <radialGradient id="sun" cx="50%" cy="16%" r="60%">
        <stop offset="0%" stop-color="${topColor}" stop-opacity="0.34"/>
        <stop offset="46%" stop-color="${sideColor}" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#0a1020" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="spotL" cx="18%" cy="32%" r="36%">
        <stop offset="0%" stop-color="${sideColor}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="spotR" cx="82%" cy="32%" r="36%">
        <stop offset="0%" stop-color="${sideColor}" stop-opacity="0.22"/>
        <stop offset="100%" stop-color="#000" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#sun)"/>
    <rect width="${W}" height="${H}" fill="url(#spotL)"/>
    <rect width="${W}" height="${H}" fill="url(#spotR)"/>
    <path d="M0 0 H768 V1024 H706 V360 C706 165 562 66 384 66 C206 66 62 165 62 360 V1024 H0 Z" fill="#090d1a" fill-opacity="0.62"/>
    <path d="M62 1024 V360 C62 165 206 66 384 66 C562 66 706 165 706 360 V1024" fill="none" stroke="${topColor}" stroke-opacity="0.3" stroke-width="2.2"/>
  </svg>`;
}

let total = 0;

// 1. Quest — Your Adventurer (torchlit guild hall)
total += await composeScene(
  "assets/source/phase2/quest-hall.jpg",
  "public/art/scenes/quest-adventurer.webp",
  {
    modulate: { brightness: 0.78, saturation: 1.08 },
    overlays: [
      { svg: centerScrim(0.56, "#0d0805", "#ffc068", 0.28) },
      { svg: gothicArch("#0b0704", "#ffb85c", 0.34) },
    ],
  },
);

// 2. Quest — The Omen (candlelit fortune-teller's observatory)
total += await composeScene(
  "public/art/table-observatory.webp",
  "public/art/scenes/quest-omen.webp",
  {
    modulate: { brightness: 0.92, saturation: 1.15 },
    overlays: [
      { svg: OMEN_ASTROLABE, blend: "screen" },
      { svg: centerScrim(0.46, "#090612", "#cfa4ff", 0.2) },
    ],
  },
);

// 3. Quest — The King's Summons (royal candlelit study)
total += await composeScene(
  "public/art/table-vip.webp",
  "public/art/scenes/quest-summons.webp",
  {
    modulate: { brightness: 0.9, saturation: 1.12 },
    overlays: [
      { svg: SUMMONS_STUDY, blend: "screen" },
      { svg: centerScrim(0.48, "#12090a", "#f5c26b", 0.24) },
    ],
  },
);

// 4. Quest — The Road Out (dusk crossroads archway looking toward ember horizon)
total += await composeScene(
  "assets/source/phase2/table-quest.jpg",
  "public/art/scenes/quest-road.webp",
  {
    modulate: { brightness: 0.9, saturation: 1.08 },
    overlays: [
      { svg: ROAD_HORIZON },
      { svg: gothicArch("#0b0706", "#ff9650", 0.32) },
      { svg: centerScrim(0.32, "#0b080a", "#ff9e5a", 0.22) },
    ],
  },
);

// 5. Quest — Your Rival (storm-lit tavern doorway)
total += await composeScene(
  "assets/source/phase2/quest-hall.jpg",
  "public/art/scenes/quest-rival.webp",
  {
    modulate: { brightness: 0.72, saturation: 0.85, hue: 220 },
    overlays: [
      { svg: RIVAL_STORM },
      { svg: gothicArch("#0a0612", "#cf8aff", 0.34) },
      { svg: centerScrim(0.42, "#0a0612", "#d89aff", 0.2) },
    ],
  },
);

// 6. Quest — The Handoff ("Deal the first card" torchlit stone dungeon arch)
total += await composeScene(
  "assets/source/phase2/table-quest.jpg",
  "public/art/scenes/quest-handoff.webp",
  {
    modulate: { brightness: 0.85, saturation: 1.12 },
    overlays: [
      { svg: centerScrim(0.48, "#0d0907", "#ffbe62", 0.32) },
      { svg: gothicArch("#0c0704", "#ffad48", 0.44) },
    ],
  },
);

// 7. Pokémon League — Your Starter (sunlit dawn pedestal hall)
total += await composeScene(
  "public/art/hall-of-fame.webp",
  "public/art/scenes/league-starter.webp",
  {
    modulate: { brightness: 0.82, saturation: 1.08 },
    overlays: [
      { svg: centerScrim(0.56, "#0b1120", "#8ec8ff", 0.24) },
      { svg: leagueArenaArch(true) },
    ],
  },
);

// 8. Pokémon League — The League Begins (grand stadium tunnel opening to spotlight)
total += await composeScene(
  "assets/source/phase2/table-league.jpg",
  "public/art/scenes/league-handoff.webp",
  {
    modulate: { brightness: 0.88, saturation: 1.12 },
    overlays: [
      { svg: centerScrim(0.48, "#090e1c", "#ffd980", 0.26) },
      { svg: leagueArenaArch(false) },
    ],
  },
);

console.log(
  `Phase 8 total exported: ${(total / 1024).toFixed(1)} KiB across 8 prologue scenes.`,
);
