import { useEffect, useRef } from "react";
import type { CSSProperties } from "react";
import { noteGesture } from "../game/gestures";
import { refocus } from "../game/refocus";
import { keepHeld } from "../game/slideHeld";
import { SPOTS, isBeside } from "../game/slideLayout";
import type { Movable } from "../game/slideLayout";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import type { Holding } from "../game/useSlideDrag";

export function SlideSpots(props: {
  readonly lang: Lang;
  readonly holding: Holding;
  readonly ids: readonly Movable[];
  readonly layout: Readonly<Record<Movable, number>>;
  readonly onMove: (id: Movable, spot: number) => void;
}) {
  const { lang, holding, ids, layout, onMove } = props;
  const { id } = holding;
  const leave = (): void => {
    holding.release();
    refocus(`[data-testid="slot-${id}"]`, { preventScroll: true });
  };
  const latest = useRef({ ...holding, leave });
  latest.current = { ...holding, leave };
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
  return SPOTS.map(({ col, row }, spot) => {
    if (spot === layout[id]) return null;
    const there = ids.find((one) => layout[one] === spot);
    const n = String(spot + 1);
    const label =
      there === undefined
        ? fillText(translate(lang, "slide.spotFree"), { n })
        : fillText(translate(lang, "slide.spotTaken"), {
            n,
            o: translate(lang, `organelle.${there}.name`),
          });
    return (
      <button
        key={spot}
        type="button"
        className={`slide-spot${there === undefined ? " is-free" : ""}${isBeside({ col, row }) ? " is-side" : ""}`}
        style={{ "--col": col, "--row": row } as CSSProperties}
        aria-label={label}
        data-slide-spot=""
        data-testid={`slide-spot-${n}`}
        onClick={() => {
          noteGesture("slideTap");
          onMove(id, spot);
          leave();
        }}
      />
    );
  });
}
