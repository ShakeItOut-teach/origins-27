import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { partySize } from "./hunt";
import type { Party } from "./hunt";
import type { PlayerState } from "./types";

export function missingTroops(state: PlayerState, party: Party): boolean {
  return partySize(party) === 0 || TROOP_IDS.some((id) => party[id] > state.troops[id]);
}

export function troopsLeft(state: PlayerState, party: Party): Record<TroopId, number> {
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] -= party[id];
  return troops;
}
