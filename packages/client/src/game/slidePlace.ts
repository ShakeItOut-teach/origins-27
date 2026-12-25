import type { OrganelleId } from "@o27/data";
import type { RING_ORDER } from "../cell/slots";
import { isRecord } from "./read";

export type Movable = (typeof RING_ORDER)[number];

export interface Place {
  readonly x: number;
  readonly y: number;
}

export type Layout = Readonly<Partial<Record<OrganelleId, Place>>>;

const OLD_SIDE = 5;

function fromOldSpot(spot: number): Place | null {
  const along = (spot % OLD_SIDE) / OLD_SIDE;
  const sides: readonly Place[] = [
    { x: along, y: 0 },
    { x: 1, y: along },
    { x: 1 - along, y: 1 },
    { x: 0, y: 1 - along },
  ];
  return Number.isInteger(spot) ? (sides[Math.floor(spot / OLD_SIDE)] ?? null) : null;
}

const isShare = (value: unknown): value is number =>
  typeof value === "number" && value >= 0 && value <= 1;

export function readPlace(value: unknown): Place | null {
  if (typeof value === "number") return fromOldSpot(value);
  if (!isRecord(value) || !isShare(value.x) || !isShare(value.y)) return null;
  return { x: value.x, y: value.y };
}
