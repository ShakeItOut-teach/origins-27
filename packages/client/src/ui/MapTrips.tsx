import type { CSSProperties } from "react";
import { tripLine } from "../game/cutText";
import type { CutTrip } from "../game/cutTrips";
import type { Lang } from "../game/text";
import { ResourceIcon, TroopIcon } from "./icons";
import { LineIcon } from "./LineIcon";
import "./MapTrips.css";

interface Spot {
  readonly x: number;
  readonly y: number;
}

function wayStyle(home: Spot, to: Spot, reach: number): CSSProperties {
  const long = Math.hypot(to.x - home.x, to.y - home.y);
  const angle = Math.atan2(to.y - home.y, to.x - home.x);
  return {
    "--x": String(home.x),
    "--y": String(home.y),
    "--long": String(long),
    "--turn": `${String(angle)}rad`,
    "--dx": String(Math.cos(angle)),
    "--dy": String(Math.sin(angle)),
    "--reach": String(reach),
  } as CSSProperties;
}

export function MapTrips(props: {
  readonly isTimed: (spot: Spot) => boolean;
  readonly trips: readonly CutTrip[];
  readonly lang: Lang;
  readonly home: Spot;
  readonly placed: ReadonlyMap<string, Spot>;
}) {
  return props.trips.map((trip) => {
    const to = props.placed.get(trip.target);
    if (to === undefined) return null;
    const line = tripLine(trip, props.lang);
    return (
      <div
        key={trip.target}
        className={`map-trip is-${trip.phase}`}
        style={wayStyle(props.home, to, trip.reach)}
        data-testid="cut-trip"
      >
        <span className="map-trip-line" aria-hidden="true" />
        <span className="map-trip-group">
          <span className="map-trip-troops" aria-hidden="true">
            {trip.resource !== null ? (
              <ResourceIcon id={trip.resource} />
            ) : (
              trip.troops.map((id) => <TroopIcon key={id} id={id} size={24} />)
            )}
          </span>
          {props.isTimed(to) && (
            <span className="map-trip-time" role="timer" aria-label={line.voice}>
              {line.icon !== null && <LineIcon name={line.icon} size={20} />}
              {line.text}
            </span>
          )}
        </span>
      </div>
    );
  });
}
