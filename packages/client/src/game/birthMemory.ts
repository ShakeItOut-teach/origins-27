import { TROOP_IDS } from "@o27/data";
import type { TroopId } from "@o27/data";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const LAST_BIRTH_KEY = "o27.derniere-naissance.v1";

export function readLastBirth(shelf: Shelf | null): TroopId | null {
  const saved = readJson(shelf, LAST_BIRTH_KEY);
  return TROOP_IDS.find((id) => id === saved) ?? null;
}

export function saveLastBirth(shelf: Shelf | null, troop: TroopId): boolean {
  return writeJson(shelf, LAST_BIRTH_KEY, troop);
}
