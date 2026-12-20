import type { Point } from "../game/cutLayout";
import { rulerTicks } from "../game/cutZoom";
import type { CutView } from "../game/useCutView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/** La place de la légende fermée, en haut à gauche, en points. */
const LEGEND_ROOM = 190;

/**
 * La règle de la coupe (ADR 0143, réponse du propriétaire du 20/12/2026) : comme sur une carte
 * marine, des graduations au bord de l'écran, en haut (de côté) et à gauche (en hauteur). Elles
 * disent la distance à votre cellule, en cases ; le pas suit le zoom pour qu'elles ne se
 * chevauchent jamais. Ni filet ni quadrillage : un cran et un nombre.
 */
export function CutRuler(props: {
  readonly view: CutView;
  /** Votre cellule, en points dans la coupe. */
  readonly you: Point;
  readonly k: number;
  readonly lang: Lang;
}) {
  const { view, you, k } = props;
  // En haut à gauche, la légende : la règle commence après elle.
  const across = rulerTicks((view.left - you.x) / k, view.width / k, k).filter(
    (tick) => tick.at * view.width > LEGEND_ROOM,
  );
  const down = rulerTicks((view.top - you.y) / k, view.height / k, k);
  const unit = translate(props.lang, "cut.rulerUnit");
  return (
    <div className="cut-ruler" aria-hidden="true" data-testid="cut-ruler">
      {across.map((tick, index) => (
        <span
          key={`x${String(tick.at)}`}
          className="cut-ruler-across"
          style={{ left: `${String(tick.at * 100)}%` }}
        >
          {index === 0 ? `${String(tick.value)} ${unit}` : String(tick.value)}
        </span>
      ))}
      {down.map((tick) => (
        <span
          key={`y${String(tick.at)}`}
          className="cut-ruler-down"
          style={{ top: `${String(tick.at * 100)}%` }}
        >
          {String(tick.value)}
        </span>
      ))}
    </div>
  );
}
