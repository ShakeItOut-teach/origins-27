import { BALANCE } from "@o27/data";
import { isRivalId } from "./places";

const HOUR_MS = 3_600_000;

export function grudgeEndsAt(reopensAt: number): number {
  return reopensAt + BALANCE.rivals.grudgeHours * HOUR_MS;
}

export function placeKeptUntil(id: string, readyAt: number): number {
  return isRivalId(id) ? grudgeEndsAt(readyAt) : readyAt;
}
