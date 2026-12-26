import type { CardDefinition, PackDefinition } from "../game/types";
import { packCardIds } from "../game/engine";

// Card text and the full pack card-ID manifest are the largest data parts of
// the app, so both load lazily when a game starts (warmed while Setup is open).
// A resumed game never needs them: its save carries its own card snapshot.
const loaders: Record<string, () => Promise<CardDefinition[]>> = {
  core: () => import("./core-deck").then((m) => m.coreDeckCards),
  never: () => import("./never").then((m) => m.neverCards),
  likely: () => import("./likely").then((m) => m.likelyCards),
  minds: () => import("./minds").then((m) => m.mindsCards),
  // Secrets & surprises deals Outbreak's cards too (2026-11-24).
  secrets: () =>
    Promise.all([import("./secrets"), import("./outbreak")]).then(
      ([secrets, outbreak]) => [
        ...secrets.secretsCards,
        ...outbreak.outbreakCards,
      ],
    ),
  dealer: () => import("./dealer").then((m) => m.dealerCards),
  vip: () => import("./vip").then((m) => m.vipCards),
  pokemon: () => import("./pokemon").then((m) => m.pokemonCards),
  dungeon: () => import("./dungeon").then((m) => m.dungeonCards),
};

export const loadablePackIds = Object.keys(loaders);

// Packs and manifest already fetched this session, so a warmed selection starts
// a game synchronously.
const loadedPacks = new Map<string, CardDefinition[]>();
let loadedManifest: PackDefinition[] | null = null;
let manifestPromise: Promise<PackDefinition[]> | null = null;

function loadManifestPacks(): Promise<PackDefinition[]> {
  if (loadedManifest) return Promise.resolve(loadedManifest);
  if (!manifestPromise) {
    manifestPromise = import("./manifest.generated").then((m) => {
      loadedManifest = m.packs;
      return m.packs;
    });
  }
  return manifestPromise;
}

const select = (
  chosen: readonly PackDefinition[],
  loaded: CardDefinition[][],
) => {
  const wanted = new Set(chosen.flatMap(packCardIds));
  const byId = new Map<string, CardDefinition>();
  for (const card of loaded.flat())
    if (wanted.has(card.id)) byId.set(card.id, card);
  return [...byId.values()];
};

/** The chosen official packs' cards and full definitions if already warmed, else null. */
export function loadedPackBundle(packIds: readonly string[]): {
  cards: CardDefinition[];
  packs: PackDefinition[];
} | null {
  if (!loadedManifest) return null;
  const chosen = loadedManifest.filter((pack) => packIds.includes(pack.id));
  const loaded = chosen.map((pack) => loadedPacks.get(pack.id));
  if (!loaded.every((cards) => cards)) return null;
  return {
    cards: select(chosen, loaded as CardDefinition[][]),
    packs: loadedManifest,
  };
}

/** The chosen packs' cards if every one is already loaded, else null. */
export function loadedPackCards(packIds: readonly string[]) {
  return loadedPackBundle(packIds)?.cards ?? null;
}

export async function loadPackBundle(packIds: readonly string[]): Promise<{
  cards: CardDefinition[];
  packs: PackDefinition[];
}> {
  const [manifest, loadedEntries] = await Promise.all([
    loadManifestPacks(),
    Promise.all(
      packIds
        .filter((id) => id in loaders)
        .map(async (id) => {
          const cards = loadedPacks.get(id) ?? (await loaders[id]());
          loadedPacks.set(id, cards);
          return [id, cards] as const;
        }),
    ),
  ]);
  const byPack = new Map(loadedEntries);
  const chosen = manifest.filter((pack) => packIds.includes(pack.id));
  const loaded = chosen.map((pack) => byPack.get(pack.id) ?? []);
  return { cards: select(chosen, loaded), packs: manifest };
}

export async function loadPackCards(
  packIds: readonly string[],
): Promise<CardDefinition[]> {
  return (await loadPackBundle(packIds)).cards;
}
