import type { PackDefinition, PackSummary } from "../game/types";
import { packSummaries } from "../content/pack-summaries.generated";
import { getCustomPackDefinitions } from "../app/custom-packs";

type PackLike = PackSummary | PackDefinition;

function packMatchesCard(pack: PackLike, cardId: string): boolean {
  if (cardId.startsWith(`${pack.id}.`)) return true;
  if ("prefixes" in pack && pack.prefixes?.some((p) => cardId.startsWith(`${p}.`)))
    return true;
  if ("cardIds" in pack) {
    return (
      pack.cardIds.includes(cardId) || !!pack.planted?.includes(cardId)
    );
  }
  return false;
}

/** Cosmetic identity comes from the installed catalog (plus any House Rules
 * custom packs), never changes the saved draw order. */
export function cardPacks(
  cardId: string,
  selected?: readonly string[],
  catalog?: readonly PackLike[],
) {
  const all: readonly PackLike[] = catalog ?? [
    ...packSummaries,
    ...getCustomPackDefinitions(),
  ];
  return all.filter(
    (pack) =>
      (!selected || selected.includes(pack.id)) &&
      packMatchesCard(pack, cardId),
  );
}
export function selectedPacks(ids: readonly string[]) {
  const all: readonly PackLike[] = [
    ...packSummaries,
    ...getCustomPackDefinitions(),
  ];
  return all.filter((pack) => ids.includes(pack.id));
}
