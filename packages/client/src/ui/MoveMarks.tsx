import type { OceanCell, PlayerState, RichWater } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { MouseEvent as ReactMouseEvent, RefObject } from "react";
import { formatArrival } from "../game/move";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { cellAtPoint, project } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import "./MoveMarks.css";

/** Un point de la carte, de 0 à 1, à condition qu'il soit dans la vue (loin des bords). */
function onScreen(
  camera: WorldCamera,
  spot: { readonly x: number; readonly y: number },
  aspect: number,
): { readonly x: number; readonly y: number } | null {
  const point = project(camera, spot.x, spot.y, aspect);
  return point.x < 0.04 || point.x > 0.96 || point.y < 0.04 || point.y > 0.96 ? null : point;
}

/** Près d'un bord, l'étiquette penche vers l'intérieur de la carte pour rester lisible. */
function leaning(x: number): string {
  if (x > 0.7) return " is-west";
  return x < 0.3 ? " is-east" : "";
}

const at = (point: { readonly x: number; readonly y: number }) => ({
  left: `${String(point.x * 100)}%`,
  top: `${String(point.y * 100)}%`,
});

/**
 * L'eau elle-même se touche : toucher une case vide de l'océan ouvre « Se déplacer ici ».
 * C'est un vrai bouton sous les organismes ; au clavier, il choisit la case au centre de la vue.
 */
export function MovePick(props: {
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly lang: Lang;
  /** Vrai si le doigt vient de faire glisser la carte : ce n'était pas un toucher. */
  readonly dragged: RefObject<boolean>;
  readonly onPick: (cell: OceanCell) => void;
}) {
  const pick = (event: ReactMouseEvent<HTMLButtonElement>): void => {
    if (props.dragged.current) return;
    const box = event.currentTarget.getBoundingClientRect();
    const keyboard = event.detail === 0 || box.width === 0 || box.height === 0;
    const fx = keyboard ? 0.5 : (event.clientX - box.left) / box.width;
    const fy = keyboard ? 0.5 : (event.clientY - box.top) / box.height;
    props.onPick(cellAtPoint(props.camera, fx, fy, props.aspect));
  };
  return (
    <button
      type="button"
      className="move-pick"
      aria-label={translate(props.lang, "label.movePick")}
      data-testid="move-pick"
      onClick={pick}
    />
  );
}

/**
 * Ce que la carte montre des déplacements : la case choisie, le bout du trajet en cours avec
 * l'heure d'arrivée, et le nom des eaux riches, comme sur la légende d'une carte marine.
 */
export function MoveMarks(props: {
  readonly state: PlayerState;
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly lang: Lang;
  readonly picked: OceanCell | null;
  readonly waters: readonly RichWater[];
  /** De près seulement : de loin, les noms se chevaucheraient. */
  readonly named: boolean;
}) {
  const { state, camera, aspect, lang, picked, waters, named } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const move = state.move;
  const target = move === null ? null : onScreen(camera, move, aspect);
  const chosen = picked === null ? null : onScreen(camera, picked, aspect);
  return (
    <>
      {named &&
        waters.map((water) => {
          const point = onScreen(camera, water, aspect);
          if (point === null) return null;
          return (
            <span
              key={`${String(water.x)}:${String(water.y)}`}
              className="isobath move-water"
              style={at(point)}
              data-testid="rich-water"
            >
              {t("label.richWaters")}
            </span>
          );
        })}
      {chosen !== null && (
        <span className="move-mark" style={at(chosen)} aria-hidden="true" data-testid="move-mark" />
      )}
      {move !== null && target !== null && (
        <span className="move-mark is-target" style={at(target)} data-testid="move-target">
          <span className={`slot-timer${leaning(target.x)}`}>
            {t("label.moveArrives").replace("{t}", formatArrival(move.arrivesAt, state.now, lang))}
          </span>
        </span>
      )}
    </>
  );
}
