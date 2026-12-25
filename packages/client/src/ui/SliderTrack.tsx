import { useState } from "react";
import type { CSSProperties, KeyboardEvent } from "react";
import { shareOf } from "../game/sliderCount";
import "./SliderTrack.css";

export function SliderTrack(props: {
  readonly min: number;
  readonly max: number;
  readonly value: number;
  readonly label: string;
  readonly voice: string;
  readonly testId: string;
  readonly disabled?: boolean;
  readonly onHold?: (() => void) | undefined;
  readonly onSlide: (value: number) => void;
  readonly onUndo: (value: number) => void;
  readonly onKeyDown?: (event: KeyboardEvent<HTMLInputElement>) => void;
}) {
  const { min, max, value } = props;
  const [held, setHeld] = useState<number | null>(null);
  return (
    <span
      className="slider-track"
      style={{ "--share": shareOf(value - min, max - min) } as CSSProperties}
    >
      <input
        className="slider-track-range"
        type="range"
        min={min}
        max={max}
        step={1}
        value={Math.min(value, max)}
        disabled={props.disabled}
        aria-label={props.label}
        aria-valuetext={props.voice}
        data-testid={props.testId}
        onPointerDown={() => {
          setHeld(value);
          props.onHold?.();
        }}
        onPointerCancel={() => {
          if (held !== null) props.onUndo(held);
        }}
        onKeyDown={props.onKeyDown}
        onChange={(event) => {
          props.onSlide(Number(event.target.value));
        }}
      />
    </span>
  );
}
