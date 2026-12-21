import type { OceanCell, PlayerState } from "@o27/core";
import { formatCoords } from "../game/coords";
import { planePx, spotStyle, toPlane } from "../game/cutLayout";
import type { PlaneFrame, PlanePoint } from "../game/cutLayout";
import type { ZoomLevel } from "../game/cutZoom";
import { formatArrival } from "../game/move";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";

interface Props {
  readonly frame: PlaneFrame;
  readonly k: number;
  readonly level: ZoomLevel;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly waters: readonly PlanePoint[];
  readonly move: PlanePoint | null;
  /** La case marquée : écrite dans « Aller à », gardée du doigt, ou demandée par un rapport. */
  readonly mark: OceanCell | null;
  /** Ouvrir « Se déplacer ici » sur la case marquée ; `null` tant qu'on ne peut pas déménager. */
  readonly onMove: ((cell: OceanCell) => void) | null;
}

/**
 * Ce que la coupe montre des déplacements (ADR 0143, repris de l'ancienne carte) : le nom des eaux
 * riches, comme sur une carte marine ; le bout du déménagement en cours, avec l'heure d'arrivée ;
 * la case marquée, qu'on touche pour s'y déplacer.
 */
export function CutMarks(props: Props) {
  const { frame, k, lang, mark } = props;
  const t = translate.bind(null, lang);
  const px = (point: PlanePoint) => spotStyle(planePx(frame, k, point));
  return (
    <>
      {props.level !== "far" &&
        props.waters.map((water) => (
          <span
            key={`${String(water.u)}:${String(water.r)}`}
            className="cut-water"
            style={px(water)}
            data-testid="rich-water"
          >
            {t("label.richWaters")}
          </span>
        ))}
      {props.move !== null && props.state.move !== null && (
        <span className="cut-mark is-target" style={px(props.move)} data-testid="move-target">
          <span className="cut-mark-time">
            {fillText(t("label.moveArrives"), {
              t: formatArrival(props.state.move.arrivesAt, props.state.now, lang),
            })}
          </span>
        </span>
      )}
      {mark !== null && <Marked {...props} mark={mark} />}
    </>
  );
}

function Marked(props: Props & { readonly mark: OceanCell }) {
  const { mark, lang, onMove } = props;
  const style = spotStyle(planePx(props.frame, props.k, toPlane(props.frame, mark)));
  const where = formatCoords(lang, mark);
  if (onMove === null) {
    return (
      <span className="cut-mark" style={style} data-testid="cut-mark">
        <span className="cut-mark-time">{where}</span>
      </span>
    );
  }
  return (
    <button
      type="button"
      className="cut-mark"
      style={style}
      aria-label={fillText(translate(lang, "cut.moveHereAt"), { w: where })}
      data-testid="cut-mark"
      onClick={() => {
        onMove(mark);
      }}
    >
      <span className="cut-mark-time" aria-hidden="true">
        {where}
      </span>
    </button>
  );
}
