import type { OrganelleId } from "@o27/data";

/** La forme de la fiche d'un organite. */
export interface SheetShape {
  /** Tout l'écran, plutôt que la moitié (ADR 0087). */
  readonly full: boolean;
  /** Le bouton et son prix collés en bas de la fiche (ADR 0086). */
  readonly pinned: boolean;
}

/**
 * Une fiche d'organite prend la moitié de l'écran, son bouton collé en bas. Exception : le
 * Centrosome bâti prend tout l'écran, pour ses cellules filles ; le bas est à leur panneau.
 */
export function sheetShape(id: OrganelleId, level: number): SheetShape {
  const full = id === "nursery" && level > 0;
  return { full, pinned: !full };
}
