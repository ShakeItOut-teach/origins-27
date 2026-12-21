import type { ScreenPoint } from "../game/cutLayout";
import { rulerTicks } from "../game/cutZoom";
import { useCutScroll } from "../game/useCutView";
import type { CutSize } from "../game/useCutView";

/** La place de la légende fermée, en haut à gauche, en points. */
const LEGEND_ROOM = 190;

/**
 * La règle de la coupe (ADR 0143, réponse du propriétaire du 20/12/2026) : comme sur une carte
 * marine, des graduations au bord de l'écran : ici celles de côté, dans la bande du haut, où rien
 * de la coupe ne passe dessous ; celles de la hauteur sont dans la jauge (`CutDepth`). Elles
 * disent la distance à votre cellule, en cases ; le pas suit le zoom pour qu'elles ne se
 * chevauchent jamais. Ni filet ni quadrillage : un cran et un nombre, sans unité (le « ? » la
 * dit, ADR 0143).
 */
export function CutRuler(props: {
  readonly view: CutSize;
  /** Le cadre qui défile : la règle seule suit son défilement (F-16). */
  readonly scroller: HTMLElement | null;
  /** Votre cellule, en points dans la coupe. */
  readonly you: ScreenPoint;
  readonly k: number;
}) {
  const { view, you, k } = props;
  const { left } = useCutScroll(props.scroller);
  // En haut à gauche, la légende : la règle commence après elle.
  const across = rulerTicks((left - you.x) / k, view.width / k, k).filter(
    (tick) => tick.at * view.width > LEGEND_ROOM,
  );
  return (
    <div className="cut-ruler" aria-hidden="true" data-testid="cut-ruler">
      {across.map((tick) => (
        <span
          key={`x${String(tick.at)}`}
          className="cut-ruler-across"
          data-testid="cut-ruler-across"
          style={{ left: `${String(tick.at * 100)}%` }}
        >
          {String(tick.value)}
        </span>
      ))}
    </div>
  );
}
