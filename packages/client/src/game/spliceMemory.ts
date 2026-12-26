import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const LAST_SPLICE_KEY = "o27.derniere-transformation.v1";

export function readLastSplice(shelf: Shelf | null): TroopId | null {
  const saved = readJson(shelf, LAST_SPLICE_KEY);
  return TROOP_IDS.find((id) => id === saved) ?? null;
}

export function saveLastSplice(shelf: Shelf | null, troop: TroopId): boolean {
  return writeJson(shelf, LAST_SPLICE_KEY, troop);
}
