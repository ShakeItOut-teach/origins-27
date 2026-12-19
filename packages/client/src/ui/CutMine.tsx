import type { PlayerState } from "@o27/core";
import type { CutBand, CutSpot } from "../game/cutLayout";
import { spotStyle, youSpot } from "../game/cutLayout";
import type { CutTarget } from "../game/cutTargets";
import { targetName } from "../game/cutTargets";
import type { CutTrip } from "../game/cutTrips";
import { targetLine, targetVoice } from "../game/cutText";
import { isOrderOpen } from "../game/unlock";
import type { Lang } from "../game/text";
import { CutSeuil } from "./CutSeuil";
import type { CutOpen } from "./CutSheets";
import { CutTrips } from "./CutTrips";
import { CutYou } from "./CutYou";

interface Props {
  readonly band: CutBand;
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly world: boolean;
  readonly targets: readonly CutTarget[];
  readonly spots: readonly CutSpot[];
  readonly trips: readonly CutTrip[];
  readonly wide: boolean;
  readonly width: number;
  readonly onOpen: (open: CutOpen) => void;
  readonly onHome: () => void;
  readonly onMenu: (trigger: HTMLElement) => void;
}

/**
 * La zone du joueur : en haut, la carte du seuil (le seul endroit d'où l'on remonte) ; au milieu,
 * sa cellule ; autour, ses cibles, les plus proches près de lui, chacune dans l'anneau de sa
 * couleur, son nom et son trajet sur une étiquette sombre ; et ses sorties en route.
 */
export function CutMine(props: Props) {
  const { state, lang, targets, spots, trips } = props;
  const you = youSpot(targets.length, props.wide);
  const placed = new Map(targets.map((target, index) => [target.id, spots[index] ?? you]));
  return (
    <>
      {props.world && isOrderOpen("migrate", state.tier) && (
        <CutSeuil
          state={state}
          lang={lang}
          onRise={() => {
            props.onOpen({ type: "rise" });
          }}
        />
      )}
      {targets.map((target, index) => {
        const spot = spots[index];
        if (spot === undefined) return null;
        const name = targetName(target, lang);
        const trip = trips.find((entry) => entry.target === target.id);
        return (
          <button
            key={target.id}
            type="button"
            className={`cut-target is-${target.side}${target.restingMs > 0 ? " is-resting" : ""}${trip ? " is-aimed" : ""}`}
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
            <span className="cut-label" aria-hidden="true">
              <i className={`cut-dot is-${target.side}`} />
              {name}
              {target.kind === "predator" && (
                <b className="cut-level">{String(target.predator.level + 1)}</b>
              )}
              <small>{targetLine(target, undefined, lang)}</small>
            </span>
          </button>
        );
      })}
      <CutYou {...props} spot={you} />
      <CutTrips trips={trips} lang={lang} you={you} placed={placed} width={props.width} />
    </>
  );
}
