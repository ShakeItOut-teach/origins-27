import type { ResourceId } from "@o27/data";
import { awaitedFromHere } from "./auto-resume";
import { arrivalIn, cellsOut, placeOnArrival } from "./moves";
import { migrateOffer, playerCell } from "./ocean";
import { attackWarning } from "./protection";
import type { OceanCell, OrderErrorCode, PlayerState, Step } from "./types";

export type DescentRefusal = Extract<
  OrderErrorCode,
  "moving" | "deepest" | "leavingWater" | "underAttack" | "busy"
>;

export interface DescentOffer {
  readonly zone: number;
  readonly riseCost: Readonly<Record<ResourceId, number>>;
}

export function descentOffer(state: PlayerState): DescentOffer | null {
  const zone = state.zone - 1;
  const rise = zone < 0 ? null : migrateOffer({ ...state, zone }, state.now);
  return rise === null ? null : { zone, riseCost: rise.cost };
}

export function descentBlocked(state: PlayerState, attacked: boolean): DescentRefusal | null {
  if (state.move !== null) return "moving";
  if (state.zone <= 0) return "deepest";
  if (state.apex?.place === 0) return "leavingWater";
  if (attacked || attackWarning(state) !== null) return "underAttack";
  if (cellsOut(state)) return "busy";
  return null;
}

export function descentArrival(state: PlayerState): OceanCell | null {
  const offer = descentOffer(state);
  return offer === null ? null : arrivalIn(state, offer.zone);
}

export function leavesChosenCell(state: PlayerState): boolean {
  const here = playerCell(state);
  const back = arrivalIn(state, state.zone);
  return here.x !== back.x || here.y !== back.y;
}

export function descend(
  state: PlayerState,
  wanted: number,
  attacked: boolean,
): Step | { readonly error: OrderErrorCode } {
  const blocked = descentBlocked(state, attacked);
  const offer = descentOffer(state);
  if (blocked !== null || offer === null) return { error: blocked ?? "deepest" };
  const { zone } = offer;
  if (zone !== wanted) return { error: "otherZone" };
  const place = placeOnArrival(state, zone, arrivalIn(state, zone));
  return {
    state: awaitedFromHere({ ...state, zone, place }),
    events: [{ type: "migrated", at: state.now, zone }],
  };
}
