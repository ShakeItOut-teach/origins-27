import type { TroopId } from "@o27/data";

/**
 * La cellule fille dont la barre du Centrosome montre les boutons : celle que le joueur a
 * touchée, tant qu'elle est à l'écran ; sinon la première qu'il peut faire naître ; sinon la
 * première de la liste (sa barre dit alors comment l'ouvrir).
 */
export function pickedTroop(
  shown: readonly TroopId[],
  isOpen: (troop: TroopId) => boolean,
  chosen: TroopId | null,
): TroopId | null {
  if (chosen !== null && shown.includes(chosen)) return chosen;
  return shown.find(isOpen) ?? shown[0] ?? null;
}
