import { useEffect, useRef } from "react";
import { keepHeld } from "../game/slideHeld";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Holding } from "../game/useSlideDrag";

const NUDGES = [
  ["ArrowLeft", "slide.goLeft"],
  ["ArrowRight", "slide.goRight"],
  ["ArrowUp", "slide.goUp"],
  ["ArrowDown", "slide.goDown"],
] as const;

export function SlideSea(props: {
  readonly lang: Lang;
  readonly holding: Holding;
  readonly onLeave: () => void;
  readonly onTouch: (across: number, down: number) => void;
  readonly onNudge: (key: string) => void;
}) {
  const { holding, onLeave } = props;
  const latest = useRef({ ...holding, leave: onLeave });
  latest.current = { ...holding, leave: onLeave };
  useEffect(
    () =>
      keepHeld(window, {
        swallow: () => latest.current.swallow(),
        release: () => {
          latest.current.release();
        },
        leave: () => {
          latest.current.leave();
        },
      }),
    [],
  );
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        className="slide-sea"
        aria-hidden="true"
        data-slide-spot=""
        data-testid="slide-sea"
        onClick={(event) => {
          const box = event.currentTarget.getBoundingClientRect();
          props.onTouch(
            (event.clientX - box.left) / box.width,
            (event.clientY - box.top) / box.height,
          );
        }}
      />
      {NUDGES.map(([key, label]) => (
        <button
          key={key}
          type="button"
          tabIndex={-1}
          className="voice-only"
          data-slide-spot=""
          onClick={() => {
            props.onNudge(key);
          }}
        >
          {translate(props.lang, label)}
        </button>
      ))}
    </>
  );
}
