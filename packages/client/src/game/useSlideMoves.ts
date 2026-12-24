import { useRef, useState } from "react";
import { noteGesture } from "./gestures";
import { refocus } from "./refocus";
import { moveTo, toPlace } from "./slideLayout";
import type { Point } from "./slideLayout";
import type { Layout, Movable, Place } from "./slidePlace";
import type { Drag, SlideDrag } from "./useSlideDrag";
import { useSlideDrag } from "./useSlideDrag";
import type { SlidePlaces } from "./useSlidePlaces";

const STILL = 0.01;
const OWN = 0.5;

const gap = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);

export interface Settled extends Drag {
  readonly place: Place;
}

export interface SlideMoves extends SlideDrag {
  readonly settled: Settled | null;
  readonly aim: Point | null;
  readonly press: (id: Movable, key: string) => boolean;
  readonly rest: () => void;
  readonly leave: () => void;
  readonly touch: (across: number, down: number) => void;
  readonly nudge: (key: string) => void;
}

interface Kept {
  readonly layout: Layout;
  readonly change: (next: Layout) => void;
}

function useSettled(places: SlidePlaces, on: Kept) {
  const { field, pointOf } = places;
  const [settled, setSettled] = useState<Settled | null>(null);
  const settle = (id: Movable, seen: Point, at: Point | null): boolean => {
    if (at === null || gap(at, pointOf(id)) < STILL) {
      setSettled(null);
      return false;
    }
    const place = toPlace(at, field);
    const { unit } = field;
    setSettled({ id, place, dx: (seen.x - at.x) * unit, dy: (seen.y - at.y) * unit });
    on.change(moveTo(on.layout, places.shown, id, place));
    return true;
  };
  return { settled, settle, setSettled };
}

export function useSlideMoves(
  places: SlidePlaces,
  movable: boolean,
  on: Kept & { readonly lift: () => void },
): SlideMoves {
  const { field, pointOf, landing } = places;
  const { settled, settle, setSettled } = useSettled(places, on);
  const walking = useRef<Movable | null>(null);
  const under = ({ id, dx, dy }: Drag): Point => {
    const from = pointOf(id);
    return { x: from.x + dx / field.unit, y: from.y + dy / field.unit };
  };
  const moves = useSlideDrag(movable, {
    drop: (drag) => {
      const seen = under(drag);
      if (settle(drag.id, seen, landing(drag.id, seen))) noteGesture("slideMove");
    },
    lift: () => {
      walking.current = null;
      setSettled(null);
      noteGesture("slideLift");
      on.lift();
    },
    cut: () => {
      noteGesture("slideCut");
    },
  });
  const { drag, holding } = moves;
  const press = (id: Movable, key: string): boolean => {
    const at = places.step(id, key);
    const moved = at !== null && settle(id, at, at);
    const first = moved && walking.current !== id;
    if (first) noteGesture("slideMove");
    if (moved) walking.current = id;
    return first;
  };
  const leave = (): void => {
    if (holding === null) return;
    holding.release();
    refocus(`[data-testid="slot-${holding.id}"]`, { preventScroll: true });
  };
  const pulled = drag !== null && Math.hypot(drag.dx, drag.dy) > 0;
  return {
    ...moves,
    settled,
    aim: pulled ? landing(drag.id, under(drag)) : null,
    press,
    rest: () => {
      walking.current = null;
    },
    leave,
    touch: (across, down) => {
      if (holding === null) return;
      const { id } = holding;
      const wanted = { x: across * field.cols, y: down * field.rows };
      if (gap(wanted, pointOf(id)) >= OWN && settle(id, pointOf(id), landing(id, wanted))) {
        noteGesture("slideTap");
        noteGesture("slideMove");
      }
      leave();
    },
    nudge: (key) => {
      if (holding !== null && press(holding.id, key)) noteGesture("slideTap");
    },
  };
}
