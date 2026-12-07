/**
 * Les habitudes du joueur au rythme humain (`human.ts`) : ce qu'il bâtit d'abord, ce qu'il
 * peut payer, et les étapes de la saison dont il note le jour.
 */
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type { PlayerState } from "@o27/core";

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
];

export function affordable(state: PlayerState, cost: Readonly<Record<string, number>>): boolean {
  return RESOURCE_IDS.every((id) => state.resources[id] >= (cost[id] ?? 0));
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
