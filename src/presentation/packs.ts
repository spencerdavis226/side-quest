import type { PackDefinition } from "../game/types";
import { packs } from "../content/manifest.generated";
import { getCustomPackDefinitions } from "../app/custom-packs";
/** Cosmetic identity comes from the installed catalog (plus any House Rules
 * custom packs), never changes the saved draw order. */
export function cardPacks(
  cardId: string,
  selected?: readonly string[],
  catalog?: readonly PackDefinition[],
) {
  const all = catalog ?? [...packs, ...getCustomPackDefinitions()];
  return all.filter(
    (pack) =>
      (!selected || selected.includes(pack.id)) &&
      (pack.cardIds.includes(cardId) ||
        !!pack.planted?.includes(cardId) ||
        cardId.startsWith(`${pack.id}.`)),
  );
}
export function selectedPacks(ids: readonly string[]) {
  return [...packs, ...getCustomPackDefinitions()].filter((pack) =>
    ids.includes(pack.id),
  );
}
