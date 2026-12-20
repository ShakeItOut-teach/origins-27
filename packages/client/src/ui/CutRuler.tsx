import type { Point } from "../game/cutLayout";
import { rulerTicks } from "../game/cutZoom";
import type { CutView } from "../game/useCutView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";

/** La place de la légende fermée, en haut à gauche, en points. */
const LEGEND_ROOM = 190;

/**
 * La règle de la coupe (ADR 0143, réponse du propriétaire du 20/12/2026) : comme sur une carte
 * marine, des graduations au bord de l'écran : ici celles de côté, dans la bande du haut, où rien
 * de la coupe ne passe dessous ; celles de la hauteur sont dans la jauge (`CutDepth`). Elles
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
    </div>
  );
}
