import { axisLabel } from "../game/coords";
import type { Lang } from "../game/text";
import { rulerTicks } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import "./WorldRuler.css";

/**
 * Les graduations de la carte, comme sur une carte marine : des méridiens et des parallèles en
 * pointillé, numérotés en haut (est-ouest) et à gauche (nord-sud). Elles ne font que repérer :
 * les coordonnées se lisent aussi, en toutes lettres, sur chaque fiche.
 */
export function WorldRuler(props: {
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly lang: Lang;
}) {
  const { columns, rows } = rulerTicks(props.camera, props.aspect);
  return (
    <div className="world-ruler" aria-hidden="true" data-testid="world-ruler">
      {columns.map((tick) => (
        <span
          key={`x${String(tick.value)}`}
          className="world-ruler-column"
          style={{ left: `${String(tick.at * 100)}%` }}
        >
          <span className="world-ruler-label">{axisLabel(props.lang, "x", tick.value)}</span>
        </span>
      ))}
      {rows.map((tick) => (
        <span
          key={`y${String(tick.value)}`}
          className="world-ruler-row"
          style={{ top: `${String(tick.at * 100)}%` }}
        >
          <span className="world-ruler-label">{axisLabel(props.lang, "y", tick.value)}</span>
        </span>
      ))}
    </div>
  );
}
