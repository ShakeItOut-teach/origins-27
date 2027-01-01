import type { PlayerState } from "@o27/core";
import { onKeyFocus } from "../game/keyFocus";
import { amProtected, saidProtected } from "../game/shelter";
import { spotAt } from "../game/spotStyle";
import type { Lang } from "../game/text";
import { Shelter } from "./Shelter";
import { MapCell } from "./MapCell";

export function MapHome(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly x: number;
  readonly y: number;
  readonly size: "icon" | "case";
  readonly label: string;
  readonly testId: string;
  readonly onOpen: () => void;
  readonly onSeen?: () => void;
}) {
  const isSafe = amProtected(props.state);
  return (
    <button
      type="button"
      className="map-home"
      style={spotAt(props.x, props.y)}
      aria-label={saidProtected(props.lang, props.label, isSafe)}
      data-testid={props.testId}
      onClick={props.onOpen}
      onFocus={onKeyFocus(props.onSeen)}
    >
      <span className="map-home-ring" aria-hidden="true">
        <MapCell state={props.state} size={props.size} />
      </span>
      <Shelter isOn={isSafe} />
    </button>
  );
}
