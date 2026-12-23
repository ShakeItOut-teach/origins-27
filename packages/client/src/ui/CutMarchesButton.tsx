import type { PlayerState } from "@o27/core";
import { noteGesture } from "../game/gestures";
import { marchCount } from "../game/marches";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

export function CutMarchesButton(props: {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpen: () => void;
}) {
  const { state, lang } = props;
  const count = marchCount(state, lang);
  if (count === null) return null;
  return (
    <button
      type="button"
      className="glyph-button cut-round"
      aria-label={fillText(translate(lang, "cut.statusTime"), {
        s: translate(lang, "map.layer.marches"),
        t: count,
      })}
      data-testid="cut-marches"
      onClick={() => {
        noteGesture("cutMarches");
        props.onOpen();
      }}
    >
      <LineIcon name="march" />
      <span className="cut-legend-mark" aria-hidden="true">
        {count}
      </span>
    </button>
  );
}
