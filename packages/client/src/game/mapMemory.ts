import type { PlayerState } from "@o27/core";
import { isRecord } from "./read";
import { readJson, writeJson } from "./shelf";
import type { Shelf } from "./shelf";

export const MAP_MEMORY_KEY = "o27.carte.v1";

export interface MapMemory {
  readonly zone: number | null;
  readonly world: boolean;
  readonly season: number | null;
}

export type MapPlace = Pick<PlayerState, "zone" | "seasonStart">;

export const MAP_MEMORY_DEFAULT: MapMemory = { zone: null, world: false, season: null };

export function readMapMemory(shelf: Shelf | null): MapMemory {
  const raw = readJson(shelf, MAP_MEMORY_KEY);
  if (!isRecord(raw)) return MAP_MEMORY_DEFAULT;
  const { zone, season } = raw;
  return {
    zone: typeof zone === "number" && Number.isInteger(zone) && zone >= 0 ? zone : null,
    world: raw.world === true,
    season: typeof season === "number" && Number.isFinite(season) ? season : null,
  };
}

export function saveMapMemory(shelf: Shelf | null, memory: MapMemory): boolean {
  return writeJson(shelf, MAP_MEMORY_KEY, memory);
}

export function nextMapMemory(memory: MapMemory, place: MapPlace, world: boolean): MapMemory {
  const { zone, seasonStart: season } = place;
  const isSame = memory.season === null || memory.season === season;
  return { zone: isSame ? Math.max(memory.zone ?? zone, zone) : zone, world, season };
}

export function sameMapMemory(one: MapMemory, other: MapMemory): boolean {
  return one.zone === other.zone && one.world === other.world && one.season === other.season;
}

export type MapMoment =
  | { readonly type: "ascent"; readonly from: number; readonly to: number }
  | { readonly type: "ocean" }
  | null;

export function mapMoment(memory: MapMemory, zone: number, world: boolean): MapMoment {
  if (memory.zone === null) return null;
  if (world && !memory.world) return { type: "ocean" };
  if (zone > memory.zone) return { type: "ascent", from: memory.zone, to: zone };
  return null;
}
