/**
 * Rappeler un groupe parti chasser ou attaquer, tant qu'il n'est pas arrivé : l'énergie est
 * rendue, et il rentre à vide, d'autant plus vite qu'il était parti depuis peu.
 */
import { refundedEnergy } from "./energy";
import type { GameEvent, OrderErrorCode, PlayerState } from "./types";
import { canCancelSortie, pickSortie, updateSortie } from "./sorties";
import type { GroupSortie } from "./sorties";
import { cancelReturnMs } from "./world";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

function recalled(
  state: PlayerState,
  group: GroupSortie,
  event: (returnsAt: number) => GameEvent,
): Outcome {
  const { startedAt, arrivesAt } = group;
  if (state.now >= arrivesAt) return { error: "tooLate" };
  const returnsAt = state.now + cancelReturnMs(startedAt, 2 * arrivesAt - startedAt, state.now);
  return {
    state: updateSortie(
      { ...state, energy: refundedEnergy(state.energy, group.energy) },
      { ...group, returnsAt, cancelled: true },
    ),
    events: [event(returnsAt)],
  };
}

export function cancelHunt(state: PlayerState, target?: string): Outcome {
  const hunt = pickSortie(state, "hunt", target, canCancelSortie);
  if ("error" in hunt) return hunt;
  const { prey } = hunt;
  return recalled(state, hunt, (returnsAt) => ({
    type: "huntCancelled",
    at: state.now,
    prey,
    returnsAt,
  }));
}

export function cancelRaid(state: PlayerState, target?: string): Outcome {
  const raid = pickSortie(state, "raid", target, canCancelSortie);
  if ("error" in raid) return raid;
  const { rival } = raid;
  return recalled(state, raid, (returnsAt) => ({
    type: "raidCancelled",
    at: state.now,
    rival,
    returnsAt,
  }));
}
