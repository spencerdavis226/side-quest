/**
 * Bespoke Deck Pairs Art Pipeline — High-Res Nano Banana Card Backs +
 * Exact-Matched Painted Card Fronts (Portrait 768x1152).
 *
 * 1. Converts the 4 newly painted high-res Nano Banana card backs (Speakeasy,
 *    VIP, Cabin, Starlight) to 768x1152 WebP in `public/art/`.
 * 2. Builds 5 geometry-locked, material-exact matching card fronts (Speakeasy,
 *    VIP, Cabin, Starlight, and Heroic Quest) in `src/presentation/art/`:
 *    - Outer wood frame, corner brackets, rivets, top arch stud, side studs,
 *      and bottom diamond stud come directly from each deck's own painted back.
 *    - Curved title leather recess uses authentic leather relief + that deck's
 *      exact sampled leather pigment, with that deck's own painted top-left and
 *      top-right corner motifs (Art Deco curls, baroque leaves, pinecones,
 *      golden stars) smoothly integrated outside the title safe zone.
 *    - Curved divider arch and center clasp match that deck's exact metal
 *      patina (brass, gold, copper, moonlit silver, forged molten bronze).
 *    - Clean warm cream parchment field is preserved untouched for 5-foot
 *      tabletop readability.
 *
 * Run with: npx tsx scripts/deck-pairs-art.ts
 */
import sharp from "sharp";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { fixAllCardBacksCenter } from "./fix-card-backs-center";

const W = 768;
const H = 1152;

const clamp = (v: number, lo: number, hi: number) =>
  Math.min(hi, Math.max(lo, v));
const clamp01 = (v: number) => clamp(v, 0, 1);

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = (gn - bn) / d + (gn < bn ? 6 : 0);
  else if (max === gn) h = (bn - rn) / d + 2;
  else h = (rn - gn) / d + 4;
  return [h * 60, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360;
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = l - c / 2;
  let r: number, g: number, b: number;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return [
    Math.round(clamp((r + m) * 255, 0, 255)),
    Math.round(clamp((g + m) * 255, 0, 255)),
    Math.round(clamp((b + m) * 255, 0, 255)),
  ];
}

function hueWeight(h: number, center: number, span: number, feather = 24): number {
  let diff = Math.abs(h - center);
  if (diff > 180) diff = 360 - diff;
  if (diff <= span) return 1;
  if (diff >= span + feather) return 0;
  const t = 1 - (diff - span) / feather;
  return t * t * (3 - 2 * t);
}

function hueLerp(a: number, b: number, t: number): number {
  const d = ((b - a + 540) % 360) - 180;
  return (((a + d * t) % 360) + 360) % 360;
}

const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};

// 1. Center & install all 8 portrait card backs cleanly (never overwrite centered backs)
await fixAllCardBacksCenter();

interface FrontSpec {
  out: string;
  backSrc: string;
  /** Optional 100% from-scratch Nano Banana painted front (trims outer 6px for crisp full-bleed corners). */
  bespokeFrontSrc?: string;
  /** Template front providing exact curved arch + clean parchment geometry. */
  templateSrc: string;
  /** Target leather color for the curved title recess [hue°, sat, lumScale, lumBias]. */
  leather: { hue: number; sat: number; lumScale: number; lumBias: number };
  /** Target metal adjustment for the curved title divider arch & bezel. */
  metal: {
    targetHue: number;
    hueMix: number;
    satScale: number;
    lumScale: number;
    lumBias: number;
  };
  /** Whether to pull top-left / top-right corner ornaments from the deck's own card back. */
  useBackCornerOrnaments: boolean;
}

/**
 * Flood-fills the clean parchment interior starting from the center of the card
 * so we know with subpixel accuracy where the curved arch ends and parchment begins.
 */
function buildParchmentMask(buf: Buffer): Float32Array {
  const visited = new Uint8Array(W * H);
  const queue = new Int32Array(W * H);
  let head = 0;
  let tail = 0;

  const isWarmParchment = (idx4: number) => {
    const r = buf[idx4];
    const g = buf[idx4 + 1];
    const b = buf[idx4 + 2];
    // Parchment (including its soft inner drop shadow along the frame edges)
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    return lum > 118 && r >= g - 4 && g >= b + 12 && r - b >= 22;
  };

  const seed = Math.round(H * 0.6) * W + Math.round(W * 0.5);
  visited[seed] = 1;
  queue[tail++] = seed;

  while (head < tail) {
    const p = queue[head++];
    const x = p % W;
    const y = (p - x) / W;
    const neighbors = [
      [x - 1, y],
      [x + 1, y],
      [x, y - 1],
      [x, y + 1],
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 54 || nx > W - 55 || ny < 252 || ny > H - 54) continue;
      const np = ny * W + nx;
      if (visited[np]) continue;
      if (isWarmParchment(np * 4)) {
        visited[np] = 1;
        queue[tail++] = np;
      }
    }
  }

  // Dilate by 4px to include the soft inner shadow bevel right against the border
  const dilated = new Uint8Array(W * H);
  const r = 4;
  for (let y = 250; y < H - 50; y++) {
    for (let x = 50; x < W - 50; x++) {
      if (!visited[y * W + x]) continue;
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (dx * dx + dy * dy <= r * r) {
            dilated[(y + dy) * W + (x + dx)] = 1;
          }
        }
      }
    }
  }

  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = dilated[i];
  return out;
}

async function blurMask(mask: Float32Array, sigma: number): Promise<Float32Array> {
  const bytes = Buffer.alloc(W * H);
  for (let i = 0; i < W * H; i++) bytes[i] = Math.round(clamp01(mask[i]) * 255);
  const blurred = await sharp(bytes, { raw: { width: W, height: H, channels: 1 } })
    .blur(sigma)
    .extractChannel(0)
    .raw()
    .toBuffer();
  const out = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) out[i] = blurred[i] / 255;
  return out;
}

async function buildMatchingFront(spec: FrontSpec) {
  const [tplRaw, backRaw, questRaw] = await Promise.all([
    sharp(spec.templateSrc)
      .resize(W, H, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer(),
    sharp(spec.backSrc)
      .resize(W, H, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer(),
    sharp("src/presentation/art/quest-front.webp")
      .resize(W, H, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer(),
  ]);

  const parchmentHard = buildParchmentMask(tplRaw);
  const parchmentMask = await blurMask(parchmentHard, 1.8);

  // Build outer-frame mask: everything outside the inner card well (outer wood
  // rails, all 4 corner brackets + rivets, top arch stud, left/right mid-edge
  // studs, bottom diamond stud) comes directly from the deck's own card back!
  const outerHard = new Float32Array(W * H);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      // Keep the entire parchment field & its inner shadow from the template
      if (parchmentHard[p] > 0.5) continue;

      // Side rails & bottom rail & top rail outside the inner well
      const inOuterRim = x < 68 || x > W - 69 || y < 66 || y > H - 68;
      // 4 corner bracket triangles (kept clear of the curved title band)
      const dTL = x + y;
      const dTR = W - 1 - x + y;
      const dBL = x + (H - 1 - y);
      const dBR = W - 1 - x + (H - 1 - y);
      const inCornerBracket =
        dTL < 186 || dTR < 186 || dBL < 212 || dBR < 212;
      // Top center arch stud (strictly above title leather) & bottom diamond stud
      const inTopStud = Math.abs(x - W / 2) < 88 && y < 90;
      const inBotStud = Math.abs(x - W / 2) < 108 && y > H - 114;
      // Mid-left & mid-right side bracket plates
      const inSideStud =
        (x < 84 || x > W - 85) && Math.abs(y - H * 0.482) < 108;

      if (inOuterRim || inCornerBracket || inTopStud || inBotStud || inSideStud) {
        outerHard[p] = 1;
      }
    }
  }
  const outerMask = await blurMask(outerHard, 2.5);

  // Build title-corner ornament mask (optional): cleanly swaps the hop-cone spot
  // (x=92..154 & x=614..676, y=90..168) with the deck's signature motif (e.g.
  // Cabin's bronze pinecone or Starlight's golden four-point star) without any
  // overlap against the lower corner curls or title text safe zone!
  const cornerOrnHard = new Float32Array(W * H);
  if (spec.useBackCornerOrnaments) {
    for (let y = 86; y <= 176; y++) {
      for (let x = 82; x <= W - 83; x++) {
        const edgeX = Math.min(x, W - 1 - x);
        if (edgeX < 84 || edgeX > 158) continue;
        const p = y * W + x;
        if (parchmentHard[p] > 0.5) continue;
        const fx = smoothstep(84, 98, edgeX) * (1 - smoothstep(138, 158, edgeX));
        const fy = smoothstep(86, 100, y) * (1 - smoothstep(154, 176, y));
        cornerOrnHard[p] = fx * fy;
      }
    }
  }
  const cornerOrnMask = await blurMask(cornerOrnHard, 2.2);

  const outBuf = Buffer.alloc(W * H * 4);

  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = y * W + x;
      const i = p * 4;
      const pm = parchmentMask[p];

      // 1. Clean parchment interior (100% untouched template parchment)
      if (pm >= 0.99) {
        outBuf[i] = tplRaw[i];
        outBuf[i + 1] = tplRaw[i + 1];
        outBuf[i + 2] = tplRaw[i + 2];
        outBuf[i + 3] = 255;
        continue;
      }

      // 2. Process template inner structure (title leather recess + curved metal divider arch)
      const tr = tplRaw[i];
      const tg = tplRaw[i + 1];
      const tb = tplRaw[i + 2];
      const [th, ts, tl] = rgbToHsl(tr, tg, tb);

      // Detect the teal leather & teal jewel accents in ornate-teal-frame.webp
      // (or burgundy leather in quest-front.webp when template is quest-front)
      const isQuestTemplate = spec.templateSrc.includes("quest-front");
      let leatherW: number;
      if (isQuestTemplate) {
        // Burgundy leather in quest-front: red/rose hue in top band
        const inTop = y < 325 && x > 64 && x < W - 65;
        const redW = hueWeight(th, 354, 18, 16);
        const darkLeather = smoothstep(0.05, 0.14, ts) * (1 - smoothstep(0.28, 0.42, tl));
        leatherW = inTop ? redW * darkLeather : 0;
      } else {
        const tealW = hueWeight(th, 182, 34, 24);
        const satW = smoothstep(0.05, 0.15, ts);
        leatherW = tealW * satW;
        // Inside the open center of the title recess (strictly clear of the top
        // arch, lower divider arch, and left/right filigree), treat even subtle
        // leather scratch highlights as leather so zero teal/green glints leak!
        const inOpenTitle =
          x >= 176 &&
          x <= W - 177 &&
          y >= 88 &&
          y <= 246 &&
          !(Math.abs(x - W / 2) < 58 && y > 224) &&
          !(Math.abs(x - W / 2) < 76 && y < 104);
        if (inOpenTitle && tl < 0.48) {
          leatherW = Math.max(leatherW, 1);
        }
      }

      let ir: number, ig: number, ib: number;
      if (leatherW > 0.01) {
        // Use quest-front's richer organic pebbled leather relief inside the central
        // title recess so there's natural grain rather than flat shading
        const qr = questRaw[i];
        const qg = questRaw[i + 1];
        const qb = questRaw[i + 2];
        const [, , ql] = rgbToHsl(qr, qg, qb);
        const inTitleRecess = y >= 68 && y <= 290 && x >= 76 && x <= W - 77;
        const baseL = inTitleRecess && !isQuestTemplate ? tl * 0.45 + ql * 0.55 : tl;
        const nl = clamp01(baseL * spec.leather.lumScale + spec.leather.lumBias);
        const ns = clamp01(spec.leather.sat * (0.78 + 0.35 * clamp01(ts * 1.4)));
        const [lr, lg, lb] = hslToRgb(spec.leather.hue, ns, nl);
        // Also grade the non-leather portion if partially feathered
        const [mr, mg, mb] = hslToRgb(
          hueLerp(th, spec.metal.targetHue, spec.metal.hueMix),
          clamp01(ts * spec.metal.satScale),
          clamp01(tl * spec.metal.lumScale + spec.metal.lumBias),
        );
        ir = Math.round(mr * (1 - leatherW) + lr * leatherW);
        ig = Math.round(mg * (1 - leatherW) + lg * leatherW);
        ib = Math.round(mb * (1 - leatherW) + lb * leatherW);
      } else {
        // Metal divider arch, scrollwork, bevels -> match deck's metal patina
        const nh = hueLerp(th, spec.metal.targetHue, spec.metal.hueMix);
        const ns = clamp01(ts * spec.metal.satScale);
        const nl = clamp01(tl * spec.metal.lumScale + spec.metal.lumBias);
        [ir, ig, ib] = hslToRgb(nh, ns, nl);
      }

      // 3. Blend deck's own painted top-corner ornaments into the left/right title corners
      const co = cornerOrnMask[p];
      if (co > 0.005) {
        ir = Math.round(ir * (1 - co) + backRaw[i] * co);
        ig = Math.round(ig * (1 - co) + backRaw[i + 1] * co);
        ib = Math.round(ib * (1 - co) + backRaw[i + 2] * co);
      }

      // 4. Composite deck's own outer wood border, corner brackets, rivets & studs
      const om = outerMask[p];
      if (om > 0.005) {
        ir = Math.round(ir * (1 - om) + backRaw[i] * om);
        ig = Math.round(ig * (1 - om) + backRaw[i + 1] * om);
        ib = Math.round(ib * (1 - om) + backRaw[i + 2] * om);
      }

      // 5. Soft edge blend into untouched parchment
      if (pm > 0.005) {
        ir = Math.round(ir * (1 - pm) + tplRaw[i] * pm);
        ig = Math.round(ig * (1 - pm) + tplRaw[i + 1] * pm);
        ib = Math.round(ib * (1 - pm) + tplRaw[i + 2] * pm);
      }

      outBuf[i] = ir;
      outBuf[i + 1] = ig;
      outBuf[i + 2] = ib;
      outBuf[i + 3] = 255;
    }
  }

  await sharp(outBuf, { raw: { width: W, height: H, channels: 4 } })
    .webp({ quality: 82, effort: 6 })
    .toFile(spec.out);

  const bytes = (await stat(spec.out)).size;
  if (bytes > 500 * 1024) throw Error(`${spec.out} exceeds 500 KiB (${bytes})`);
  console.log(`${spec.out}: ${W}x${H} — ${(bytes / 1024).toFixed(1)} KiB`);
}

// Matching fronts read from the already-centered card backs above.

// 2. Build exact-matched painted card fronts for all main deck + mode themes
const frontSpecs: FrontSpec[] = [
  {
    out: "src/presentation/art/ornate-teal-frame.webp",
    backSrc: "public/art/card-back.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/card_front_1798282600251.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 175, sat: 0.44, lumScale: 1.0, lumBias: 0.01 },
    metal: { targetHue: 40, hueMix: 0.45, satScale: 1.06, lumScale: 1.02, lumBias: 0.005 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/speakeasy-front.webp",
    backSrc: "public/art/card-back-speakeasy.webp",
    bespokeFrontSrc:
      "/home/antigravity/.gemini/jetski/brain/v1/default/jetski_remote_agents_3p_devbox/b3398b0a-da09-4a5f-a99f-0ce242021bf5/speakeasy_front_v2_1798295296776.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 351, sat: 0.48, lumScale: 0.96, lumBias: 0.01 },
    metal: { targetHue: 36, hueMix: 0.45, satScale: 1.06, lumScale: 1.0, lumBias: 0.005 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/vip-front.webp",
    backSrc: "public/art/card-back-vip.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/vip_card_front_1798245051399.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 296, sat: 0.36, lumScale: 1.02, lumBias: 0.015 },
    metal: { targetHue: 40, hueMix: 0.5, satScale: 1.08, lumScale: 1.03, lumBias: 0.005 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/cabin-front.webp",
    backSrc: "public/art/card-back-cabin.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/cabin_card_front_1798245092947.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 156, sat: 0.42, lumScale: 0.96, lumBias: 0.01 },
    metal: { targetHue: 28, hueMix: 0.6, satScale: 1.14, lumScale: 0.99, lumBias: 0 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/observatory-front.webp",
    backSrc: "public/art/card-back-observatory.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/starlight_card_front_1798245129700.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 226, sat: 0.46, lumScale: 1.05, lumBias: 0.02 },
    metal: { targetHue: 214, hueMix: 0.85, satScale: 0.08, lumScale: 1.04, lumBias: 0.02 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/quest-front.webp",
    backSrc: "public/art/card-back-quest.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/dragonhold_card_front_1798281988632.jpg",
    templateSrc: "src/presentation/art/quest-front.webp",
    leather: { hue: 355, sat: 0.45, lumScale: 0.9, lumBias: 0 },
    metal: { targetHue: 36, hueMix: 0.5, satScale: 1.05, lumScale: 1.0, lumBias: 0 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/league-front.webp",
    backSrc: "public/art/card-back-league.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/ancient_temple_card_front_1798282045056.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 170, sat: 0.44, lumScale: 1.0, lumBias: 0.01 },
    metal: { targetHue: 40, hueMix: 0.5, satScale: 1.08, lumScale: 1.02, lumBias: 0.01 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/quest-heroic-front.webp",
    backSrc: "public/art/card-back-quest-heroic.webp",
    templateSrc: "src/presentation/art/quest-front.webp",
    leather: { hue: 12, sat: 0.34, lumScale: 0.72, lumBias: -0.01 },
    metal: { targetHue: 24, hueMix: 0.65, satScale: 1.18, lumScale: 0.88, lumBias: -0.02 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/spring-front.webp",
    backSrc: "public/art/card-back-spring.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/spring_card_front_1798245168109.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 142, sat: 0.36, lumScale: 1.0, lumBias: 0.01 },
    metal: { targetHue: 34, hueMix: 0.48, satScale: 1.05, lumScale: 1.03, lumBias: 0.01 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/summer-front.webp",
    backSrc: "public/art/card-back-summer.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/summer_coastal_card_front_1798245217700.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 194, sat: 0.56, lumScale: 1.06, lumBias: 0.015 },
    metal: { targetHue: 42, hueMix: 0.6, satScale: 1.14, lumScale: 1.05, lumBias: 0.01 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/autumn-front.webp",
    backSrc: "public/art/card-back-autumn.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/autumn_card_front_1798245269210.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 22, sat: 0.52, lumScale: 0.96, lumBias: 0.01 },
    metal: { targetHue: 28, hueMix: 0.6, satScale: 1.14, lumScale: 0.99, lumBias: 0 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/winter-front.webp",
    backSrc: "public/art/card-back-winter.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/winter_card_front_1798245305282.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 214, sat: 0.48, lumScale: 1.06, lumBias: 0.02 },
    metal: { targetHue: 208, hueMix: 0.85, satScale: 0.14, lumScale: 1.08, lumBias: 0.03 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/arcane-sanctum-front.webp",
    backSrc: "public/art/card-back-arcane-sanctum.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/arcane_sanctum_card_front_1798282096394.jpg",
    templateSrc: "src/presentation/art/quest-front.webp",
    leather: { hue: 268, sat: 0.46, lumScale: 0.96, lumBias: 0.01 },
    metal: { targetHue: 40, hueMix: 0.55, satScale: 1.08, lumScale: 1.02, lumBias: 0.01 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/gilded-crusade-front.webp",
    backSrc: "public/art/card-back-gilded-crusade.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/gilded_crusade_card_front_fullbleed_1798282434290.jpg",
    templateSrc: "src/presentation/art/quest-front.webp",
    leather: { hue: 352, sat: 0.54, lumScale: 0.95, lumBias: 0.01 },
    metal: { targetHue: 42, hueMix: 0.65, satScale: 1.15, lumScale: 1.05, lumBias: 0.015 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/championship-gold-front.webp",
    backSrc: "public/art/card-back-championship-gold.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/championship_gold_card_front_1798282489507.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 222, sat: 0.56, lumScale: 1.04, lumBias: 0.015 },
    metal: { targetHue: 43, hueMix: 0.72, satScale: 1.18, lumScale: 1.06, lumBias: 0.015 },
    useBackCornerOrnaments: false,
  },
  {
    out: "src/presentation/art/shadow-syndicate-front.webp",
    backSrc: "public/art/card-back-shadow-syndicate.webp",
    bespokeFrontSrc:
      "/Users/spencer/.gemini/antigravity/brain/f81e2c0f-0cd8-4253-87ab-30320d307109/card_front_shadow_syndicate_1798282538453.jpg",
    templateSrc: "src/presentation/art/ornate-teal-frame.webp",
    leather: { hue: 348, sat: 0.16, lumScale: 0.56, lumBias: 0.0 },
    metal: { targetHue: 220, hueMix: 0.85, satScale: 0.06, lumScale: 0.84, lumBias: 0.0 },
    useBackCornerOrnaments: false,
  },
];

/**
 * Detects where the bright parchment/vellum reading field begins on a 100%
 * from-scratch Nano Banana front and smoothly aligns the header/divider zone
 * so the reading field always opens cleanly at y = 26.5% (305px) while keeping
 * the outer top/bottom frame 100% rigid.
 */
function alignBespokeFrontVertical(buf: Buffer): { out: Buffer; srcParchY: number } {
  const x0 = Math.round(W * 0.25);
  const x1 = Math.round(W * 0.75);
  let srcParchY = Math.round(H * 0.265);
  for (let y = Math.round(H * 0.20); y < Math.round(H * 0.45); y++) {
    let sum = 0;
    let count = 0;
    for (let x = x0; x < x1; x += 2) {
      // Skip the center clasp column (42%..58%) which dips slightly below the bar
      if (x > W * 0.40 && x < W * 0.60) continue;
      const i = (y * W + x) * 4;
      sum += 0.299 * buf[i] + 0.587 * buf[i + 1] + 0.114 * buf[i + 2];
      count++;
    }
    if (sum / count > 185) {
      srcParchY = y;
      break;
    }
  }
  const targetParchY = Math.round(H * 0.265);
  if (Math.abs(srcParchY - targetParchY) <= 10) {
    return { out: buf, srcParchY };
  }
  const topRigid = Math.round(H * 0.065);
  const botRigid = Math.round(H * 0.935);
  const out = Buffer.alloc(W * H * 4);
  for (let y = 0; y < H; y++) {
    let sy: number;
    if (y <= topRigid || y >= botRigid) {
      sy = y;
    } else if (y < targetParchY) {
      sy = topRigid + ((y - topRigid) / (targetParchY - topRigid)) * (srcParchY - topRigid);
    } else {
      sy = srcParchY + ((y - targetParchY) / (botRigid - targetParchY)) * (botRigid - srcParchY);
    }
    const y0 = clamp(Math.floor(sy), 0, H - 1);
    const y1 = clamp(y0 + 1, 0, H - 1);
    const f = sy - y0;
    for (let x = 0; x < W; x++) {
      const i0 = (y0 * W + x) * 4;
      const i1 = (y1 * W + x) * 4;
      const io = (y * W + x) * 4;
      out[io] = Math.round(buf[i0] * (1 - f) + buf[i1] * f);
      out[io + 1] = Math.round(buf[i0 + 1] * (1 - f) + buf[i1 + 1] * f);
      out[io + 2] = Math.round(buf[i0 + 2] * (1 - f) + buf[i1 + 2] * f);
      out[io + 3] = 255;
    }
  }
  return { out, srcParchY };
}

for (const spec of frontSpecs) {
  if (spec.bespokeFrontSrc) {
    if (!existsSync(spec.bespokeFrontSrc)) {
      if (existsSync(spec.out)) {
        console.log(`${spec.out}: kept existing (source not on this machine)`);
        continue;
      }
      throw Error(`Missing bespokeFrontSrc for ${spec.out}: ${spec.bespokeFrontSrc}`);
    }
    const meta = await sharp(spec.bespokeFrontSrc).metadata();
    const bw = meta.width ?? W;
    const bh = meta.height ?? H;
    const trim = 8;
    const raw = await sharp(spec.bespokeFrontSrc)
      .extract({
        left: trim,
        top: trim,
        width: bw - trim * 2,
        height: bh - trim * 2,
      })
      .resize(W, H, { fit: "fill" })
      .ensureAlpha()
      .raw()
      .toBuffer();
    const { out: aligned, srcParchY } = alignBespokeFrontVertical(raw);
    await sharp(aligned, { raw: { width: W, height: H, channels: 4 } })
      .webp({ quality: 82, effort: 6 })
      .toFile(spec.out);
    const bytes = (await stat(spec.out)).size;
    if (bytes > 500 * 1024) throw Error(`${spec.out} exceeds 500 KiB (${bytes})`);
    console.log(
      `${spec.out}: ${W}x${H} (bespoke, parchY ${srcParchY}→305) — ${(bytes / 1024).toFixed(1)} KiB`,
    );
  } else {
    await buildMatchingFront(spec);
  }
}
