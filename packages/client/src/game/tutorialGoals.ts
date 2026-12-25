/**
 * Ce que la partie montre déjà fait (ADR 0068) : le but de certains tutos se lit dans l'état du
 * joueur. Un tuto dont le but est atteint se valide aussitôt, qu'il commence ou qu'il soit en
 * cours, où que le joueur l'ait fait (depuis la carte, le prochain pas, une autre fiche) : il ne
 * demande jamais de bâtir ce qui est déjà bâti ou en chantier. Et un geste qui ne mène pas au
 * but (le bouton d'une autre fiche) ne le valide pas. Aucune règle ici : on lit l'état.
 */
import { applyOrder, firstSortie } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { OrganelleId, TutorialId } from "@o27/data";

/** L'organite est bâti au moins à ce niveau, en chantier, ou en file. */
function reaches(state: PlayerState, id: OrganelleId, level: number): boolean {
  return (
    state.organelles[id] >= level ||
    state.construction?.organelle === id ||
    state.buildQueue.some((entry) => entry.organelle === id)
  );
}

const anyTroop = (state: PlayerState): boolean =>
  Object.values(state.troops).some((count) => count > 0);

/** Le premier coffre d’arrivée est ouvert, d’où qu’on l’ait ouvert (ADR 0147). */
export function arrivalChestOpened(state: Pick<PlayerState, "heroes">): boolean {
  return state.heroes.arrival < HEROES.arrivalChests;
}

/**
 * « Espionner » n'est pas ici : l'état ne garde que les espionnages réussis, et les oublie à
 * l'expiration. Une sonde envoyée, même perdue, le finit par son événement (`DONE_BY`).
 */
const GOALS: Partial<Readonly<Record<TutorialId, (state: PlayerState) => boolean>>> = {
  Heroes: arrivalChestOpened,
  Build: (state) =>
    state.counters.organellesBuilt > 0 ||
    state.construction !== null ||
    state.buildQueue.length > 0,
  Mutate: (state) => state.counters.mutationsChosen > 0,
  Bricks: (state) => reaches(state, "ribosome", 1),
  Nucleus: (state) => reaches(state, "nucleus", 2),
  Expedition: (state) =>
    firstSortie(state, "expedition") !== null || state.counters.mapHarvests > 0,
  Divide: (state) => state.training !== null || state.trainingQueue.length > 0 || anyTroop(state),
  Hunt: (state) => firstSortie(state, "hunt") !== null || state.counters.huntsWon > 0,
  AutoHarvest: (state) => state.autoHarvest,
  BuildQueue: (state) => state.buildQueue.length > 0,
  // Son propre pillage en route ; pas `rivalFights`, qui compte aussi les attaques subies. Le
  // départ lui-même finit le tuto par son événement (`DONE_BY`, `tutorialRun.ts`).
  Attack: (state) => firstSortie(state, "raid") !== null,
  Night: (state) => state.nightStart !== null,
  RankTwo: (state) => state.troopRank > 1 || state.rankResearch !== null,
};

/** Le but de ce tuto est-il atteint ? `null` : son but ne se lit pas dans la partie. */
export function tutorialGoal(id: TutorialId, state: PlayerState): boolean | null {
  const goal = GOALS[id];
  return goal === undefined ? null : goal(state);
}

export function tutorialTimely(id: TutorialId, state: PlayerState): boolean {
  return (
    id !== "RankTwo" ||
    tutorialGoal(id, state) === true ||
    applyOrder(state, { type: "researchRank" }, state.now).ok
  );
}
