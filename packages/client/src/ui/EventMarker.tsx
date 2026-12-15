import { eventCovers } from "@o27/core";
import type { OceanCell, PlayerState, ZoneEvent } from "@o27/core";
import { formatCountdown, formatDuration, translate } from "../game/text";
import type { Lang } from "../game/text";

/** Un événement de zone sur la carte : son nom et le temps qui reste ; un toucher ouvre sa fiche. */
export function EventMarker(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly event: ZoneEvent;
  readonly home: OceanCell;
  /** Sa place à l'écran, de 0 à 1. */
  readonly point: { readonly x: number; readonly y: number };
  readonly onPick: () => void;
}) {
  const { state, lang, event, home, point, onPick } = props;
  const hunt = state.hunt;
  const target = hunt !== null && hunt.prey === event.id ? hunt : null;
  const closed = event.zone > state.zone && !eventCovers(event, home);
  return (
    <button
      type="button"
      className={`organism organism-event is-${event.kind}${closed ? " is-closed" : ""}${target !== null ? " is-target" : ""}`}
      style={{ left: `${String(point.x * 100)}%`, top: `${String(point.y * 100)}%` }}
      aria-label={translate(lang, `event.${event.kind}.name`)}
      data-testid={`event-${event.id}`}
      data-kind={event.kind}
      onClick={onPick}
    >
      <span className="slot-timer event-tag">
        {translate(lang, `event.${event.kind}.name`)} ·{" "}
        {target !== null
          ? formatDuration(target.returnsAt - state.now, lang)
          : formatCountdown(event.endsAt - state.now, lang)}
      </span>
    </button>
  );
}
