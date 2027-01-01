import type { PlayerState } from "@o27/core";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { faceScene, paintFace } from "../cell/stillFace";
import type { FaceSize } from "../cell/stillFace";

export function TrueCellBoard(props: {
  readonly state: PlayerState;
  readonly size: FaceSize;
  readonly before: ReactNode;
}) {
  const { state, size, before } = props;
  const board = useRef<HTMLCanvasElement>(null);
  const latest = useRef(state);
  latest.current = state;
  useEffect(() => {
    if (board.current !== null) paintFace(board.current, faceScene(latest.current, size), size);
  }, [state.seed, state.mutations, state.organelles, state.pigment, size]);
  return (
    <span className="true-cell" aria-hidden="true">
      {before !== null && <span className="true-cell-before">{before}</span>}
      <canvas ref={board} data-testid="true-cell" />
    </span>
  );
}
