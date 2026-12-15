import type { TroopId } from "@o27/data";

/**
 * La cellule fille dont la barre du Centrosome montre les boutons : celle que le joueur a
 * touchée, tant qu'elle est à l'écran ; sinon la première de la liste. Toute cellule fille à
 * l'écran peut naître (ADR 0112).
 */
export function pickedTroop(shown: readonly TroopId[], chosen: TroopId | null): TroopId | null {
  if (chosen !== null && shown.includes(chosen)) return chosen;
  return shown[0] ?? null;
}
