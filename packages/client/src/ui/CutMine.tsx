import type { PlayerState } from "@o27/core";
import { useMemo } from "react";
import { planePx, spotStyle } from "../game/cutLayout";
import type { PlaneFrame, ScreenPoint } from "../game/cutLayout";
import type { CutPlaced } from "../game/cutScene";
import { targetName } from "../game/cutTargets";
import type { CutSide, CutTarget } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { LineIcon } from "./LineIcon";
import { targetLine, targetVoice } from "../game/cutText";
import type { IconLine } from "../game/cutText";
import type { ZoomLevel } from "../game/cutZoom";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import type { CutOpen } from "./CutSheets";
import type { Being } from "../game/cutCrowd";
import { CutCrowd } from "./CutCrowd";
import { CutTrips } from "./CutTrips";
import { CutYou } from "./CutYou";

interface Props {
  readonly frame: PlaneFrame;
  readonly k: number;
  readonly level: ZoomLevel;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly placed: readonly CutPlaced[];
  readonly beings: readonly Being[];
  readonly trips: readonly CutTrip[];
  readonly menuShown: boolean;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}

/**
 * Votre cellule et ce qui l'entoure, chaque cible à sa vraie case (ADR 0143) : de près, sa gravure
 * dans l'anneau de sa couleur, la forme de son camp, son nom et son trajet ; un peu plus loin, la
 * gravure et la forme de son camp ; de loin, un point de cette forme, qu'on ne touche plus
 * (« Agrandissez pour toucher »). La forme double la couleur (G-57) : un rond pour le monde, un
 * losange pour un rival, un anneau pour un allié ; aucune icône au trait posée dans le monde
 * (G-01). Et vos sorties.
 * Les places ne dépendent que du zoom : le défilement ne les refait pas (F-16).
 */
export function CutMine(props: Props) {
  const { lang, frame, k, level, placed } = props;
  const you = useMemo(() => planePx(frame, k, { u: 0, r: frame.r0 }), [frame, k]);
  const spots = useMemo(
    () => new Map(placed.map((entry) => [entry.target.id, planePx(frame, k, entry.at)])),
    [placed, frame, k],
  );
  return (
    <>
      {level === "far" && <CutCrowd frame={frame} k={k} beings={props.beings} />}
      {level !== "far" &&
        placed.map(({ target }) => {
          const spot = spots.get(target.id);
          if (spot === undefined) return null;
          return (
            <CutTargetButton
              key={target.id}
              target={target}
              spot={spot}
              trip={props.trips.find((entry) => entry.target === target.id)}
              level={level}
              lang={lang}
              onOpen={props.onOpen}
            />
          );
        })}
      <CutYou {...props} spot={you} />
      <CutTrips trips={props.trips} lang={lang} you={you} placed={spots} />
    </>
  );
}

/**
 * Une cible sur la coupe. À voix haute, son nom, son camp, puis son repos, sa sortie ou son trajet,
 * à tout zoom. De près, son étiquette, la forme de son camp devant son nom ; un peu plus loin, au
 * bord de l'anneau, la forme de son camp, l'icône du repos s'il y est, et le niveau d'un
 * prédateur (G-06, G-07).
 */
function CutTargetButton(props: {
  readonly target: CutTarget;
  readonly spot: ScreenPoint;
  readonly trip: CutTrip | undefined;
  readonly level: Exclude<ZoomLevel, "far">;
  readonly lang: Lang;
  readonly onOpen: (open: CutOpen) => void;
}) {
  const { target, trip, lang } = props;
  const name = targetName(target, lang);
  const resting = target.restingMs > 0;
  const look = `cut-target is-${target.side}${resting ? " is-resting" : ""}${trip ? " is-aimed" : ""}`;
  const badge =
    target.kind === "predator" ? (
      <b className="cut-level">{String(target.predator.level + 1)}</b>
    ) : null;
  return (
    <button
      type="button"
      className={look}
      style={spotStyle(props.spot)}
      aria-label={fillText(translate(lang, "cut.target"), {
        n: targetVoice(name, target, lang),
        s: targetLine(target, trip, lang).voice,
      })}
      data-testid={`cut-target-${target.kind}`}
      data-id={target.id}
      data-side={target.side}
      data-see="being"
      onClick={() => {
        props.onOpen({ type: "target", id: target.id });
      }}
    >
      <span className="cut-ring" aria-hidden="true">
        <img src={target.art} alt="" draggable={false} loading="lazy" decoding="async" />
      </span>
      {props.level === "mid" && (
        <span className="cut-ring-marks" aria-hidden="true">
          <span className="cut-side-mark">
            <SideShape side={target.side} />
          </span>
          {resting && (
            <span className="cut-side-mark is-rest" data-testid="cut-rest-mark">
              <LineIcon name="rest" size={20} />
            </span>
          )}
          {badge}
        </span>
      )}
      {props.level === "near" && (
        <span className="cut-label" aria-hidden="true">
          <SideShape side={target.side} />
          {name}
          {badge}
          <TargetLine line={targetLine(target, undefined, lang)} />
        </span>
      )}
    </button>
  );
}

/** La forme du camp, celle de la pastille de la légende et du point vu de loin (G-57). */
function SideShape({ side }: { readonly side: CutSide }) {
  return <i className={`cut-dot is-${side}`} data-testid="cut-side-shape" data-side={side} />;
}

/** Sous le nom : le repos ou le trajet, une icône et un temps. */
function TargetLine({ line }: { readonly line: IconLine }) {
  return (
    <small>
      {line.icon !== null && <LineIcon name={line.icon} size={20} />}
      {line.text}
    </small>
  );
}
