import type { PlayerState } from "@o27/core";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { faceScene, paintFace } from "../cell/stillFace";
import type { FaceSize } from "../cell/stillFace";
import { useCellLook } from "../game/useCellLook";

export function TrueCellBoard(props: {
  readonly state: PlayerState;
  readonly size: FaceSize;
  readonly before: ReactNode;
}) {
  const { size, before } = props;
  const look = useCellLook(props.state);
  const board = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (board.current !== null) paintFace(board.current, faceScene(look, size), size);
  }, [look, size]);
  return (
    <span className="true-cell" aria-hidden="true">
      {before !== null && <span className="true-cell-before">{before}</span>}
      <canvas ref={board} data-testid="true-cell" />
    </span>
  );
}
