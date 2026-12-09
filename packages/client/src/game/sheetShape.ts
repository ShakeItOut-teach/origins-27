import type { OrganelleId } from "@o27/data";

/** La forme de la fiche d'un organite. */
export interface SheetShape {
  /** Tout l'écran, plutôt que la moitié (ADR 0087). */
  readonly full: boolean;
  /** Le bouton et son prix collés en bas de la fiche (ADR 0086). */
  readonly pinned: boolean;
  /** Le texte de l'organite en haut de la fiche ; sinon, à la fin. */
  readonly roleFirst: boolean;
}

/**
 * Une fiche d'organite prend la moitié de l'écran, son bouton collé en bas. Exception : le
 * Centrosome bâti prend tout l'écran, pour sa liste de cellules filles ; sa barre du bas est
 * aux troupes, et son texte passe après la liste (décision du propriétaire, 09/12/2026).
 */
export function sheetShape(id: OrganelleId, level: number): SheetShape {
  const full = id === "nursery" && level > 0;
  return { full, pinned: !full, roleFirst: !full };
}
