import type { Gesture, OrganelleId } from "@o27/data";

/** La forme de la fiche d'un organite. */
export interface SheetShape {
  /** Tout l'écran, plutôt que la moitié (ADR 0087). */
  readonly full: boolean;
  /** Le bouton et son prix collés en bas de la fiche (ADR 0086). */
  readonly pinned: boolean;
  readonly gesture: Gesture;
}

export function sheetShape(id: OrganelleId, level: number): SheetShape {
  const full = id === "nursery" && level > 0;
  return { full, pinned: !full, gesture: full ? "foldHelpCentrosome" : "legendSheet" };
}
