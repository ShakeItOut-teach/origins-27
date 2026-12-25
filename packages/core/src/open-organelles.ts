import { BALANCE, RETIRED_ORGANELLES } from "@o27/data";
import type { OrganelleId } from "@o27/data";
import type { PlayerState } from "./types";

export function awaitsRank(state: Pick<PlayerState, "troopRank">, organelle: OrganelleId): boolean {
  return (BALANCE.organelles[organelle].troopRank ?? 1) > state.troopRank;
}

export function organelleOpen(
  state: Pick<PlayerState, "tier" | "troopRank">,
  organelle: OrganelleId,
): boolean {
  return (
    BALANCE.organelles[organelle].tier <= state.tier &&
    !awaitsRank(state, organelle) &&
    !RETIRED_ORGANELLES.includes(organelle)
  );
}
