import type { TroopId } from "@o27/data";

/**
 * La cellule fille dont la barre du Centrosome montre les boutons : celle que le joueur a
 * touchée, tant qu'il peut la faire naître ; sinon la première qu'il peut faire naître ; sinon
 * aucune (une fermée n'a pas de barre : son « ? » dit comment l'ouvrir).
 */
export function pickedTroop(open: readonly TroopId[], chosen: TroopId | null): TroopId | null {
  if (chosen !== null && open.includes(chosen)) return chosen;
  return open[0] ?? null;
}
