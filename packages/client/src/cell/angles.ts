import type { OrganelleId } from "@o27/data";

export type DrawnOrganelle = Exclude<
  OrganelleId,
  "plasmid" | "reticulum" | "symbiosome" | "junctions" | "spliceosome"
>;

/** Où chaque organite dessiné se loge dans la cellule (angle en radians). */
export const ORGANELLE_ANGLE: Readonly<Record<DrawnOrganelle, number>> = {
  mitochondrion: (-145 * Math.PI) / 180,
  vacuole: (-35 * Math.PI) / 180,
  cilia: (145 * Math.PI) / 180,
  ribosome: (35 * Math.PI) / 180,
  nursery: (90 * Math.PI) / 180,
  wall: (-90 * Math.PI) / 180,
  golgi: (2 * Math.PI) / 180,
  // Le noyau est au centre : cet angle ne sert pas.
  nucleus: 0,
  lysosome: (168 * Math.PI) / 180,
  receptor: (118 * Math.PI) / 180,
};
