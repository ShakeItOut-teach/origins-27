/**
 * Rappeler un groupe parti chasser ou attaquer, tant qu'il n'est pas arrivé : l'énergie est
 * rendue, et il rentre à vide, d'autant plus vite qu'il était parti depuis peu.
 */
import type { GameEvent, OrderErrorCode, PlayerState } from "./types";
import { canCancelSortie, pickSortie, updateSortie } from "./sorties";
import { cancelReturnMs, refundedEnergy } from "./world";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

/** Rappeler le groupe n'est possible que tant qu'il n'a pas atteint la proie. */
export function cancelHunt(state: PlayerState, target?: string): Outcome {
  const hunt = pickSortie(state, "hunt", target, canCancelSortie);
  if ("error" in hunt) return hunt;
  if (state.now >= hunt.arrivesAt) return { error: "tooLate" };
  const returnsAt =
    state.now + cancelReturnMs(hunt.startedAt, 2 * hunt.arrivesAt - hunt.startedAt, state.now);
  return {
    state: updateSortie(
      { ...state, energy: refundedEnergy(state.energy, hunt.energy) },
      { ...hunt, returnsAt, cancelled: true },
    ),
    events: [{ type: "huntCancelled", at: state.now, prey: hunt.prey, returnsAt }],
  };
}

export function cancelRaid(state: PlayerState, target?: string): Outcome {
  const raid = pickSortie(state, "raid", target, canCancelSortie);
  if ("error" in raid) return raid;
  if (state.now >= raid.arrivesAt) return { error: "tooLate" };
  const returnsAt =
    state.now + cancelReturnMs(raid.startedAt, 2 * raid.arrivesAt - raid.startedAt, state.now);
  return {
    state: updateSortie(
      { ...state, energy: refundedEnergy(state.energy, raid.energy) },
      { ...raid, returnsAt, cancelled: true },
    ),
    events: [{ type: "raidCancelled", at: state.now, rival: raid.rival, returnsAt }],
  };
}
