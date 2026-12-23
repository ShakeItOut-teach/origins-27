import type { CSSProperties } from "react";
import { TRIP_CLEAR, tripPath } from "../game/cutLayout";
import type { ScreenPoint } from "../game/cutLayout";
import type { CutTrip } from "../game/cutTrips";
import { tripLine } from "../game/cutText";
import type { IconLine } from "../game/cutText";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { ResourceIcon, TroopIcon } from "./icons";
import "./CutTrips.css";

/**
 * Les sorties en route sur la coupe (ADR 0143) : le chemin en pointillé de la cellule à sa cible,
 * le groupe qui avance dessus (au plus trois silhouettes, tête à droite, ADR 0107) et son
 * minuteur. Une récolte n'emmène pas de cellules filles : le signe de ce qu'elle rapporte avance
 * à leur place. Ce n'est qu'une image : l'issue est calculée par le moteur.
 */
export function CutTrips(props: {
  readonly trips: readonly CutTrip[];
  readonly lang: Lang;
  /** Votre cellule, en points. */
  readonly you: ScreenPoint;
  /** La place de chaque cible, en points. */
  readonly placed: ReadonlyMap<string, ScreenPoint>;
}) {
  return (
    <>
      {props.trips.map((trip) => {
        const to = props.placed.get(trip.target);
        if (to === undefined) return null;
        const path = tripPath(props.you, to, trip.reach, TRIP_CLEAR);
        const line = {
          left: `${String(props.you.x)}px`,
          top: `${String(props.you.y)}px`,
          width: `${String(path.length)}px`,
          transform: `rotate(${String(path.angle)}deg)`,
        };
        const at = { left: `${String(path.x)}px`, top: `${String(path.y)}px` };
        return (
          <div key={trip.target} className={`cut-trip is-${trip.phase}`} data-testid="cut-trip">
            <span className="cut-trip-line" style={line} aria-hidden="true" />
            <span className="cut-trip-group" style={at} aria-hidden="true">
              {trip.resource !== null ? (
                <ResourceIcon id={trip.resource} />
              ) : (
                trip.troops.map((id) => <TroopIcon key={id} id={id} size={24} />)
              )}
            </span>
            <TripTime line={tripLine(trip, props.lang)} at={at} />
          </div>
        );
      })}
    </>
  );
}

/** Le minuteur d'une sortie : l'aller, le combat ou le retour en icône, et le temps qui reste. */
function TripTime({ line, at }: { readonly line: IconLine; readonly at: CSSProperties }) {
  return (
    <span className="cut-trip-time" style={at} role="timer" aria-label={line.voice}>
      {line.icon !== null && <LineIcon name={line.icon} size={20} />}
      {line.text}
    </span>
  );
}
