import type { PlayerState } from "@o27/core";
import { onKeyFocus } from "../game/keyFocus";
import { spotAt } from "../game/spotStyle";
import { MapCell } from "./MapCell";

export function MapHome(props: {
  readonly state: PlayerState;
  readonly x: number;
  readonly y: number;
  readonly size: "icon" | "case";
  readonly label: string;
  readonly testId: string;
  readonly onOpen: () => void;
  readonly onSeen?: () => void;
}) {
  return (
    <button
      type="button"
      className="map-home"
      style={spotAt(props.x, props.y)}
      aria-label={props.label}
      data-testid={props.testId}
      onClick={props.onOpen}
      onFocus={onKeyFocus(props.onSeen)}
    >
      <span className="map-home-ring" aria-hidden="true">
        <MapCell state={props.state} size={props.size} />
      </span>
    </button>
  );
}
