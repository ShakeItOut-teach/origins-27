import {
  canStrikeSortie,
  cellDistance,
  firstSortie,
  gatherOffer,
  harvestRoom,
  oceanDeposits,
  partySize,
  playerCell,
  playerDeposits,
  sortieSlots,
  sortieTo,
  sortiesOf,
  strikeOrder,
  troopForce,
} from "@o27/core";
import type { Deposit, PlayerState } from "@o27/core";
import { BALANCE, PLACE_RESOURCE } from "@o27/data";
import type { Order } from "@o27/data";

const LONGEST_TRIP_MS = 20 * 60_000;

export function strikes(state: PlayerState): readonly Order[] {
  return [...sortiesOf(state, "hunt"), ...sortiesOf(state, "raid")]
    .filter((sortie) => canStrikeSortie(sortie, state.now))
    .map((sortie) => strikeOrder(state, sortie));
}

export function canSendGroup(state: PlayerState): boolean {
  return sortieSlots(state).free > 0 && partySize(state.troops) > 0;
}

export function canGather(state: PlayerState): boolean {
  const trips = sortiesOf(state, "expedition").length;
  return sortieSlots(state).free > 0 && trips < BALANCE.sorties.places - 1;
}

export function isOpenTarget(state: PlayerState, target: string, now: number): boolean {
  return (state.placeReadyAt[target] ?? 0) <= now && sortieTo(state, target) === null;
}

export function bestDeposit(state: PlayerState, now: number): string | null {
  if (state.energy < BALANCE.ocean.deposit.energy) return null;
  const room = {
    sugar: harvestRoom(state, "sugar"),
    bricks: harvestRoom(state, "bricks"),
    proteins: harvestRoom(state, "proteins"),
  };
  let best: { readonly id: string; readonly value: number } | null = null;
  for (const deposit of playerDeposits(state, now)) {
    const least = best?.value ?? 0;
    const free = room[PLACE_RESOURCE[deposit.kind]];
    if (free <= least || deposit.zone > state.zone) continue;
    if (!isOpenTarget(state, deposit.id, now)) continue;
    const offer = gatherOffer(state, deposit, now);
    const value = offer.durationMs > LONGEST_TRIP_MS ? 0 : Math.min(offer.loot, free);
    if (value > least) best = { id: deposit.id, value };
  }
  return best?.id ?? null;
}

export function nearestDeposit(state: PlayerState, now: number): Deposit | null {
  const home = playerCell(state);
  const [nearest] = oceanDeposits(state.worldSeed, now, state.seasonStart)
    .filter((deposit) => deposit.zone <= state.zone && isOpenTarget(state, deposit.id, now))
    .sort((one, other) => cellDistance(home, one) - cellDistance(home, other));
  return nearest ?? null;
}

export function cellsLeft(state: PlayerState): number {
  return troopForce(state).count;
}

export function isGathering(state: PlayerState): boolean {
  return firstSortie(state, "expedition") !== null;
}
