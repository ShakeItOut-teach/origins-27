import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { partyOf, partySize } from "./hunt";
import type { Party } from "./hunt";
import type { OrderErrorCode, PlayerState, Step } from "./types";
import { troopRole } from "./troop-role";

type Home = Pick<PlayerState, "troops" | "guards">;

export function freeTroops({ troops, guards }: Home): Record<TroopId, number> {
  const free = partyOf();
  for (const id of TROOP_IDS) free[id] = Math.max(0, troops[id] - guards[id]);
  return free;
}

export function withoutGuards(state: PlayerState): PlayerState {
  return partySize(state.guards) === 0
    ? state
    : { ...state, troops: freeTroops(state), guards: partyOf() };
}

export function keepGuards(state: PlayerState): PlayerState {
  const { troops, guards } = state;
  if (TROOP_IDS.every((id) => guards[id] <= troops[id])) return state;
  const kept = partyOf();
  for (const id of TROOP_IDS) kept[id] = Math.min(guards[id], troops[id]);
  return { ...state, guards: kept };
}

export function placeGuards(
  state: PlayerState,
  party: Party,
): Step | { readonly error: OrderErrorCode } {
  if (TROOP_IDS.some((id) => party[id] > state.troops[id])) return { error: "noTroops" };
  return { state: { ...state, guards: partyOf(party) }, events: [] };
}

export function bestGuards({ troops }: Pick<PlayerState, "troops">): Record<TroopId, number> {
  const best = partyOf();
  for (const id of TROOP_IDS) if (troopRole(id) === "guard") best[id] = troops[id];
  if (partySize(best) > 0) return best;
  for (const id of TROOP_IDS) best[id] = Math.ceil(troops[id] / 3);
  return best;
}
