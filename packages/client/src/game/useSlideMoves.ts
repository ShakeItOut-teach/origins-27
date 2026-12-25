import { useRef, useState } from "react";
import { noteGesture } from "./gestures";
import { refocus } from "./refocus";
import { gap, moveTo, toPlace } from "./slideLayout";
import type { Point } from "./slideLayout";
import type { Layout, Movable, Place } from "./slidePlace";
import type { Drag, PointerFacts, SlideDrag } from "./useSlideDrag";
import { useSlideDrag } from "./useSlideDrag";
import type { SlidePlaces } from "./useSlidePlaces";

const STILL = 0.01;
const OWN = 0.5;
const SEEN_AWAY = 0.15;

export interface Settled extends Drag {
  readonly place: Place;
  readonly kept: Place | undefined;
}

export interface SlideMoves extends Omit<SlideDrag, "regrip"> {
  readonly settled: Settled | null;
  readonly aim: Point | null;
  readonly press: (id: Movable, key: string) => boolean;
  readonly rest: () => void;
  readonly leave: () => void;
  readonly grip: (across: number, down: number, event: PointerFacts) => void;
  readonly touch: (across: number, down: number) => void;
  readonly nudge: (key: string) => void;
}

interface Kept {
  readonly layout: Layout;
  readonly change: (next: Layout) => void;
}

function useSettled(places: SlidePlaces, movable: boolean, on: Kept) {
  const { field, pointOf } = places;
  const [settled, setSettled] = useState<Settled | null>(null);
  if (settled !== null && (!movable || on.layout[settled.id] !== settled.kept)) setSettled(null);
  const settle = (id: Movable, seen: Point, at: Point | null): boolean => {
    const own = pointOf(id);
    const moved = at !== null && gap(at, own) >= STILL;
    const to = moved ? at : own;
    const place = moved ? toPlace(at, field) : places.shown[id];
    const { unit } = field;
    const kept = moved ? place : on.layout[id];
    setSettled({ id, place, kept, dx: (seen.x - to.x) * unit, dy: (seen.y - to.y) * unit });
    if (moved) on.change(moveTo(on.layout, places.shown, id, place));
    return moved;
  };
  return { settled, settle, setSettled };
}

export function useSlideMoves(
  places: SlidePlaces,
  movable: boolean,
  on: Kept & { readonly lift: () => void },
): SlideMoves {
  const { field, pointOf, landing } = places;
  const { settled, settle, setSettled } = useSettled(places, movable, on);
  const walking = useRef<Movable | null>(null);
  const under = ({ id, dx, dy }: Drag): Point => {
    const from = pointOf(id);
    return { x: from.x + dx / field.unit, y: from.y + dy / field.unit };
  };
  const { regrip, ...moves } = useSlideDrag(movable, {
    drop: (drag) => {
      const seen = under(drag);
      if (settle(drag.id, seen, landing(drag.id, seen))) noteGesture("slideMove");
      leave();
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
  function leave(): void {
    if (holding === null) return;
    holding.release();
    refocus(`[data-testid="slot-${holding.id}"]`, { preventScroll: true });
  }
  const pointAt = (across: number, down: number): Point => ({
    x: across * field.cols,
    y: down * field.rows,
  });
  const onSelf = (id: Movable, at: Point): boolean => gap(at, pointOf(id)) < OWN;
  const aimOf = (one: Drag | null): Point | null => {
    if (one === null) return null;
    const seen = under(one);
    const at = landing(one.id, seen);
    return at === null || gap(seen, at) < SEEN_AWAY ? null : at;
  };
  return {
    ...moves,
    settled,
    aim: aimOf(drag),
    press,
    rest: () => {
      walking.current = null;
    },
    leave,
    grip: (across, down, event) => {
      if (holding !== null && onSelf(holding.id, pointAt(across, down))) regrip(holding.id, event);
    },
    touch: (across, down) => {
      if (holding === null) return;
      const { id } = holding;
      const wanted = pointAt(across, down);
      if (!onSelf(id, wanted) && settle(id, pointOf(id), landing(id, wanted))) {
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
