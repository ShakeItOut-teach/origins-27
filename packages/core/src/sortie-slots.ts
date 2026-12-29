import { advance } from "./advance";
import { sortieRefused, sortieRoom, sortieTo, sortiesOf } from "./sorties";
import type { SortieRoom } from "./sorties";
import type { PlayerState } from "./types";

export interface SortieSlots extends SortieRoom {
  readonly nextBackAt: number | null;
}

export type SortieRefusal =
  | { readonly reason: "sameTarget"; readonly backAt: number }
  | { readonly reason: "sortiesFull"; readonly places: number; readonly backAt: number };

const firstBack = (state: PlayerState): number =>
  Math.min(...state.sorties.map((sortie) => sortie.returnsAt));

const leavesAgain = (state: PlayerState): boolean =>
  state.sorties.every((sortie) => sortie.type === "expedition" && sortie.auto === true);

function nextFreeAt(state: PlayerState): number | null {
  if (state.sorties.length === 0) return null;
  let current = state;
  let back = firstBack(current);
  while (state.autoHarvest && back > current.now) {
    current = advance(current, back).state;
    if (current.now < back || current.sorties.length < state.sorties.length) return back;
    if (leavesAgain(current)) return null;
    back = firstBack(current);
  }
  return back;
}

export function sortieSlots(state: PlayerState): SortieSlots {
  return { ...sortieRoom(state), nextBackAt: nextFreeAt(state) };
}

export function harvestLeavesAgain(state: PlayerState): boolean {
  const [next] = sortiesOf(state, "expedition")
    .filter((trip) => !trip.cancelled)
    .sort(
      (one, other) =>
        Number(other.auto === true) - Number(one.auto === true) || one.returnsAt - other.returnsAt,
    );
  if (!state.autoHarvest || next === undefined) return false;
  return sortiesOf(advance(state, next.returnsAt).state, "expedition").some(
    (trip) => trip.auto === true && trip.startedAt === next.returnsAt,
  );
}

export function sortieRefusal(state: PlayerState, target: string): SortieRefusal | null {
  const reason = sortieRefused(state, target);
  if (reason === null) return null;
  const same = sortieTo(state, target);
  if (same !== null) return { reason: "sameTarget", backAt: same.returnsAt };
  const { total, nextBackAt } = sortieSlots(state);
  return { reason: "sortiesFull", places: total, backAt: nextBackAt ?? state.now };
}
