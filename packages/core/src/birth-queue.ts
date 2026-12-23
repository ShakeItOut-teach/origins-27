/**
 * La file des naissances (ADR 0096) : derrière le lot qui naît, des lots payés d'avance
 * attendent leur tour, dans l'ordre. Un ordre pour la même cellule fille que le dernier lot
 * grossit ce lot ; pour une autre, il ajoute un lot, tant que la file a de la place.
 * Sans dépendance aux ordres ni à l'annulation : `births.ts` et `undo-window.ts` s'en servent.
 */
import { BALANCE, RESOURCE_IDS, TRAIN_COUNT_MAX } from "@o27/data";
import type { ResourceId, TroopId } from "@o27/data";
import { lastBatch } from "./birth-tail";
import { birthsMs, trainMs } from "./hunt";
import type { PlayerState, QueuedTraining } from "./types";

type Paid = Readonly<Record<ResourceId, number>>;

/** Un lot de naissances tel que le joueur le voit : quoi, combien, et quand naît la dernière. */
export interface BirthBatch {
  readonly troop: TroopId;
  readonly count: number;
  /** Instant de la dernière naissance du lot. */
  readonly endsAt: number;
}

/** Le dernier lot peut-il prendre `count` cellules `troop` de plus ? */
function joinsLast(state: PlayerState, troop: TroopId, count: number): boolean {
  const last = lastBatch(state);
  return last !== null && last.troop === troop && last.count + count <= TRAIN_COUNT_MAX;
}

/** Vrai si un lot de plus trouve sa place derrière celui qui naît (ou si rien ne naît). */
export function birthQueueHasRoom(state: PlayerState): boolean {
  return state.training === null || state.trainingQueue.length < BALANCE.training.queueSize;
}

/** Vrai si `count` cellules `troop` trouvent leur place : rien ne naît, le dernier lot grossit, ou la file a de la place. */
export function birthQueueAccepts(state: PlayerState, troop: TroopId, count: number): boolean {
  return joinsLast(state, troop, count) || birthQueueHasRoom(state);
}

function addPaid(one: Paid, other: Paid): Record<ResourceId, number> {
  return Object.fromEntries(RESOURCE_IDS.map((id) => [id, one[id] + other[id]])) as Record<
    ResourceId,
    number
  >;
}

/**
 * Ajoute des cellules déjà payées au bout de la file : elles commencent à naître si rien ne
 * naît ; sinon le dernier lot grossit s'il est de la même sorte, ou un lot s'ajoute.
 * `birthQueueAccepts` a été vérifié avant.
 */
export function enqueueBirths(
  state: PlayerState,
  troop: TroopId,
  count: number,
  paid: Paid,
): PlayerState {
  const training = state.training;
  if (training === null) {
    return {
      ...state,
      training: { troop, remaining: count, nextAt: state.now + trainMs(state, troop) },
    };
  }
  const queue = state.trainingQueue;
  const last = queue.at(-1);
  if (!joinsLast(state, troop, count)) {
    return { ...state, trainingQueue: [...queue, { troop, count, paid }] };
  }
  if (last === undefined) {
    return { ...state, training: { ...training, remaining: training.remaining + count } };
  }
  const grown: QueuedTraining = {
    troop,
    count: last.count + count,
    paid: addPaid(last.paid, paid),
  };
  return { ...state, trainingQueue: [...queue.slice(0, -1), grown] };
}

/** Le lot qui naissait est fini à l'instant `at` : le suivant de la file commence, s'il y en a un. */
export function nextBatch(state: PlayerState, at: number): PlayerState {
  const [next, ...rest] = state.trainingQueue;
  if (next === undefined) return { ...state, training: null };
  return {
    ...state,
    training: { troop: next.troop, remaining: next.count, nextAt: at + trainMs(state, next.troop) },
    trainingQueue: rest,
  };
}

/** Retire `count` cellules du bout de la file, qui avaient coûté `paid` (l'annulation). */
export function dropLastBirths(state: PlayerState, count: number, paid: Paid): PlayerState {
  const queue = state.trainingQueue;
  const last = queue.at(-1);
  if (last !== undefined) {
    const left = last.count - count;
    // Ce que le lot garde payé une fois les cellules annulées retirées : le reste de son prix.
    const stillPaid = Object.fromEntries(
      RESOURCE_IDS.map((id) => [id, Math.max(0, last.paid[id] - paid[id])]),
    ) as Record<ResourceId, number>;
    const kept: QueuedTraining[] = left > 0 ? [{ ...last, count: left, paid: stillPaid }] : [];
    return { ...state, trainingQueue: [...queue.slice(0, -1), ...kept] };
  }
  const training = state.training;
  if (training === null) return state;
  const left = training.remaining - count;
  return { ...state, training: left > 0 ? { ...training, remaining: left } : null };
}

/** Les lots, celui qui naît puis ceux qui attendent, et l'instant où chacun finit. */
export function birthSchedule(state: PlayerState): readonly BirthBatch[] {
  const training = state.training;
  if (training === null) return [];
  let endsAt = training.nextAt + (training.remaining - 1) * trainMs(state, training.troop);
  const batches: BirthBatch[] = [{ troop: training.troop, count: training.remaining, endsAt }];
  for (const lot of state.trainingQueue) {
    endsAt += birthsMs(state, lot.troop, lot.count);
    batches.push({ troop: lot.troop, count: lot.count, endsAt });
  }
  return batches;
}

/**
 * L'instant où les `count` dernières cellules ajoutées commencent à naître : la naissance après
 * laquelle le dernier lot en garde moins. `null` si rien ne naît.
 */
export function lastBirthsStartAt(state: PlayerState, count: number): number | null {
  const last = birthSchedule(state).at(-1);
  if (last === undefined) return null;
  return last.endsAt - (count - 1) * trainMs(state, last.troop);
}
