import { useMemo } from "react";
import { crowd } from "../game/cutCrowd";
import type { Being } from "../game/cutCrowd";
import { planePx, spotStyle } from "../game/cutLayout";
import type { PlaneFrame } from "../game/cutLayout";

/**
 * La coupe dézoomée (ADR 0143, « tout l'océan dezoomé ») : chaque être de l'océan est un point à sa
 * case, dont la forme dit le camp (G-57) ; trop serrés, ils se regroupent en une pastille qui dit
 * combien ils sont, la forme du camp devant si tous en sont. De si loin, on ne touche plus :
 * « Agrandissez pour toucher ». Aucun ne touche votre cellule. La liste des êtres ne change qu'avec
 * sa clé (`beingsKey`, la minute et non le tic) : le regroupement n'est refait qu'au changement
 * de zoom ou de cette liste (F-16).
 */
export function CutCrowd(props: {
  readonly frame: PlaneFrame;
  readonly k: number;
  readonly beings: readonly Being[];
}) {
  const { frame, k, beings } = props;
  const r0 = frame.r0;
  const points = useMemo(() => crowd(beings, k, { u: 0, r: r0 }), [beings, k, r0]);
  return (
    <div className="cut-crowd" aria-hidden="true" data-testid="cut-crowd">
      {points.map((point) => {
        const style = spotStyle(planePx(frame, k, point.at));
        if (point.count === 1 && point.side !== null) {
          return (
            <span
              key={point.id}
              className={`cut-target is-${point.side}`}
              style={style}
              data-side={point.side}
              data-see="being"
            >
              <span className="cut-ring" />
            </span>
          );
        }
        return (
          <span
            key={point.id}
            className="cut-crowd-pill"
            style={style}
            data-testid="cut-crowd-pill"
            data-see="being"
          >
            {point.side !== null && (
              <i className={`side-shape is-${point.side}`} data-side={point.side} />
            )}
            <b>{String(point.count)}</b>
          </span>
        );
      })}
    </div>
  );
}
