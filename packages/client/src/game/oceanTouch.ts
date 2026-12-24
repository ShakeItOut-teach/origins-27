import type { OceanCell } from "@o27/core";
import type { MouseEvent } from "react";
import { noteGesture } from "./gestures";
import { dotUnder, touchedAt } from "./mapBeings";
import type { Being } from "./mapBeings";
import { RING_PX } from "./mapLabels";
import type { WorldCameraControl } from "./useWorldCamera";
import { cellSize, isTouchable } from "./worldView";
import type { WorldFrame } from "./worldView";

interface Touch {
  readonly beings: readonly Being[];
  readonly dots: readonly Being[];
  readonly moving: boolean;
  readonly onTarget: (id: string) => void;
  readonly onPick: (cell: OceanCell) => void;
}

export interface OceanTouch {
  readonly water: (event: MouseEvent) => void;
  readonly dot: (event: MouseEvent) => void;
}

export function oceanTouch(view: WorldCameraControl, frame: WorldFrame, touch: Touch): OceanTouch {
  const { settled, cellUnder } = view;
  const cell = cellSize(settled, frame);
  const { moving, onTarget } = touch;
  const pick = (spot: OceanCell): void => {
    noteGesture("mapPickCell");
    touch.onPick(spot);
  };
  return {
    water: (event) => {
      if (!isTouchable(settled, frame)) return;
      const byKey = event.detail === 0;
      const point = byKey ? settled : cellUnder(event.clientX, event.clientY);
      const reach = RING_PX / 2 / cell;
      const found = touchedAt(byKey ? [] : touch.beings, point, { reach, moving });
      if (found?.kind === "being") onTarget(found.id);
      if (found?.kind === "cell") pick(found.cell);
    },
    dot: (event) => {
      if (event.detail === 0) return;
      const button = event.target instanceof Element ? event.target.closest("button") : null;
      const box = (
        button?.querySelector(".map-ring, .map-home-ring") ?? button
      )?.getBoundingClientRect();
      const ring =
        box === undefined ? null : cellUnder(box.left + box.width / 2, box.top + box.height / 2);
      const found = dotUnder(touch.dots, cellUnder(event.clientX, event.clientY), { ring, cell });
      if (found === null) return;
      event.stopPropagation();
      onTarget(found.id);
    },
  };
}
