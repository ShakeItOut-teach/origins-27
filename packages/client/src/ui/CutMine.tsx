import type { PlayerState } from "@o27/core";
import { planePx, spotStyle } from "../game/cutLayout";
import type { PlaneFrame } from "../game/cutLayout";
import type { CutPlaced } from "../game/cutScene";
import { targetName } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { LineIcon } from "./LineIcon";
import { SIDE_ICONS, targetLine, targetVoice } from "../game/cutText";
import type { IconLine } from "../game/cutText";
import type { ZoomLevel } from "../game/cutZoom";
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
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}

/**
 * Votre cellule et ce qui l'entoure, chaque cible à sa vraie case (ADR 0143) : de près, sa gravure
 * dans l'anneau de sa couleur, l'icône de son camp, son nom et son trajet ; un peu plus loin, la
 * gravure et l'icône de son camp ; de loin, un point dont la forme dit le camp, qu'on ne touche
 * plus (« Agrandissez pour toucher »). La couleur n'est jamais seule (G-57). Et vos sorties.
 */
export function CutMine(props: Props) {
  const { lang, frame, k, level, placed } = props;
  const px = (at: CutPlaced["at"]) => planePx(frame, k, at);
  const you = px({ u: 0, r: frame.r0 });
  const spots = new Map(placed.map((entry) => [entry.target.id, px(entry.at)]));
  return (
    <>
      {level === "far" && <CutCrowd frame={frame} k={k} beings={props.beings} />}
      {level !== "far" &&
        placed.map(({ target }) => {
          const spot = spots.get(target.id);
          if (spot === undefined) return null;
          const name = targetName(target, lang);
          const trip = props.trips.find((entry) => entry.target === target.id);
          const look = `cut-target is-${target.side}${target.restingMs > 0 ? " is-resting" : ""}${trip ? " is-aimed" : ""}`;
          return (
            <button
              key={target.id}
              type="button"
              className={look}
              style={spotStyle(spot)}
              aria-label={targetVoice(name, target, lang)}
              data-testid={`cut-target-${target.kind}`}
              data-id={target.id}
              onClick={() => {
                props.onOpen({ type: "target", id: target.id });
              }}
            >
              <span className="cut-ring" aria-hidden="true">
                <img src={target.art} alt="" draggable={false} />
              </span>
              {level === "mid" && (
                <span className="cut-side-mark" aria-hidden="true">
                  <LineIcon name={SIDE_ICONS[target.side]} size={20} />
                </span>
              )}
              {level === "near" && (
                <span className="cut-label" aria-hidden="true">
                  <LineIcon name={SIDE_ICONS[target.side]} size={20} className="cut-side-icon" />
                  {name}
                  {target.kind === "predator" && (
                    <b className="cut-level">{String(target.predator.level + 1)}</b>
                  )}
                  <TargetLine line={targetLine(target, undefined, lang)} />
                </span>
              )}
            </button>
          );
        })}
      <CutYou {...props} spot={you} />
      <CutTrips trips={props.trips} lang={lang} you={you} placed={spots} />
    </>
  );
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
