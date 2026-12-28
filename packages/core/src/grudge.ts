import { BALANCE } from "@o27/data";
import { isRivalId } from "./places";
import { HOUR_MS } from "./types";

export function grudgeEndsAt(reopensAt: number): number {
  return reopensAt + BALANCE.rivals.grudgeHours * HOUR_MS;
}

export function placeKeptUntil(id: string, readyAt: number): number {
  return isRivalId(id) ? grudgeEndsAt(readyAt) : readyAt;
}
