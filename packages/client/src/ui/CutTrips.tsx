import type { CutSpot } from "../game/cutLayout";
import { tripPath } from "../game/cutLayout";
import type { CutTrip } from "../game/cutTrips";
import { tripText } from "../game/cutText";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { ResourceIcon, TroopIcon } from "./icons";

/**
 * Les sorties en route sur la coupe (ADR 0141) : le chemin en pointillé de la cellule à sa cible,
 * le groupe qui avance dessus (au plus trois silhouettes, tête à droite, ADR 0107) et son
 * minuteur. Une récolte n'emmène pas de cellules filles : le signe de ce qu'elle rapporte avance
 * à leur place. Ce n'est qu'une image : l'issue est calculée par le moteur.
 */
export function CutTrips(props: {
  readonly trips: readonly CutTrip[];
  readonly lang: Lang;
  readonly you: CutSpot;
  /** La largeur de la coupe, en points. */
  readonly width: number;
  /** La place de chaque cible dans la zone. */
  readonly placed: ReadonlyMap<string, CutSpot>;
}) {
  return (
    <>
      {props.trips.map((trip) => {
        const to = props.placed.get(trip.target);
        if (to === undefined) return null;
        const path = tripPath(props.you, to, trip.reach, props.width);
        const line = {
          left: `${String(props.you.x * 100)}%`,
          top: `${String(props.you.y)}px`,
          width: `${String(path.length)}px`,
          transform: `rotate(${String(path.angle)}deg)`,
        };
        const at = { left: `${String(path.x * 100)}%`, top: `${String(path.y)}px` };
        return (
          <div key={trip.kind} className={`cut-trip is-${trip.phase}`} data-testid="cut-trip">
            <span className="cut-trip-line" style={line} aria-hidden="true" />
            <span className="cut-trip-group" style={at} aria-hidden="true">
              {trip.resource !== null ? (
                <ResourceIcon id={trip.resource} />
              ) : (
                trip.troops.map((id) => <TroopIcon key={id} id={id} size={24} />)
              )}
            </span>
            <span className="cut-trip-time" style={at} role="timer">
              <LineIcon name="timer" size={20} />
              {tripText(trip, props.lang)}
            </span>
          </div>
        );
      })}
    </>
  );
}
