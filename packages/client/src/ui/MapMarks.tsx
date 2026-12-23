import type { OceanCell, PlayerState } from "@o27/core";
import { formatCoords } from "../game/coords";
import { onKeyFocus } from "../game/keyFocus";
import { formatArrival } from "../game/move";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { spotAt } from "../game/spotStyle";

export function MapMarks(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly mark: OceanCell | null;
  readonly onMove: ((cell: OceanCell) => void) | null;
  readonly onSeen: (cell: OceanCell) => void;
}) {
  const { lang, mark, onMove, onSeen } = props;
  const { move, now } = props.state;
  return (
    <>
      {move !== null && (
        <span
          className="map-mark is-target"
          style={spotAt(move.x, move.y)}
          data-testid="move-target"
        >
          <span className="map-mark-text">
            {fillText(translate(lang, "label.moveArrives"), {
              t: formatArrival(move.arrivesAt, now, lang),
            })}
          </span>
        </span>
      )}
      {mark !== null && <Marked lang={lang} mark={mark} onMove={onMove} onSeen={onSeen} />}
    </>
  );
}

function Marked(props: {
  readonly lang: Lang;
  readonly mark: OceanCell;
  readonly onMove: ((cell: OceanCell) => void) | null;
  readonly onSeen: (cell: OceanCell) => void;
}) {
  const { lang, mark, onMove } = props;
  const where = formatCoords(lang, mark);
  const text = <span className="map-mark-text">{where}</span>;
  if (onMove === null) {
    return (
      <span className="map-mark" style={spotAt(mark.x, mark.y)} data-testid="cut-mark">
        {text}
      </span>
    );
  }
  return (
    <button
      type="button"
      className="map-mark"
      style={spotAt(mark.x, mark.y)}
      aria-label={fillText(translate(lang, "cut.moveHereAt"), { w: where })}
      data-testid="cut-mark"
      onClick={() => {
        onMove(mark);
      }}
      onFocus={onKeyFocus(() => {
        props.onSeen(mark);
      })}
    >
      {text}
    </button>
  );
}
