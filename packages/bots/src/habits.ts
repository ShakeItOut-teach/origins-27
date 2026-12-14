/**
 * Les habitudes du joueur au rythme humain (`human.ts`) : ce qu'il bâtit d'abord, ce qu'il
 * peut payer (organites, cellules filles), et les étapes de la saison dont il note le jour.
 */
import { ZONE_COUNT } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, TroopId } from "@o27/data";

/** Ordre de préférence pour bâtir et améliorer : produire d'abord, puis l'armée, puis le reste. */
export const BUILD_ORDER: readonly OrganelleId[] = [
  "mitochondrion",
  "ribosome",
  "vacuole",
  "nursery",
  "nucleus",
  "wall",
  "golgi",
  "lysosome",
  "cilia",
  "receptor",
  // Les quatre bâtiments de l’ADR 0104 : ce qu’ils abritent attend qu’ils soient bâtis.
  "plasmid",
  "reticulum",
  "symbiosome",
  "junctions",
];

/**
 * La course à la sortie des eaux : le Noyau et la Vacuole passent devant le reste. Elle commence
 * à l'approche du palier de l'APEX, une fois près de la surface (zone crépusculaire) : sans date
 * d'ouverture, on bâtit d'abord de quoi produire au lieu d'économiser pour un Noyau trop cher.
 */
export function racing(state: PlayerState): boolean {
  return state.tier >= BALANCE.apex.tier - 2 && state.zone >= ZONE_COUNT - 2 && state.apex === null;
}

/** Apprivoiser : au palier du compagnon, sans compagnon, une fois le Symbiosome bâti (ADR 0104). */
export function canTame(state: PlayerState): boolean {
  return (
    state.tier >= BALANCE.companion.tier &&
    state.companion === null &&
    state.organelles.symbiosome > 0
  );
}

export function affordable(state: PlayerState, cost: Readonly<Record<string, number>>): boolean {
  return RESOURCE_IDS.every((id) => state.resources[id] >= (cost[id] ?? 0));
}

const MICRO = 1_000_000;

/** Combien de cellules filles de cette sorte les réserves paient (99 au plus pour un prix nul). */
export function payable(state: PlayerState, troop: TroopId): number {
  const data = BALANCE.troops[troop];
  const units = (have: number, price: number): number =>
    price === 0 ? 99 : Math.floor(have / (price * MICRO));
  return Math.min(
    units(state.resources.sugar, data.cost.sugar),
    units(state.resources.bricks, data.cost.bricks),
    units(state.resources.proteins, data.proteins),
  );
}

/** Les étapes de la saison dont le rapport donne le jour, dans l'ordre où elles arrivent. */
const MILESTONES: readonly string[] = [
  "premier organite au niveau maximum",
  "tous les organites au niveau maximum",
  "première évolution au niveau maximum",
  "toutes les évolutions disponibles au maximum",
  "première cellule de rang 2",
  "compagnon apprivoisé",
  "compagnon adulte",
  "zone de minuit atteinte",
  "zone crépusculaire atteinte",
  "zone éclairée atteinte",
  "premier Léviathan vaincu",
  "Officier d'alliance",
  "sortie des eaux",
];

/** Aucune étape encore atteinte. */
export function noMilestones(): Record<string, number | null> {
  return Object.fromEntries(MILESTONES.map((name) => [name, null]));
}
