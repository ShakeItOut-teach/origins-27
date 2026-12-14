import type { OrganelleId } from "@o27/data";

/**
 * Les treize bâtiments autour du Noyau (ADR 0104), dans le sens des aiguilles d'une montre, du
 * bas à gauche au bas à droite. Chacun garde à peu près la place qu'il avait parmi les dix
 * organites ; les nouveaux se logent près de leurs voisins de rôle : les Jonctions près des
 * Récepteurs (les autres espèces), le Plasmide près de la Centrale (chacun son ADN), le
 * Réticulum près de la Fabrique (les deux réticulums), le Symbiosome sous la Paroi.
 */
export const RING_ORDER = [
  "receptor",
  "junctions",
  "lysosome",
  "cilia",
  "mitochondrion",
  "plasmid",
  "wall",
  "symbiosome",
  "vacuole",
  "golgi",
  "ribosome",
  "reticulum",
  "nursery",
] as const satisfies readonly Exclude<OrganelleId, "nucleus">[];

/** Le rayon du cercle des médaillons, en part de la largeur de la planche. */
const RING_RADIUS = 0.42;
/**
 * La place laissée libre en bas, en degrés de part et d'autre du bas : l'échelle « 10 µm » s'y
 * pose. Les douze écarts qui restent sont égaux.
 */
const BOTTOM_GAP = 20.5;
const STEP = (360 - 2 * BOTTOM_GAP) / (RING_ORDER.length - 1);

const percent = (n: number): string => `${(n * 100).toFixed(2)}%`;

function placeOf(index: number): { left: string; top: string } {
  // Les angles de l'écran : 0 à droite, 90 en bas, le sens des aiguilles d'une montre.
  const angle = ((90 + BOTTOM_GAP + index * STEP) * Math.PI) / 180;
  return {
    left: percent(0.5 + RING_RADIUS * Math.cos(angle)),
    top: percent(0.5 + RING_RADIUS * Math.sin(angle)),
  };
}

/**
 * Où se pose le médaillon de chaque bâtiment sur la planche, en pourcentage de sa largeur : le
 * Noyau au centre, les treize autres sur un cercle, à égale distance. Les places sont vérifiées
 * sans chevauchement à partir d'un téléphone de 360 px de large (`slots.test.ts`).
 */
export const SLOT_POSITION: Readonly<Record<OrganelleId, { left: string; top: string }>> = {
  nucleus: { left: "50%", top: "50%" },
  ...(Object.fromEntries(RING_ORDER.map((id, index) => [id, placeOf(index)])) as Record<
    (typeof RING_ORDER)[number],
    { left: string; top: string }
  >),
};
