import type { PlayerState } from "@o27/core";
import { BALANCE } from "@o27/data";
import type { Order } from "@o27/data";
import { fillText, formatAway, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { UndoButton } from "./UndoButton";
import "./SheetFacts.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOrder: (order: Order) => void;
}

export function BuildingNote({ state, lang, onOrder }: Props) {
  const time = formatAway(BALANCE.boost.minutes * 60_000, lang);
  const what = fillText(translate(lang, "action.boost"), { t: time });
  return (
    <div className="sheet-tools">
      {state.boosts > 0 && (
        <button
          type="button"
          className="button button-small button-quiet"
          aria-label={fillText(translate(lang, "boost.voice"), { what, n: state.boosts })}
          data-testid="boost-construction"
          onClick={() => {
            onOrder({ type: "useBoost", target: "construction" });
          }}
        >
          {what}
          <span className="sheet-boost-left" aria-hidden="true">
            <LineIcon name="boost" size={20} />
            {state.boosts}
          </span>
        </button>
      )}
      <UndoButton state={state} lang={lang} target="construction" onOrder={onOrder} />
    </div>
  );
}
