import type { CutSide } from "../game/cutTargets";
import type { IconLine } from "../game/cutText";
import { onKeyFocus } from "../game/keyFocus";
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
  readonly away?: boolean;
  readonly fit?: "free" | "near" | "visit";
  readonly trip: IconLine | null;
  readonly onOpen: () => void;
  readonly onSeen?: () => void;
}) {
  const { side, resting, trip } = props;
  const { fit = "free" } = props;
  const isBrief = fit === "near" && trip !== null;
  const look = `${fit === "free" ? "" : " is-near"}${isBrief ? " is-brief" : ""}${resting === null ? "" : " is-resting"}${trip === null ? "" : " is-aimed"}`;
  return (
    <button
      type="button"
      className={`map-spot is-${side}${look}`}
      style={spotAt(props.x, props.y)}
      aria-label={props.voice}
      data-testid={props.testId}
      data-id={props.id}
      data-side={side}
      data-away={props.away === true ? "" : undefined}
      onClick={props.onOpen}
      onFocus={onKeyFocus(props.onSeen)}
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
        <SpotLabel
          side={props.label}
          name={isBrief ? null : props.name}
          trip={trip}
          resting={props.timed ? resting : null}
        />
      )}
    </button>
  );
}

function SpotLabel(props: {
  readonly side: LabelSide;
  readonly name: string | null;
  readonly trip: IconLine | null;
  readonly resting: string | null;
}) {
  const { trip, resting } = props;
  return (
    <span className={`map-label is-${props.side}`} aria-hidden="true">
      {props.name}
      {trip !== null && (
        <small data-testid="map-trip-time">
          {trip.icon !== null && <LineIcon name={trip.icon} size={20} />}
          {trip.text}
        </small>
      )}
      {resting !== null && (
        <small>
          <LineIcon name="rest" size={20} />
          {resting}
        </small>
      )}
    </span>
  );
}
