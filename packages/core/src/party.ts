import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { freeTroops } from "./guards";
import { partySize } from "./hunt";
import type { Party } from "./hunt";
import type { PlayerState } from "./types";

export function missingTroops(state: PlayerState, party: Party): boolean {
  const free = freeTroops(state);
  return partySize(party) === 0 || TROOP_IDS.some((id) => party[id] > free[id]);
}

export function troopsLeft(state: PlayerState, party: Party): Record<TroopId, number> {
  const troops = { ...state.troops };
  for (const id of TROOP_IDS) troops[id] -= party[id];
  return troops;
}
