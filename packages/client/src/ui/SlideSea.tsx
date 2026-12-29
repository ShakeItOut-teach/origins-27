import { useEffect, useRef } from "react";
import { keepHeld } from "../game/slideHeld";
import { useBackKey } from "../game/useBackKey";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import type { DragHandlers, Holding, PointerFacts } from "../game/useSlideDrag";

const NUDGES = [
  ["ArrowLeft", "slide.goLeft"],
  ["ArrowRight", "slide.goRight"],
  ["ArrowUp", "slide.goUp"],
  ["ArrowDown", "slide.goDown"],
] as const;

function shares(event: {
  readonly clientX: number;
  readonly clientY: number;
  readonly currentTarget: { readonly getBoundingClientRect: () => DOMRect };
}): readonly [number, number] {
  const box = event.currentTarget.getBoundingClientRect();
  return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
}

export function SlideSea(props: {
  readonly lang: Lang;
  readonly holding: Holding;
  readonly handlers: Pick<DragHandlers, "onPointerMove" | "onPointerUp" | "onPointerCancel">;
  readonly onGrip: (across: number, down: number, event: PointerFacts) => void;
  readonly onLeave: () => void;
  readonly onTouch: (across: number, down: number) => void;
  readonly onNudge: (key: string) => void;
}) {
  const { holding, handlers, onLeave } = props;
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
  useBackKey(onLeave);
  return (
    <>
      <button
        type="button"
        tabIndex={-1}
        className="slide-sea"
        aria-hidden="true"
        data-slide-spot=""
        data-testid="slide-sea"
        onPointerDown={(event) => {
          props.onGrip(...shares(event), event);
        }}
        onPointerMove={handlers.onPointerMove}
        onPointerUp={handlers.onPointerUp}
        onPointerCancel={handlers.onPointerCancel}
        onClick={(event) => {
          props.onTouch(...shares(event));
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
