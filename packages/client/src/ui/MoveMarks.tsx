import { incomingRaid } from "@o27/core";
import type { OceanCell, PlayerState, RichWater, Rival } from "@o27/core";
import type { TextKey } from "@o27/data";
import type { MouseEvent as ReactMouseEvent, RefObject } from "react";
import { attackLeft } from "../game/attack";
import { formatArrival, leaning, touchedAt } from "../game/move";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { cellAtPoint, visibleSpot } from "../game/worldView";
import type { WorldCamera } from "../game/worldView";
import { FoeMark } from "./FoeMark";
import { TroopMarches } from "./TroopMarch";
import "./MoveMarks.css";

/** Aucun rival en vue. */
const NO_RIVALS: ReadonlyMap<string, Rival> = new Map();

/** La classe de l'étiquette selon le côté vers lequel elle penche. */
const leanClass = { west: " is-west", east: " is-east", none: "" } as const;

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
    const point = touchedAt(event.currentTarget.getBoundingClientRect(), event);
    props.onPick(cellAtPoint(props.camera, point.x, point.y, props.aspect));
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
 * Le groupe du rival qui vient attaquer (ADR 0105) : là où il en est sur son trajet, un cercle
 * couleur de l'ennemi, avec son nom et le temps avant l'arrivée. Ses grains, eux, sont dessinés
 * sur la planche avec les autres cellules en route.
 */
function AttackMark(props: {
  readonly state: PlayerState;
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly lang: Lang;
}) {
  const { state, lang } = props;
  const coming = incomingRaid(state);
  if (coming === null || coming.at === null) return null;
  const point = visibleSpot(props.camera, coming.at.x, coming.at.y, props.aspect);
  if (point === null) return null;
  return (
    <span className="move-mark is-foe" style={at(point)} data-testid="attack-mark">
      <span className={`slot-timer${leanClass[leaning(point.x) ?? "none"]}`}>
        <span className="move-mark-foe-name">{coming.name}</span>{" "}
        {attackLeft(coming.arrivesAt, state.now, lang)}
      </span>
    </span>
  );
}

/**
 * Ce que la carte montre des déplacements : la case choisie, le bout du trajet en cours avec
 * l'heure d'arrivée, les cellules filles du joueur en route, le groupe d'un rival qui vient attaquer, et le nom des eaux riches, comme
 * sur la légende d'une carte marine.
 */
export function MoveMarks(props: {
  readonly state: PlayerState;
  readonly camera: WorldCamera;
  readonly aspect: number;
  readonly lang: Lang;
  readonly picked: OceanCell | null;
  readonly waters: readonly RichWater[];
  /** Les rivaux visibles : le groupe qui en attaque un s'avance vers lui. */
  readonly reachable?: ReadonlyMap<string, Rival>;
  /** De près seulement : de loin, les noms se chevaucheraient. */
  readonly named: boolean;
}) {
  const { state, camera, aspect, lang, picked, waters, named } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const move = state.move;
  const target = move === null ? null : visibleSpot(camera, move.x, move.y, aspect);
  const chosen = picked === null ? null : visibleSpot(camera, picked.x, picked.y, aspect);
  return (
    <>
      {named &&
        waters.map((water) => {
          const point = visibleSpot(camera, water.x, water.y, aspect);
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
          <span className={`slot-timer${leanClass[leaning(target.x) ?? "none"]}`}>
            {t("label.moveArrives").replace("{t}", formatArrival(move.arrivesAt, state.now, lang))}
          </span>
        </span>
      )}
      <TroopMarches
        state={state}
        camera={camera}
        aspect={aspect}
        reachable={props.reachable ?? NO_RIVALS}
      />
      <AttackMark state={state} camera={camera} aspect={aspect} lang={lang} />
      {/* La case d'un rapport de combat, s'il en a demandé une (ADR 0063). */}
      <FoeMark camera={camera} aspect={aspect} />
    </>
  );
}
