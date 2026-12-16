/**
 * Le rang de la terre ferme vu par l'écran (ADR 0115, décision 6) : « tous les bâtiments peuvent
 * être améliorés oui de +1 […] sauf pour le stockage qui double ». Le moteur décide (`upgradeBlock`,
 * `capacity`) ; ce module ne fait que lui poser la question pour la fiche d'un organite.
 */
import { capacity, onLand, plannedLevel, upgradeBlock } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { RESOURCE_IDS } from "@o27/data";
import type { OrganelleId, ResourceId } from "@o27/data";
import { noteGesture } from "./gestures";
import type { Place } from "./tabs";
import { isVisible } from "./unlock";

/** Vrai quand `level` est un rang que seule la terre ferme ouvre, et que ce joueur y est. */
export function isLandRank(state: PlayerState, id: OrganelleId, level: number): boolean {
  // Le même organite, pour une lignée restée sous la mer : ce rang lui serait refusé.
  const sea: PlayerState = { ...state, apex: null };
  return onLand(state) && upgradeBlock(sea, id, level - 1) === "needsLand";
}

/**
 * Ce que dit la fiche d'un organite au plus haut rang : sous la mer, le rang de plus et son chemin
 * (sortir des eaux) ; sinon, le plus haut niveau atteint. Tant que la course à l'APEX n'est pas
 * ouverte, la terre ferme n'existe pas à l'écran (règle F-03).
 */
export type TopRankNote =
  { readonly kind: "maxed" } | { readonly kind: "needsLand"; readonly level: number };

export function topRankNote(state: PlayerState, id: OrganelleId): TopRankNote {
  const planned = plannedLevel(state, id);
  const blocked = upgradeBlock(state, id, planned);
  if (blocked === "needsLand" && isVisible("apexRace", state.tier)) {
    return { kind: "needsLand", level: planned + 1 };
  }
  return { kind: "maxed" };
}

/** La réserve d'une ressource avant et après un rang de la Vacuole. */
export interface StorageRow {
  readonly resource: ResourceId;
  readonly now: number;
  readonly next: number;
}

/** Au rang de la terre ferme, la Vacuole double la réserve : de combien, avant l'achat. */
export function landStorage(state: PlayerState, id: OrganelleId, level: number): StorageRow[] {
  if (id !== "vacuole" || !isLandRank(state, id, level)) return [];
  const before: PlayerState = { ...state, organelles: { ...state.organelles, [id]: level - 1 } };
  const after: PlayerState = { ...state, organelles: { ...state.organelles, [id]: level } };
  return RESOURCE_IDS.map((resource) => ({
    resource,
    now: capacity(before, resource),
    next: capacity(after, resource),
  })).filter((row) => row.next > row.now);
}

/** La course à l'APEX : là où mène le refus « sortez des eaux ». */
export const APEX_RACE_PLACE: Place = { tab: "ranking", rubric: "apex" };

/** « Voir la course à l’APEX » touché : le geste est compté (règle C-17), puis la course s’ouvre. */
export function followApexRace(onGo: (place: Place) => void): void {
  noteGesture("landRankLink");
  onGo(APEX_RACE_PLACE);
}
