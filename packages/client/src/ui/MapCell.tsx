import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import { PLAIN_PORTRAIT } from "@o27/data";
import { useEffect, useRef, useState } from "react";
import { paintStill } from "../cell/still";
import type { StillSize } from "../cell/still";
import { ownCell } from "../game/ownCell";
import { useCellLook } from "../game/useCellLook";
import { Portrait } from "./Portrait";

export function MapCell(props: { readonly state: PlayerState; readonly size: StillSize }) {
  const { state, size } = props;
  const [isBare, setBare] = useState(false);
  const board = useRef<HTMLCanvasElement>(null);
  const look = useCellLook(state);
  useEffect(() => {
    if (board.current === null) return;
    const { seed, organelles } = look;
    const creature = describeCreature(look);
    const shown = { seed, creature, organelles, building: null, researching: false };
    try {
      paintStill(board.current, shown, size);
    } catch {
      setBare(true);
    }
  }, [look, size]);
  if (!isBare) return <canvas ref={board} className="map-home-face" />;
  return (
    <span className="map-home-face">
      <Portrait {...PLAIN_PORTRAIT} {...ownCell(state)} size={size} />
    </span>
  );
}
