import {
  findEvent,
  findPredator,
  playerCell,
  playerDeposit,
  seasonDay,
  seenOrganisms,
  slotOf,
  sortieTo,
  visiblePlaces,
  visiblePrey,
} from "@o27/core";
import type { OceanCell, PlayerState } from "@o27/core";
import { targetById } from "./cutTargets";
import type { CutShow } from "./cutTargets";
import { marches } from "./marches";
import type { March } from "./marches";
import type { Lang } from "./text";

export interface Guest {
  readonly id: string;
  readonly march: March;
  readonly x: number;
  readonly y: number;
}

const GUEST_PX = 104;

export function aimedCell(state: PlayerState, id: string): OceanCell | null {
  const since = sortieTo(state, id)?.startedAt ?? state.now;
  const at = (spot: OceanCell | null | undefined): OceanCell | null =>
    spot === null || spot === undefined ? null : { x: spot.x, y: spot.y };
  const place = slotOf(id);
  const seen = seenOrganisms(state, seasonDay(state, state.now));
  return (
    at(seen.find(({ slot }) => slot === place)) ??
    at(playerDeposit(state, id, since)) ??
    at(findPredator(state.worldSeed, id, since)) ??
    at(findEvent(state.worldSeed, id, since))
  );
}

function hashAngle(id: string): number {
  let hash = 0;
  for (const letter of id) hash = (hash * 31 + (letter.codePointAt(0) ?? 0)) % 3600;
  return (hash / 3600) * 2 * Math.PI;
}

export function aimedAngle(state: PlayerState, id: string): number {
  const near =
    visiblePlaces(state.worldSeed, state.slot).find((place) => place.id === id) ??
    visiblePrey(state.worldSeed, state.slot).find((prey) => prey.id === id);
  if (near !== undefined) return Math.atan2(near.y, near.x);
  const cell = aimedCell(state, id);
  if (cell === null) return hashAngle(id);
  const home = playerCell(state);
  return Math.atan2(cell.y - home.y, cell.x - home.x);
}

export function oceanGuests(
  state: PlayerState,
  show: CutShow,
  lang: Lang,
  shown: ReadonlySet<string>,
  cell: number,
): Guest[] {
  const home = playerCell(state);
  return marches(state, (id) => targetById(state, show, id), lang)
    .filter((march) => !shown.has(march.id))
    .map((march) => {
      const real = aimedCell(state, march.id);
      if (real !== null) return { id: march.id, march, ...real };
      const angle = aimedAngle(state, march.id);
      const far = GUEST_PX / cell;
      return {
        id: march.id,
        march,
        x: home.x + Math.cos(angle) * far,
        y: home.y + Math.sin(angle) * far,
      };
    });
}
