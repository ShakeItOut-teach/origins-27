import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { OrganelleId, TraitId } from "@o27/data";
import { useMemo, useRef } from "react";
import type { RefObject } from "react";
import { cellBody, cellZone } from "../cell/reach";
import type { CellShape } from "../cell/reach";
import type { SlotLook } from "./cellSlots";
import { discsBeside, fieldOf, nearestFree, settleLayout, stepFrom, toPoint } from "./slideLayout";
import type { Disc, Field, Point, Shown } from "./slideLayout";
import { finishSize, seatTimer, timerChars, timerSize } from "./slideMarks";
import type { Carrier } from "./slideMarks";
import type { Layout, Movable, Place } from "./slidePlace";
import { useFrame } from "./useFrame";

const CENTER: Place = { x: 0.5, y: 0.5 };
const UNMEASURED = { width: 300, height: 300 } as const;

export interface SlidePlaces {
  readonly plate: RefObject<HTMLDivElement | null>;
  readonly field: Field;
  readonly body: number;
  readonly width: number;
  readonly height: number;
  readonly shown: Shown;
  readonly pointOf: (id: Movable) => Point;
  readonly placeOf: (id: OrganelleId) => Place;
  readonly landing: (id: Movable, wanted: Point) => Point | null;
  readonly step: (id: Movable, key: string) => Point | null;
}

function useCellShape(state: PlayerState): { zone: readonly Disc[]; body: number } {
  const { size, traits } = describeCreature(state);
  const shown = traits.join(" ");
  const { cilia, wall } = state.organelles;
  const building = state.construction?.organelle === "wall" ? "wall" : null;
  return useMemo(() => {
    const shape: CellShape = {
      creature: { size, traits: shown.split(" ") as TraitId[] },
      organelles: { cilia, wall },
      building,
    };
    return { zone: cellZone(shape), body: cellBody(shape) };
  }, [size, shown, cilia, wall, building]);
}

export function useSlidePlaces(
  state: PlayerState,
  slots: readonly { readonly id: Movable }[],
  saved: Layout,
  onScreen: boolean,
): SlidePlaces {
  const plate = useRef<HTMLDivElement>(null);
  const measured = useFrame(plate, onScreen);
  const { width, height } = measured.width === 0 ? UNMEASURED : measured;
  const field = useMemo(() => fieldOf(width, height), [width, height]);
  const { zone, body } = useCellShape(state);
  const names = slots.map((slot) => slot.id).join(" ");
  const shown = useMemo(
    () => settleLayout(names.split(" ") as Movable[], saved, field, zone),
    [names, saved, field, zone],
  );
  const pointOf = (id: Movable): Point => toPoint(shown[id], field);
  return {
    plate,
    field,
    body,
    width,
    height,
    shown,
    pointOf,
    placeOf: (id) => (id === "nucleus" ? CENTER : shown[id]),
    landing: (id, wanted) => nearestFree(wanted, field, discsBeside(shown, id, field, zone)),
    step: (id, key) => stepFrom(key, pointOf(id), field, discsBeside(shown, id, field, zone)),
  };
}

export interface Marked {
  readonly slot: SlotLook;
  readonly left: string | null;
  readonly badge: string | null;
}

function carrierOf({ slot, badge }: Marked, places: SlidePlaces): Carrier {
  const { field, width, height, body } = places;
  const at =
    slot.id === "nucleus" ? { x: field.cols / 2, y: field.rows / 2 } : places.pointOf(slot.id);
  return {
    id: slot.id,
    at: { x: (at.x * width) / field.cols, y: (at.y * height) / field.rows },
    r: field.unit * (slot.id === "nucleus" ? body : 0.5),
    level: slot.id === "nucleus" ? 0 : slot.level,
    badge,
  };
}

export function useTimerSeat(
  marked: readonly Marked[],
  places: SlidePlaces,
  word: string | null,
): Point | null {
  const { width, height } = places;
  const works = marked.find((one) => one.left !== null);
  const id = works?.slot.id ?? null;
  const chars = timerChars(works?.left ?? "");
  const carriers = id === null ? "[]" : JSON.stringify(marked.map((one) => carrierOf(one, places)));
  return useMemo(() => {
    if (id === null) return null;
    const size = word === null ? timerSize(chars) : finishSize(chars, word);
    return seatTimer(JSON.parse(carriers) as Carrier[], id, size, { width, height });
  }, [id, chars, word, carriers, width, height]);
}
