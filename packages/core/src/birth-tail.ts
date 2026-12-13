/**
 * Le bout de la file des naissances (ADR 0096), sans rien calculer de durée : de quoi savoir si
 * les dernières cellules ajoutées attendent encore. À part de `birth-queue.ts` pour que la
 * fenêtre d'annulation, dont dépendent les évolutions, ne dépende pas des durées de naissance.
 */
import type { TroopId } from "@o27/data";
import type { PlayerState } from "./types";

/** Le lot au bout de la file : le dernier qui attend, ou celui qui naît ; `null` si rien ne naît. */
export function lastBatch(
  state: PlayerState,
): { readonly troop: TroopId; readonly count: number } | null {
  const last = state.trainingQueue.at(-1);
  if (last !== undefined) return last;
  const training = state.training;
  return training === null ? null : { troop: training.troop, count: training.remaining };
}

/**
 * Ce qu'on vient d'ajouter (`count` cellules `troop`) n'a pas commencé à naître : le dernier lot
 * est toujours de cette sorte et en garde au moins autant. Les cellules d'un lot naissent dans
 * l'ordre : les dernières ajoutées sont les dernières à naître.
 */
export function lastBirthsWaiting(state: PlayerState, troop: string, count: number): boolean {
  const last = lastBatch(state);
  return last !== null && last.troop === troop && last.count >= count;
}
