import { expect, test } from "vitest";
import { cards } from "../src/content/catalog";
import {
  artworkRegistry,
  normalizeArtwork,
  resolveArtwork,
} from "../src/presentation/artwork";

test("every catalog card resolves through a registered scene", () => {
  for (const card of cards) {
    const spec = artworkRegistry[normalizeArtwork(card.artwork)];
    expect(spec, `${card.id} -> ${card.artwork}`).toBeDefined();
    expect(resolveArtwork(card.artwork).scene).toBe(spec.scene);
  }
});

test("legacy and unknown references fall back instead of throwing", () => {
  for (const legacyRef of ["art/tankard.svg", "art/cheers.webp"]) {
    expect(normalizeArtwork(legacyRef)).toBe("art/tankard.webp");
    const legacy = resolveArtwork(legacyRef);
    expect(legacy.scene).toBe("placeholder");
    expect(legacy.url).toBe(resolveArtwork("art/tankard.webp").url);
  }

  const unknown = resolveArtwork("art/not-in-the-registry.webp");
  expect(unknown.scene).toBe("placeholder");
  expect(unknown.fallbackUrl).toContain("art/tankard.webp");
});
