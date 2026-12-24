import type { CSSProperties } from "react";
import { tripLine } from "../game/cutText";
import type { CutTrip } from "../game/cutTrips";
import { spotAt } from "../game/spotStyle";
import type { Lang } from "../game/text";
import type { SwimScene, SwimTrip } from "../game/tripScene";
import { timeDown, timeSpot } from "../game/tripTime";
import type { TripRoom } from "../game/tripTime";
import { LineIcon } from "./LineIcon";
import "./MapTrips.css";

interface Spot {
  readonly x: number;
  readonly y: number;
}

interface TimeAt {
  readonly home: Spot;
  readonly swim: SwimTrip;
  readonly reach: number;
  readonly text: string;
}

function timeStyle({ home, swim, reach, text }: TimeAt, room: TripRoom): CSSProperties {
  const down = timeDown(swim, reach);
  const { x, y } = timeSpot({ home, road: swim.road, reach, text, down }, room);
  return { ...spotAt(x, y), "--down": `${String(down)}px` } as CSSProperties;
}

export function MapTrips(props: {
  readonly isTimed: (spot: Spot, id: string) => boolean;
  readonly room?: TripRoom;
  readonly trips: readonly CutTrip[];
  readonly swims: SwimScene;
  readonly lang: Lang;
  readonly home: Spot;
  readonly placed: ReadonlyMap<string, Spot>;
}) {
  const { home, room, swims } = props;
  return props.trips.map((trip) => {
    const to = props.placed.get(trip.target);
    const swim = swims.trips.find(({ id }) => id === trip.target);
    if (to === undefined || swim === undefined) return null;
    const line = tripLine(trip, props.lang);
    return (
      <div key={trip.target} className={`map-trip is-${trip.phase}`} data-testid="cut-trip">
        {room !== undefined && props.isTimed(to, trip.target) && (
          <span
            className="map-trip-time"
            role="timer"
            aria-label={line.voice}
            style={timeStyle({ home, swim, reach: trip.reach, text: line.text }, room)}
          >
            {line.icon !== null && <LineIcon name={line.icon} size={20} />}
            {line.text}
          </span>
        )}
      </div>
    );
  });
}
