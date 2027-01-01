import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { useEffect, useRef } from "react";
import { paintStill } from "../cell/still";
import type { StillSize } from "../cell/still";

export function MapCell(props: { readonly state: PlayerState; readonly size: StillSize }) {
  const { state, size } = props;
  const board = useRef<HTMLCanvasElement>(null);
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (board.current === null) return;
    const { seed, organelles } = latest.current;
    const creature = describeCreature(latest.current);
    paintStill(
      board.current,
      { seed, creature, organelles, building: null, researching: false },
      size,
    );
  }, [state.seed, state.mutations, state.organelles, state.pigment, size]);
  return <canvas ref={board} className="map-home-face" />;
}
