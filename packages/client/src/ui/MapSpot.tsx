import type { CutSide } from "../game/cutTargets";
import type { IconLine } from "../game/cutText";
import type { LabelSide } from "../game/mapLabels";
import { spotAt } from "../game/spotStyle";
import { LineIcon } from "./LineIcon";
import { SideShape } from "./SideShape";

export function MapSpot(props: {
  readonly x: number;
  readonly y: number;
  readonly id: string;
  readonly testId: string;
  readonly side: CutSide;
  readonly art: string;
  readonly name: string;
  readonly voice: string;
  readonly label: LabelSide | null;
  readonly level: number | null;
  readonly resting: string | null;
  readonly timed: boolean;
  readonly trip: IconLine | null;
  readonly onOpen: () => void;
  readonly onSeen?: () => void;
}) {
  const { side, resting, trip } = props;
  const look = `${resting === null ? "" : " is-resting"}${trip === null ? "" : " is-aimed"}`;
  return (
    <button
      type="button"
      className={`map-spot is-${side}${look}`}
      style={spotAt(props.x, props.y)}
      aria-label={props.voice}
      data-testid={props.testId}
      data-id={props.id}
      data-side={side}
      onClick={props.onOpen}
      onFocus={props.onSeen}
    >
      <span className="map-ring" aria-hidden="true">
        <img src={props.art} alt="" draggable={false} loading="lazy" decoding="async" />
        <span className="map-ring-side">
          <SideShape side={side} />
        </span>
        {props.level !== null && <b className="map-level">{String(props.level)}</b>}
        {resting !== null && !props.timed && (
          <span className="map-ring-rest" data-testid="map-rest-mark">
            <LineIcon name="rest" size={20} />
          </span>
        )}
      </span>
      {props.label !== null && (
        <span className={`map-label is-${props.label}`} aria-hidden="true">
          {props.name}
          {trip !== null && (
            <small data-testid="map-trip-time">
              {trip.icon !== null && <LineIcon name={trip.icon} size={20} />}
              {trip.text}
            </small>
          )}
          {resting !== null && props.timed && (
            <small>
              <LineIcon name="rest" size={20} />
              {resting}
            </small>
          )}
        </span>
      )}
    </button>
  );
}
