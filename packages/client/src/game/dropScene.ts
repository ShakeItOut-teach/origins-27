import type { PlayerState } from "@o27/core";
import { dropLayout } from "./dropLayout";
import type { DropItem, DropSpot } from "./dropLayout";
import { dropTargets, targetById } from "./cutTargets";
import type { CutShow, CutTarget } from "./cutTargets";
import { aimedAngle } from "./mapTrips";
import type { Box } from "./mapBoxes";
import { marches } from "./marches";
import type { March } from "./marches";
import type { Lang } from "./text";
import type { WorldFrame } from "./worldView";

const GUEST_BAND = 2;

export interface DropScene {
  readonly targets: readonly CutTarget[];
  readonly guests: readonly March[];
  readonly spots: ReadonlyMap<string, DropSpot>;
}

function itemOf(target: CutTarget): DropItem | null {
  const spot = target.kind === "place" ? target.place : target.kind === "prey" ? target.prey : null;
  if (spot === null) return null;
  return { id: target.id, angle: Math.atan2(spot.y, spot.x), band: spot.band };
}

export function dropScene(
  state: PlayerState,
  show: CutShow,
  lang: Lang,
  frame: WorldFrame,
  corners: readonly Box[],
): DropScene {
  const targets = dropTargets(state, show);
  const known = new Set(targets.map((target) => target.id));
  const guests = marches(state, (id) => targetById(state, show, id), lang).filter(
    (march) => !known.has(march.id),
  );
  const items = targets.map(itemOf).filter((item) => item !== null);
  const visitors = [...guests]
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((march) => ({
      id: march.id,
      angle: aimedAngle(state, march.id),
      band: GUEST_BAND,
    }));
  return { targets, guests, spots: dropLayout([...items, ...visitors], frame, corners) };
}
