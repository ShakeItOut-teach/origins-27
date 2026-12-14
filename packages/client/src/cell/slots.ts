import type { OrganelleId } from "@o27/data";

/** Position de chaque emplacement sur la lame, en pourcentage : huit autour, le Noyau au centre. */
export const SLOT_POSITION: Readonly<Record<OrganelleId, { left: string; top: string }>> = {
  // Neuf repères autour du Noyau, un tous les 40 degrés, dans le sens des aiguilles d'une montre.
  wall: { left: "50%", top: "9%" },
  vacuole: { left: "76.4%", top: "18.6%" },
  golgi: { left: "90.4%", top: "42.9%" },
  ribosome: { left: "85.5%", top: "70.5%" },
  nursery: { left: "64%", top: "88.5%" },
  receptor: { left: "36%", top: "88.5%" },
  lysosome: { left: "14.5%", top: "70.5%" },
  cilia: { left: "9.6%", top: "42.9%" },
  // Le Noyau est au cœur de la cellule : son repère se pose sur lui.
  nucleus: { left: "50%", top: "50%" },
  mitochondrion: { left: "23.6%", top: "18.6%" },
  // Provisoire (ADR 0104) : le repère d’un voisin, en attendant que l’interface place les quatre
  // bâtiments nouveaux.
  plasmid: { left: "23.6%", top: "18.6%" },
  reticulum: { left: "85.5%", top: "70.5%" },
  symbiosome: { left: "64%", top: "88.5%" },
  junctions: { left: "36%", top: "88.5%" },
};
