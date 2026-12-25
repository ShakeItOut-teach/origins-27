import { birthUpkeep, maxSpliced, spliceOffer, spliceTop } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, TROOP_IDS } from "@o27/data";
import type { Order, TroopId } from "@o27/data";
import { payable } from "./habits";
import { PORTER } from "./raider";

const HOUR_MS = 3_600_000;
const AWAKE_MS = 16 * HOUR_MS;

export function plannedUpkeep(state: PlayerState): number {
  return birthUpkeep(state, null, 0).perHour / HOUR_MS;
}

function oldest(state: PlayerState): TroopId | null {
  const ready = TROOP_IDS.filter(
    (id) => id !== PORTER && state.troops[id] > 0 && spliceTop(state, id) !== null,
  );
  return ready.reduce<TroopId | null>((best, id) => {
    if (best === null) return id;
    const younger = BALANCE.troops[id].rank - BALANCE.troops[best].rank;
    return younger < 0 || (younger === 0 && state.troops[id] > state.troops[best]) ? id : best;
  }, null);
}

export function spliceOrders(
  state: PlayerState,
  profile: { readonly sessionsPerDay: number },
  budget: number,
): readonly Order[] {
  if (state.organelles.spliceosome === 0 || state.splicing !== null) return [];
  const troop = oldest(state);
  const into = troop === null ? null : spliceTop(state, troop);
  if (troop === null || into === null) return [];
  const food = (budget - plannedUpkeep(state)) / BALANCE.troopUpkeep.milliPerSecond;
  const { upkeep } = BALANCE.troops[into];
  if (payable(state, into) <= Math.floor(food / upkeep)) return [];
  const fed = Math.floor(food / (upkeep - BALANCE.troops[troop].upkeep));
  const away = AWAKE_MS / profile.sessionsPerDay;
  const inTime = Math.floor(away / spliceOffer(state, troop, into, 1).durationMs);
  const count = Math.min(fed, inTime, maxSpliced(state, troop, into));
  return count > 0 ? [{ type: "transformTroop", troop, into, count }] : [];
}
