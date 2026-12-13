import { describe, expect, it } from "vitest";
import { cards as officialCards, packs as officialPacks } from "../src/content/catalog";
import { validateCatalog } from "../src/content/validate";
import { createSession } from "../src/game/engine";
import { parseSession } from "../src/app/persistence";
import {
  normalizeCustomPack,
  toCardDefinitions,
  toPackDefinition,
  type CustomPack,
} from "../src/app/custom-packs";
import {
  decodeSharedPack,
  encodeSharedPack,
  extractImportPayload,
} from "../src/app/pack-share";

const samplePack: CustomPack = {
  version: 1,
  id: "house-friday-night",
  title: "Friday Night",
  cards: [
    {
      id: "late-tax",
      title: "Late Tax",
      rules: "Anyone who showed up late takes 2.",
      kind: "plain",
    },
    {
      id: "flip-it",
      title: "Coin of Destiny",
      rules: "Flip the coin.",
      kind: "coin",
      highText: "Heads. Give 3.",
      lowText: "Tails. Take 3.",
    },
    {
      id: "roll-six",
      title: "Six Shooter",
      rules: "Roll a d6.",
      kind: "d6",
    },
    {
      id: "boss-roll",
      title: "Crit Check",
      rules: "Roll a d20 for glory.",
      kind: "d20",
    },
    {
      id: "whisper",
      title: "Most Chaotic",
      rules: "Read alone, then point.",
      kind: "secret",
      secret: "Who here texts their ex first?",
    },
  ],
};

describe("custom House Rules packs", () => {
  it("materializes every card kind into valid Catalog definitions", () => {
    const packDef = toPackDefinition(samplePack);
    const cardDefs = toCardDefinitions(samplePack);
    expect(() => validateCatalog(cardDefs, [packDef])).not.toThrow();
    expect(cardDefs.find((c) => c.id.endsWith(".flip-it"))?.dice?.sides).toBe(2);
    expect(cardDefs.find((c) => c.id.endsWith(".roll-six"))?.dice?.sides).toBe(6);
    expect(cardDefs.find((c) => c.id.endsWith(".boss-roll"))?.dice?.sides).toBe(20);
    expect(cardDefs.find((c) => c.id.endsWith(".whisper"))?.secret).toBe(
      "Who here texts their ex first?",
    );
  });

  it("mixes cleanly with official packs and survives parseSession round-trip", () => {
    const packDef = toPackDefinition(samplePack);
    const cardDefs = toCardDefinitions(samplePack);
    const allPacks = [...officialPacks, packDef];
    const allCards = [...officialCards, ...cardDefs];

    const session = createSession(
      { version: 1, packIds: ["core", packDef.id], limit: 50 },
      allCards,
      allPacks,
    );
    const parsed = parseSession(JSON.stringify(session));
    expect(parsed.config.packIds).toEqual(["core", packDef.id]);
    // Because evenShuffle deals in rounds across packs, at least 3 of our 5
    // custom cards appear in the first 10 draws alongside Core!
    const firstTenHouse = parsed.order
      .slice(0, 10)
      .filter((id) => id.startsWith(`${packDef.id}.`));
    expect(firstTenHouse.length).toBeGreaterThanOrEqual(4);
  });

  it("rejects empty or invalid packs in normalizeCustomPack", () => {
    expect(normalizeCustomPack(null)).toBeNull();
    expect(normalizeCustomPack({ title: "Empty", cards: [] })).toBeNull();
    expect(
      normalizeCustomPack({
        title: "   ",
        cards: [{ title: "A", rules: "B", kind: "plain" }],
      }),
    ).toBeNull();
  });

  it("round-trips compressed #import payloads and rejects tampered input", async () => {
    const payload = await encodeSharedPack(samplePack);
    expect(payload.length).toBeLessThan(500);
    expect(extractImportPayload(`#import=${payload}`)).toBe(payload);
    expect(extractImportPayload("#other=123")).toBeNull();

    const decoded = await decodeSharedPack(payload);
    expect(decoded).not.toBeNull();
    expect(decoded!.title).toBe("Friday Night");
    expect(decoded!.cards).toHaveLength(5);
    expect(decoded!.cards[1].kind).toBe("coin");
    expect(decoded!.cards[1].highText).toBe("Heads. Give 3.");
    expect(decoded!.cards[4].secret).toBe("Who here texts their ex first?");

    expect(await decodeSharedPack("!!!not-base64!!!")).toBeNull();
    expect(await decodeSharedPack("AAAA")).toBeNull();
    expect(await decodeSharedPack("a".repeat(20_000))).toBeNull();
  });
});
