import type { OrganelleId } from "@o27/data";

/** Où chaque organite se loge dans la cellule (angle en radians). */
export const ORGANELLE_ANGLE: Readonly<Record<OrganelleId, number>> = {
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
  // Provisoire (ADR 0104) : les quatre bâtiments nouveaux prennent la place d’un voisin, en
  // attendant que l’interface leur en donne une.
  plasmid: (-145 * Math.PI) / 180,
  reticulum: (35 * Math.PI) / 180,
  symbiosome: (90 * Math.PI) / 180,
  junctions: (118 * Math.PI) / 180,
};
