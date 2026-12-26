import { boostChoices, boostsKept } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import { useBoostTap } from "../game/boostTap";
import { boostWords } from "../game/boostWords";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";
import { UndoButton } from "./UndoButton";
import "./SheetFacts.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly target: BoostTarget;
  readonly onOrder: (order: Order) => void;
}

export function BoostTools({ state, lang, target, onOrder }: Props) {
  const tap = useBoostTap(onOrder);
  const n = boostsKept(state);
  return (
    <div className="sheet-tools">
      {boostChoices(state, target).map((choice, index) => {
        const what = boostWords(choice, lang);
        const first = index === 0;
        return (
          <button
            key={index}
            type="button"
            className="button button-small button-quiet"
            aria-label={first ? fillText(translate(lang, "boost.voice"), { what, n }) : undefined}
            data-testid={`${first ? "boost" : "boost-whole"}-${target}`}
            onClick={({ timeStamp }) => {
              tap(choice, timeStamp);
            }}
          >
            {what}
            {first && (
              <span className="sheet-boost-left" aria-hidden="true">
                <LineIcon name="boost" size={20} />
                {n}
              </span>
            )}
          </button>
        );
      })}
      <UndoButton state={state} lang={lang} target={target} onOrder={onOrder} />
    </div>
  );
}
