import {
  capacity,
  firstSortie,
  gatherOffer,
  partySize,
  playerDeposits,
  sortieSlots,
  sortieTo,
  sortiesOf,
} from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, PLACE_RESOURCE } from "@o27/data";
import type { Order, ResourceId } from "@o27/data";

const LONGEST_TRIP_MS = 20 * 60_000;

export function strikes(state: PlayerState, now: number): readonly Order[] {
  const fighting = (sortie: {
    readonly arrivesAt: number;
    readonly outcome: unknown;
    readonly cancelled: boolean;
  }): boolean => sortie.outcome === null && !sortie.cancelled && now >= sortie.arrivesAt;
  return [
    ...sortiesOf(state, "hunt")
      .filter(fighting)
      .map((hunt) => ({ type: "strikeHunt" as const, target: hunt.prey })),
    ...sortiesOf(state, "raid")
      .filter(fighting)
      .map((raid) => ({ type: "strikeRaid" as const, target: raid.rival })),
  ];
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

export function onTheWay(state: PlayerState, resource: ResourceId): number {
  return sortiesOf(state, "expedition")
    .filter((trip) => !trip.cancelled && PLACE_RESOURCE[trip.kind] === resource)
    .reduce((sum, trip) => sum + trip.loot, 0);
}

function freeRoom(state: PlayerState): (resource: ResourceId) => number {
  const known = new Map<ResourceId, number>();
  return (resource) => {
    const found = known.get(resource);
    if (found !== undefined) return found;
    const room = capacity(state, resource) - state.resources[resource] - onTheWay(state, resource);
    known.set(resource, room);
    return room;
  };
}

export function bestDeposit(state: PlayerState, now: number): string | null {
  if (state.energy < BALANCE.ocean.deposit.energy) return null;
  const room = freeRoom(state);
  let best: { readonly id: string; readonly value: number } | null = null;
  for (const deposit of playerDeposits(state, now)) {
    const least = best?.value ?? 0;
    const free = room(PLACE_RESOURCE[deposit.kind]);
    if (free <= least || deposit.zone > state.zone) continue;
    if (!isOpenTarget(state, deposit.id, now)) continue;
    const offer = gatherOffer(state, deposit, now);
    const value = offer.durationMs > LONGEST_TRIP_MS ? 0 : Math.min(offer.loot, free);
    if (value > least) best = { id: deposit.id, value };
  }
  return best?.id ?? null;
}

export function isGathering(state: PlayerState): boolean {
  return firstSortie(state, "expedition") !== null;
}
