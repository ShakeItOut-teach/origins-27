/**
 * La page de chaque bâtiment (ADR 0104, décision 3A ; ADR 0125) : toucher un bâtiment bâti dans
 * la cellule mène tout droit à ce qu'il abrite. En arrivant, un bandeau en haut de la page dit
 * son nom et son niveau ; le toucher ouvre sa fiche, où on le monte. Seules les pages déjà
 * ouvertes sont proposées (complexité progressive) : sans page, le toucher ouvre la fiche.
 */
import { maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { OrganelleId, TextKey } from "@o27/data";
import { noteGesture } from "./gestures";
import { settlePlace } from "./tabs";
import type { Place, Rubric, Tab, TabsContext } from "./tabs";
import { isVisible } from "./unlock";

/** Une page : un onglet, et la rubrique visée. */
type Home = readonly [Tab, Rubric];

/** La page d'un bâtiment, toujours à une rubrique. */
export interface HomePlace extends Place {
  readonly rubric: Rubric;
}

/**
 * La table de l'ADR 0104, dans l'ordre où les chercher : le Noyau, la Mitochondrie, le Ribosome
 * et le Centrosome n'ont que leur fiche. Les Cils, l'appareil de Golgi et le Lysosome mènent à la
 * carte de l'océan, jamais à ses événements ou à son calendrier (ADR 0125).
 */
const HOMES: Readonly<Record<OrganelleId, readonly Home[]>> = {
  nucleus: [],
  mitochondrion: [],
  ribosome: [],
  nursery: [],
  vacuole: [["heroes", "stock"]],
  cilia: [["map", "chart"]],
  golgi: [["map", "chart"]],
  lysosome: [["map", "chart"]],
  wall: [["stories", "defense"]],
  receptor: [["map", "rivals"]],
  reticulum: [["cell", "troops"]],
  // Avant les évolutions, ses gènes.
  plasmid: [
    ["cell", "cell"],
    ["cell", "genes"],
  ],
  symbiosome: [["heroes", "chests"]],
  junctions: [["more", "news"]],
};

/**
 * La page où mène ce bâtiment à ce niveau : sa première page ouverte. `null` quand il n'en a
 * pas, qu'aucune n'est ouverte, ou qu'il n'est pas encore bâti (sa fiche le bâtit).
 */
export function buildingPage(
  id: OrganelleId,
  level: number,
  context: TabsContext,
): HomePlace | null {
  if (level <= 0) return null;
  for (const [tab, rubric] of HOMES[id]) {
    const shown = settlePlace({ tab, rubric }, context);
    if (shown.tab === tab && shown.rubric === rubric) return { tab, rubric };
  }
  return null;
}

/** Une arrivée : le bâtiment touché, et la page où il a mené. */
export interface Arrival {
  readonly id: OrganelleId;
  readonly place: Place;
}

/** Ce que fait le toucher d'un bâtiment : ouvrir un onglet à sa rubrique, ou une fiche. */
export interface TouchWays {
  readonly go: (tab: Tab, rubric: Rubric) => void;
  readonly open: (id: OrganelleId) => void;
}

/**
 * Un bâtiment touché dans la cellule : il mène à sa page, compté (règle C-17), et rend
 * l'arrivée ; sans page, il ouvre sa fiche, comme avant, et rend `null`.
 */
export function touchBuilding(
  state: PlayerState,
  id: OrganelleId,
  ways: TouchWays,
): Arrival | null {
  const context = { tier: state.tier, inAlliance: state.alliance !== null };
  const place = buildingPage(id, state.organelles[id], context);
  if (place === null) {
    ways.open(id);
    return null;
  }
  noteGesture("buildingToHome");
  ways.go(place.tab, place.rubric);
  return { id, place };
}

export function heroesPage(state: PlayerState, id: OrganelleId): HomePlace | null {
  if (BALANCE.organelles[id].effect.kind !== "heroHouse") return null;
  return buildingPage(id, state.organelles[id], {
    tier: state.tier,
    inAlliance: state.alliance !== null,
  });
}

/** L'arrivée encore montrée : seulement sur la page où le bâtiment a mené. */
export function arrivalHere(arrival: Arrival | null, here: Place): Arrival | null {
  if (arrival === null) return null;
  return arrival.place.tab === here.tab && arrival.place.rubric === here.rubric ? arrival : null;
}

/** Le bandeau d'arrivée touché : il est compté (règle C-17), puis ouvre la fiche du bâtiment. */
export function followArrival(id: OrganelleId, open: (id: OrganelleId) => void): void {
  noteGesture("arrivalBand");
  open(id);
}

/** Le verbe du bandeau : « Améliorer » ; au plus haut niveau, la fiche ne fait que s'ouvrir. */
export function arrivalVerb(state: PlayerState, id: OrganelleId): TextKey {
  const canRise =
    isVisible("upgradeButton", state.tier) && state.organelles[id] < maxLevelOf(state, id);
  return canRise ? "action.upgrade" : "building.arrivalOpen";
}
