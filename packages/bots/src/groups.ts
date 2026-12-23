import { firstSortie, partySize, sortieSlots, sortieTo, sortiesOf } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { BALANCE, PLACE_RESOURCE } from "@o27/data";
import type { Order, ResourceId } from "@o27/data";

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

export function isGathering(state: PlayerState): boolean {
  return firstSortie(state, "expedition") !== null;
}
