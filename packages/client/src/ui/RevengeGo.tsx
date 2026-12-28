import { essencesFact } from "../game/essenceReport";
import { noteGesture } from "../game/gestures";
import { requestMapFocus } from "../game/mapFocus";
import type { RevengeOffer } from "../game/revenge";
import { fillText, formatCountdown, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly lang: Lang;
  readonly offer: RevengeOffer;
  readonly onClose: () => void;
}

export function RevengeGo({ lang, offer, onClose }: Props) {
  const { rival, leftMs, essences } = offer;
  const time = formatCountdown(leftMs, lang);
  return (
    <>
      <button
        type="button"
        className="button"
        data-testid="revenge-go"
        onClick={() => {
          noteGesture("revengeGo");
          requestMapFocus({ x: rival.x, y: rival.y }, rival.id);
          onClose();
        }}
      >
        <LineIcon name="attack" size={20} />
        {translate(lang, "essence.avenge")}
        <span className="cost">
          <FactView fact={essencesFact(lang, essences)} />
        </span>
      </button>
      <span className="story-refusal" data-testid="revenge-left">
        {fillText(translate(lang, "essence.avengeLeft"), { time })}
      </span>
    </>
  );
}
