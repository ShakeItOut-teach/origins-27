import type { CutSide, TargetArt } from "../game/cutTargets";
import type { IconLine, TripIcon } from "../game/cutText";
import { onKeyFocus } from "../game/keyFocus";
import { TIME_HIGH } from "../game/mapLabels";
import type { LabelSide } from "../game/mapLabels";
import { spotAt } from "../game/spotStyle";
import { Shelter } from "./Shelter";
import { CutArt } from "./CutArt";
import { LineIcon } from "./LineIcon";
import { SideShape } from "./SideShape";

interface Under {
  readonly resting: string | null;
  readonly trip: IconLine | null;
  readonly timed: boolean;
  readonly fit: "free" | "near" | "visit";
}

function saidUnder({ resting, trip, timed, fit }: Under): {
  readonly line: Omit<IconLine, "voice"> | null;
  readonly mark: TripIcon | null;
  readonly isBrief: boolean;
} {
  const line = trip ?? (timed && resting !== null ? { icon: "rest", text: resting } : null);
  const isBrief = timed || fit === "near";
  const hasMark = isBrief && (fit === "near" || line?.text === "");
  const mark = resting !== null && !timed ? "rest" : hasMark ? (trip?.icon ?? null) : null;
  return { line, mark, isBrief };
}

export function MapSpot(props: {
  readonly x: number;
  readonly y: number;
  readonly id: string;
  readonly testId: string;
  readonly side: CutSide;
  readonly art: TargetArt;
  readonly name: string;
  readonly voice: string;
  readonly label: LabelSide | null;
  readonly level: number | null;
  readonly resting: string | null;
  readonly timed: boolean;
  readonly away?: boolean;
  readonly fit?: "free" | "near" | "visit";
  readonly trip: IconLine | null;
  readonly isProtected?: boolean | undefined;
  readonly onOpen: () => void;
  readonly onSeen?: () => void;
}) {
  const { side, resting, trip } = props;
  const { fit = "free" } = props;
  const { line, mark, isBrief } = saidUnder({ ...props, fit });
  const look = `${fit === "free" ? "" : " is-near"}${resting === null ? "" : " is-resting"}${trip === null ? "" : " is-aimed"}`;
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
        <CutArt art={props.art} size="icon" />
        {props.isProtected === true && <Shelter />}
        <span className="map-ring-side">
          <SideShape side={side} />
        </span>
        {props.level !== null && <b className="map-level">{String(props.level)}</b>}
        {mark !== null && (
          <span
            className="map-ring-rest"
            data-testid={mark === "rest" ? "map-rest-mark" : "map-trip-mark"}
          >
            <LineIcon name={mark} size={20} />
          </span>
        )}
      </span>
      {props.label !== null && (
        <SpotLabel
          side={props.label}
          name={isBrief && line !== null && line.text !== "" ? null : props.name}
          icon={mark === null ? (line?.icon ?? null) : null}
          text={line?.text ?? ""}
        />
      )}
    </button>
  );
}

function SpotLabel(props: {
  readonly side: LabelSide;
  readonly name: string | null;
  readonly icon: TripIcon | null;
  readonly text: string;
}) {
  const { icon, text } = props;
  return (
    <span className={`map-label is-${props.side}`} aria-hidden="true">
      {props.name}
      {(icon !== null || text !== "") && (
        <small data-testid={icon === "rest" ? "map-rest-time" : "map-trip-time"}>
          {icon !== null && <LineIcon name={icon} size={TIME_HIGH} />}
          {text}
        </small>
      )}
    </span>
  );
}
