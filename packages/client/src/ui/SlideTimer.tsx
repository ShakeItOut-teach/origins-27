import type { CSSProperties } from "react";
import type { Point } from "../game/slideLayout";
import "./SlotMarks.css";
import "./SlideTimer.css";

export function SlideTimer(props: { readonly left: string | null; readonly seat: Point | null }) {
  const { left, seat } = props;
  if (left === null || seat === null) return null;
  return (
    <span
      className="slot-mark slide-timer"
      style={
        {
          "--mark-x": `${seat.x.toFixed(1)}px`,
          "--mark-y": `${seat.y.toFixed(1)}px`,
        } as CSSProperties
      }
      aria-hidden="true"
      data-testid="slot-timer"
    >
      {left}
    </span>
  );
}
