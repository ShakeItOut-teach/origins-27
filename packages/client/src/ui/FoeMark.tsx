import { visibleSpot } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import { useMapFocusSpot } from "../game/mapFocus";
import "./FoeMark.css";

/**
 * La case qu'un rapport de combat a demandée : là où était l'autre camp au moment du combat
 * (ADR 0063). Un double cercle, couleur de l'ennemi, comme un relèvement sur une carte marine.
 */
export function FoeMark(props: { readonly camera: WorldCamera; readonly aspect: number }) {
  const spot = useMapFocusSpot();
  const point = spot === null ? null : visibleSpot(props.camera, spot.x, spot.y, props.aspect);
  if (point === null) return null;
  return (
    <span
      className="foe-mark"
      aria-hidden="true"
      data-testid="foe-mark"
      style={{ left: `${String(point.x * 100)}%`, top: `${String(point.y * 100)}%` }}
    />
  );
}
