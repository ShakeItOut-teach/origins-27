import { boostChoices, boostsReady } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { BoostTarget, Order } from "@o27/data";
import { boostWork, useBoostRefused } from "../game/boostRefused";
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
  readonly onOrder: (order: Order, at?: number) => boolean | undefined;
}

export function BoostTools({ state, lang, target, onOrder }: Props) {
  const [refused, answered] = useBoostRefused(target, boostWork(state, target));
  const tap = useBoostTap((order, at) => {
    answered(order, onOrder(order, at) !== false);
  });
  const n = boostsReady(state);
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
            <span className="sheet-boost-left" aria-hidden="true">
              <LineIcon name="boost" size={20} />
              {first && n}
            </span>
          </button>
        );
      })}
      {target !== "rankResearch" && (
        <UndoButton state={state} lang={lang} target={target} onOrder={onOrder} />
      )}
      {refused !== null && (
        <p className="sheet-boost-refused" role="status" data-testid={`boost-refused-${target}`}>
          {translate(lang, refused)}
        </p>
      )}
    </div>
  );
}
