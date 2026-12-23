import { playerCell, visiblePlaces, visiblePrey } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { dropTargets, targetById, targetName } from "./cutTargets";
import type { CutShow, CutTarget } from "./cutTargets";
import { BoxSet } from "./mapBoxes";
import { marches } from "./marches";
import type { March } from "./marches";
import { screenBlocks } from "./nearCamera";
import type { ScreenTools } from "./nearCamera";
import { nearItem, visitorItem } from "./nearGround";
import { BARE_PX, nearSpots } from "./nearSpots";
import type { NearItem } from "./nearSpots";
import type { Lang } from "./text";
import type { WorldFrame } from "./worldView";

export const DROP_RING_PX = 48;
const LEAST = { width: 92, height: 76 } as const;
const HOME_ROOM = 108;
const EDGE_PX = 4;

export interface DropScene {
  readonly targets: readonly CutTarget[];
  readonly guests: readonly March[];
}

export interface DropSpot {
  readonly x: number;
  readonly y: number;
  readonly isBare: boolean;
}

export interface DropLook extends ScreenTools {
  readonly frame: WorldFrame;
}

export function dropScene(state: PlayerState, show: CutShow, lang: Lang): DropScene {
  const targets = dropTargets(state, show);
  const known = new Set(targets.map((target) => target.id));
  const guests = marches(state, (id) => targetById(state, show, id), lang)
    .filter((march) => !known.has(march.id))
    .sort((a, b) => a.id.localeCompare(b.id));
  return { targets, guests };
}

export function dropMarks(state: PlayerState, { guests }: DropScene): readonly unknown[] {
  const { x, y } = playerCell(state);
  return [state.worldSeed, state.slot, x, y, guests.map(({ id, name }) => id + name).join()];
}

function itemsOf(state: PlayerState, show: CutShow, lang: Lang): NearItem[] {
  const { targets, guests } = dropScene(state, show, lang);
  const names = new Map(targets.map((target) => [target.id, targetName(target, lang)]));
  const near = [
    ...visiblePlaces(state.worldSeed, state.slot),
    ...visiblePrey(state.worldSeed, state.slot),
  ].filter(({ id }) => names.has(id));
  return [
    ...near.map((one) => nearItem(one, names.get(one.id) ?? "", DROP_RING_PX)),
    ...guests.map((march) => visitorItem(state, march, DROP_RING_PX)),
  ].map((item) => ({
    ...item,
    width: Math.max(LEAST.width, item.width),
    height: Math.max(LEAST.height, item.height),
  }));
}

export function dropSpots(
  state: PlayerState,
  show: CutShow,
  lang: Lang,
  look: DropLook,
): ReadonlyMap<string, DropSpot> {
  const { frame } = look;
  if (frame.width === 0) return new Map();
  const solid = new BoxSet();
  for (const box of screenBlocks(frame, look).buttons) solid.add(box);
  solid.add({ x: 0, y: 0, width: HOME_ROOM, height: HOME_ROOM });
  const room = {
    x: 0,
    y: 0,
    width: frame.width - 2 * EDGE_PX,
    height: frame.height - 2 * EDGE_PX,
  };
  const found = nearSpots(itemsOf(state, show, lang), room, [(box) => !solid.hits(box)]);
  return new Map(
    [...found].map(([id, { x, y, height }]) => {
      const isBare = height === BARE_PX;
      const down = isBare ? 0 : (height - DROP_RING_PX) / 2;
      return [id, { x: frame.width / 2 + x, y: frame.height / 2 + y - down, isBare }];
    }),
  );
}
