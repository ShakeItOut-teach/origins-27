import { maxLevelOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, TextKey } from "@o27/data";
import { noteGesture } from "./gestures";
import { isInner, settlePlace } from "./tabs";
import type { Place, Rubric, Tab, TabsContext, Waiting } from "./tabs";
import { isVisible } from "./unlock";

/** Une page : un onglet, et la rubrique visée. */
type Home = readonly [Tab, Rubric];

/** La page d'un bâtiment, toujours à une rubrique. */
export interface HomePlace extends Place {
  readonly rubric: Rubric;
}

const HOMES: Readonly<Record<OrganelleId, readonly Home[]>> = {
  nucleus: [],
  mitochondrion: [],
  ribosome: [],
  nursery: [],
  vacuole: [["cell", "stock"]],
  cilia: [],
  golgi: [],
  lysosome: [],
  wall: [["stories", "defense"]],
  receptor: [],
  reticulum: [["evolve", "troops"]],
  plasmid: [
    ["evolve", "cell"],
    ["evolve", "genes"],
  ],
  symbiosome: [["cell", "chests"]],
  junctions: [["alliance", "news"]],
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

export function organelleWaiting(
  id: OrganelleId,
  waiting: Partial<Record<Rubric, Waiting>> = {},
): Waiting | undefined {
  const inner = HOMES[id].find(([, rubric]) => isInner(rubric));
  return inner === undefined ? undefined : waiting[inner[1]];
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
