import type { PlayerState } from "@o27/core";
import { isRecord } from "./read";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const MAP_MEMORY_KEY = "o27.carte.v1";

export interface MapMemory {
  readonly zone: number | null;
  readonly world: boolean;
  readonly game: number | null;
}

export type MapPlace = Pick<PlayerState, "zone" | "seed">;

export const MAP_MEMORY_DEFAULT: MapMemory = { zone: null, world: false, game: null };

export function readMapMemory(shelf: Shelf | null): MapMemory {
  const raw = readJson(shelf, MAP_MEMORY_KEY);
  if (!isRecord(raw)) return MAP_MEMORY_DEFAULT;
  const { zone, game } = raw;
  return {
    zone: typeof zone === "number" && Number.isInteger(zone) && zone >= 0 ? zone : null,
    world: raw.world === true,
    game: typeof game === "number" && Number.isFinite(game) ? game : null,
  };
}

export function saveMapMemory(shelf: Shelf | null, memory: MapMemory): boolean {
  return writeJson(shelf, MAP_MEMORY_KEY, memory);
}

export function nextMapMemory(memory: MapMemory, place: MapPlace, world: boolean): MapMemory {
  const { zone, seed: game } = place;
  const highest = memory.game === game ? Math.max(memory.zone ?? zone, zone) : zone;
  return { zone: highest, world, game };
}

export function sameMapMemory(one: MapMemory, other: MapMemory): boolean {
  return one.zone === other.zone && one.world === other.world && one.game === other.game;
}

export type MapMoment =
  | { readonly type: "ascent"; readonly from: number; readonly to: number }
  | { readonly type: "ocean" }
  | null;

export function mapMoment(memory: MapMemory, place: MapPlace, world: boolean): MapMoment {
  const { zone, seed } = place;
  if (memory.zone === null || (memory.game !== null && memory.game !== seed)) return null;
  if (world && !memory.world) return { type: "ocean" };
  if (zone > memory.zone) return { type: "ascent", from: memory.zone, to: zone };
  return null;
}
