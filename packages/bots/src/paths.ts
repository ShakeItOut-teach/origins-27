/**
 * Les robots et les 27 chemins (RJ-04) : quelle branche ils prennent, et quelles cellules de
 * branche ils font naître. La fourche n'est pas ouverte en ligne : un robot ne la joue qu'avec
 * l'aperçu (`paths: true`), que le serveur ne passe jamais. Sans lui, rien ne change.
 */
import { BALANCE, PATH_FORKS, PATH_IDS } from "@o27/data";
import type { Order, PathFork, PathId, TroopId } from "@o27/data";
import { chosenPaths, troopUnlocked } from "@o27/core";
import type { PlayerState } from "@o27/core";

/** Les branches d'une fourche, dans l'ordre de la liste. */
function branchesOf(fork: PathFork): readonly PathId[] {
  return PATH_IDS.filter((id) => {
    // En texte : tant qu'une seule fourche existe, le type ne voit pas d'autre cas.
    const home: string = BALANCE.paths.branches[id].fork;
    return home === fork;
  });
}

/**
 * La branche d'un robot à une fourche : un chiffre de sa graine en base 3, un par fourche. Des
 * graines qui se suivent prennent ainsi les trois branches à tour de rôle.
 */
export function robotPath(seed: number, fork: PathFork): PathId {
  const choices = branchesOf(fork);
  const digit = Math.floor(seed / choices.length ** PATH_FORKS.indexOf(fork)) % choices.length;
  return choices[digit] ?? PATH_IDS[0];
}

/** Le choix à faire maintenant : la première fourche ouverte que le robot n'a pas tranchée. */
export function pathOrder(state: PlayerState, seed: number, preview: boolean): Order | null {
  if (!preview) return null;
  const fork = PATH_FORKS.find(
    (entry) => state.paths[entry] === null && state.tier >= BALANCE.paths.forks[entry].tier,
  );
  return fork === undefined ? null : { type: "choosePath", path: robotPath(seed, fork) };
}

/**
 * La cellule à faire naître : une naissance sur deux au rang de la fourche (le même entretien),
 * celle de sa branche à la place de celle qu'il aurait choisie, tant qu'il en a moins que de
 * celle-ci. Aux autres rangs, rien ne change (spécification des 27 chemins, partie 9).
 */
export function withPathTroop(state: PlayerState, troop: TroopId): TroopId {
  const mine = chosenPaths(state).breath;
  if (mine === null) return troop;
  const own = BALANCE.paths.branches[mine].troop;
  const sameRank = BALANCE.troops[own].upkeep === BALANCE.troops[troop].upkeep;
  return sameRank && troopUnlocked(state, own) && state.troops[own] < state.troops[troop]
    ? own
    : troop;
}
