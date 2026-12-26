import { writeFile } from "node:fs/promises";
import { packs } from "../src/content/catalog";
import { renderManifest, renderPackSummaries } from "./manifest-render";

await Promise.all([
  writeFile("src/content/manifest.generated.ts", await renderManifest(packs)),
  writeFile(
    "src/content/pack-summaries.generated.ts",
    await renderPackSummaries(packs),
  ),
]);
console.log(
  `Wrote src/content/manifest.generated.ts and pack-summaries.generated.ts (${packs.length} packs).`,
);
