/**
 * Phase 2 cohesive visual world art pipeline.
 * Encodes all 9 painted masters in `assets/source/phase2/` into optimized WebP
 * runtime surfaces for `public/art/` and `src/presentation/art/`.
 *
 * Run with: npx tsx scripts/phase2-art.ts
 */
import sharp from "sharp";
import { stat } from "node:fs/promises";

interface Job {
  src: string;
  out: string;
  width: number;
  height: number;
  quality: number;
}

const JOBS: Job[] = [
  // Card backs & fronts (768x1152, exact 2:3)
  {
    src: "assets/source/phase2/card-back-quest.jpg",
    out: "public/art/card-back-quest.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  {
    src: "assets/source/phase2/quest-front.jpg",
    out: "src/presentation/art/quest-front.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  {
    src: "assets/source/phase2/lair-fire.jpg",
    out: "src/presentation/art/lair-fire.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  {
    src: "assets/source/phase2/lair-frost.jpg",
    out: "src/presentation/art/lair-frost.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  {
    src: "assets/source/phase2/lair-tide.jpg",
    out: "src/presentation/art/lair-tide.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  {
    src: "assets/source/phase2/league-relic-frame.jpg",
    out: "src/presentation/art/league-relic-frame.webp",
    width: 768,
    height: 1152,
    quality: 78,
  },
  // Mode tabletop surfaces (768x1152, 2:3)
  {
    src: "assets/source/phase2/table-quest.jpg",
    out: "public/art/table-quest.webp",
    width: 768,
    height: 1152,
    quality: 76,
  },
  {
    src: "assets/source/phase2/table-league.jpg",
    out: "public/art/table-league.webp",
    width: 768,
    height: 1152,
    quality: 76,
  },
  // Victory hall backdrop (768x1024, 3:4, matching hall-of-fame.webp)
  {
    src: "assets/source/phase2/quest-hall.jpg",
    out: "public/art/quest-hall.webp",
    width: 768,
    height: 1024,
    quality: 78,
  },
];

let total = 0;
for (const job of JOBS) {
  await sharp(job.src)
    .resize(job.width, job.height, { fit: "fill" })
    .webp({ quality: job.quality, effort: 6 })
    .toFile(job.out);
  const bytes = (await stat(job.out)).size;
  total += bytes;
  if (bytes > 500 * 1024)
    throw Error(`${job.out} exceeds 500 KiB (${bytes} bytes)`);
  console.log(
    `${job.out}: ${job.width}x${job.height} — ${(bytes / 1024).toFixed(1)} KiB`,
  );
}
console.log(
  `Phase 2 total exported: ${(total / 1024).toFixed(1)} KiB across ${JOBS.length} assets.`,
);
