/** Les accélérateurs : le chantier ou l'évolution en cours finit plus tôt. */
import { BALANCE } from "@o27/data";
import type { BoostTarget } from "@o27/data";
import type { OrderErrorCode, PlayerState, Step } from "./types";

/** Dépenser un accélérateur : le chantier ou l'évolution en cours finit plus tôt. */
export function useBoost(
  state: PlayerState,
  target: BoostTarget,
): Step | { readonly error: OrderErrorCode } {
  if (state.boosts <= 0) return { error: "noBoost" };
  const running = target === "construction" ? state.construction : state.research;
  if (running === null) return { error: "nothingToBoost" };
  const savedMs = Math.min(Math.max(0, running.endsAt - state.now), BALANCE.boost.minutes * 60_000);
  const endsAt = running.endsAt - savedMs;
  const boosts = state.boosts - 1;
  return {
    state:
      target === "construction" && state.construction !== null
        ? { ...state, boosts, construction: { ...state.construction, endsAt } }
        : state.research !== null
          ? { ...state, boosts, research: { ...state.research, endsAt } }
          : state,
    events: [{ type: "boostUsed", at: state.now, target, savedMs }],
  };
}
