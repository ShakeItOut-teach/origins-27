/**
 * Rappeler un groupe parti chasser ou attaquer, tant qu'il n'est pas arrivé : l'énergie est
 * rendue, et il rentre à vide, d'autant plus vite qu'il était parti depuis peu.
 */
import type { GameEvent, OrderErrorCode, PlayerState } from "./types";
import { cancelReturnMs, refundedEnergy } from "./world";

type Outcome =
  | { readonly state: PlayerState; readonly events: readonly GameEvent[] }
  | { readonly error: OrderErrorCode };

/** Rappeler le groupe n'est possible que tant qu'il n'a pas atteint la proie. */
export function cancelHunt(state: PlayerState): Outcome {
  const hunt = state.hunt;
  if (hunt === null || hunt.cancelled) return { error: "noHunt" };
  if (state.now >= hunt.arrivesAt) return { error: "tooLate" };
  const returnsAt =
    state.now + cancelReturnMs(hunt.startedAt, 2 * hunt.arrivesAt - hunt.startedAt, state.now);
  return {
    state: {
      ...state,
      energy: refundedEnergy(state.energy, hunt.energy),
      hunt: { ...hunt, returnsAt, cancelled: true },
    },
    events: [{ type: "huntCancelled", at: state.now, returnsAt }],
  };
}

export function cancelRaid(state: PlayerState): Outcome {
  const raid = state.raid;
  if (raid === null || raid.cancelled) return { error: "noRaid" };
  if (state.now >= raid.arrivesAt) return { error: "tooLate" };
  const returnsAt =
    state.now + cancelReturnMs(raid.startedAt, 2 * raid.arrivesAt - raid.startedAt, state.now);
  return {
    state: {
      ...state,
      energy: refundedEnergy(state.energy, raid.energy),
      raid: { ...raid, returnsAt, cancelled: true },
    },
    events: [{ type: "raidCancelled", at: state.now, returnsAt }],
  };
}
