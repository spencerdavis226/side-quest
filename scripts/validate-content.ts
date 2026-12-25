import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { cards, packs, validateCatalog } from "../src/content/catalog";
import { artworkRegistry, normalizeArtwork } from "../src/presentation/artwork";
import { theme } from "../src/presentation/theme";
import { FONT_SUBSET_RECORD, fontCodePoints } from "./font-chars";
validateCatalog(cards, packs);
// Card scenes resolve through the artwork registry: an unregistered reference
// or a missing file fails the build, while old saved strings still render at
// runtime through the same resolver.
for (const c of cards) {
  if ([...c.title].length > 22)
    throw Error(`Card title exceeds 22 characters: ${c.id}`);
  if (Math.max(...c.title.split(/\s+/u).map((word) => [...word].length)) > 15)
    throw Error(`Card title has a word over 15 characters: ${c.id}`);
  // A boss's later beats read in place of its rules (2026-10-25).
  for (const rules of [c.rules, ...(c.phases ?? []).map((p) => p.rules)]) {
    const ruleChars = [...rules.trim()].length;
    const ruleWords = rules.trim().split(/\s+/u).length;
    if (ruleChars > 100 || ruleWords > 20)
      throw Error(`Card rule exceeds 100 characters or 20 words: ${c.id}`);
    if (ruleChars > 90 || ruleWords > 18)
      console.warn(
        `Review long card rule (${ruleChars} characters, ${ruleWords} words): ${c.id}`,
      );
  }
  const spec = artworkRegistry[normalizeArtwork(c.artwork)];
  if (!spec) throw Error(`Unregistered artwork for ${c.id}: ${c.artwork}`);
  if (spec.publicPath && !existsSync(`public/${spec.publicPath}`))
    throw Error(`Missing artwork: ${spec.publicPath}`);
}
for (const [reference, spec] of Object.entries(artworkRegistry))
  if (spec.publicPath && !existsSync(`public/${spec.publicPath}`))
    throw Error(`Missing registered artwork: ${reference}`);
console.log(`Validated ${cards.length} cards in ${packs.length} pack(s).`);

for (const p of packs)
  if (p.artwork && !existsSync(`public/${p.artwork}`))
    throw Error(`Missing pack artwork: ${p.artwork}`);

for (const path of [
  ...Object.values(theme.assets),
  "art/card-back-quest.webp",
  "art/card-back-quest-heroic.webp",
  "art/card-back-arcane-sanctum.webp",
  "art/card-back-gilded-crusade.webp",
  "art/card-back-championship-gold.webp",
  "art/card-back-shadow-syndicate.webp",
  "art/card-back-speakeasy.webp",
  "art/card-back-vip.webp",
  "art/card-back-cabin.webp",
  "art/card-back-observatory.webp",
  "art/card-back-spring.webp",
  "art/card-back-summer.webp",
  "art/card-back-autumn.webp",
  "art/card-back-winter.webp",
  "art/table-quest.webp",
  "art/table-arcane-sanctum.webp",
  "art/table-gilded-crusade.webp",
  "art/table-league.webp",
  "art/table-championship-gold.webp",
  "art/table-shadow-syndicate.webp",
  "art/table-speakeasy.webp",
  "art/table-vip.webp",
  "art/table-cabin.webp",
  "art/table-observatory.webp",
  "art/table-spring.webp",
  "art/table-summer.webp",
  "art/table-autumn.webp",
  "art/table-winter.webp",
  "art/quest-hall.webp",
  "art/scenes/quest-adventurer.webp",
  "art/scenes/quest-omen.webp",
  "art/scenes/quest-summons.webp",
  "art/scenes/quest-road.webp",
  "art/scenes/quest-rival.webp",
  "art/scenes/quest-handoff.webp",
  "art/scenes/league-starter.webp",
  "art/scenes/league-handoff.webp",
  "art/tables/biome-forest.webp",
  "art/tables/biome-mines.webp",
  "art/tables/biome-crypt.webp",
  "art/tables/biome-tower.webp",
  "art/tables/biome-frost.webp",
  "art/tables/biome-fire.webp",
  "art/tables/biome-coast.webp",
  "art/tables/league-route.webp",
  "art/tables/league-champion.webp",
  "art/landscape/card-back.webp",
  "art/landscape/card-back-speakeasy.webp",
  "art/landscape/card-back-vip.webp",
  "art/landscape/card-back-cabin.webp",
  "art/landscape/card-back-observatory.webp",
  "art/landscape/card-back-spring.webp",
  "art/landscape/card-back-summer.webp",
  "art/landscape/card-back-autumn.webp",
  "art/landscape/card-back-winter.webp",
  "art/landscape/card-back-quest.webp",
  "art/landscape/card-back-quest-heroic.webp",
  "art/landscape/card-back-arcane-sanctum.webp",
  "art/landscape/card-back-gilded-crusade.webp",
  "art/landscape/card-back-league.webp",
  "art/landscape/card-back-championship-gold.webp",
  "art/landscape/card-back-shadow-syndicate.webp",
  "art/landscape/table.webp",
  "art/landscape/table-speakeasy.webp",
  "art/landscape/table-vip.webp",
  "art/landscape/table-cabin.webp",
  "art/landscape/table-observatory.webp",
  "art/landscape/table-spring.webp",
  "art/landscape/table-summer.webp",
  "art/landscape/table-autumn.webp",
  "art/landscape/table-winter.webp",
  "art/landscape/table-quest.webp",
  "art/landscape/table-arcane-sanctum.webp",
  "art/landscape/table-gilded-crusade.webp",
  "art/landscape/table-league.webp",
  "art/landscape/table-championship-gold.webp",
  "art/landscape/table-shadow-syndicate.webp",
  "fonts/grenze.woff2",
  "fonts/grenze-italic.woff2",
  "fonts/source-serif-4-bold.woff2",
  "fonts/OFL.txt",
])
  if (!existsSync(`public/${path}`))
    throw Error(`Missing theme asset: ${path}`);

const logos = new Set<string>();
for (const pack of packs) {
  if (!pack.logo || !existsSync(`public/${pack.logo}`))
    throw Error(`Missing pack logo: ${pack.id}`);
  if (logos.has(pack.logo))
    throw Error(`Packs must have distinct logos: ${pack.id}`);
  logos.add(pack.logo);
}

// Grenze ships subset to the characters the app uses (`npm run fonts`). A
// character added since would fall back to Georgia mid-word, so the build
// fails until the subset is regenerated.
const subset = new Set(
  JSON.parse(await readFile(FONT_SUBSET_RECORD, "utf8")).characters as string,
);
const missing = fontCodePoints()
  .map((cp) => String.fromCodePoint(cp))
  .filter((ch) => !subset.has(ch));
if (missing.length)
  throw Error(
    `Characters not in the Grenze subset: ${missing.join(" ")} — run \`npm run fonts\`.`,
  );
