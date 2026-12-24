import type { ReactNode, RefObject } from "react";
import type { Fact } from "../game/facts";
import type { FlightKind } from "../game/lootFlight";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import "./ChestSummary.css";

export interface SummaryGain {
  readonly fact: Fact;
  readonly flight?: FlightKind | undefined;
}

export function ChestSummary(props: {
  readonly lang: Lang;
  readonly testId: string;
  readonly gains: readonly SummaryGain[];
  readonly list?: RefObject<HTMLUListElement | null>;
  readonly main?: RefObject<HTMLButtonElement | null>;
  readonly onContinue: () => void;
  readonly children?: ReactNode;
}) {
  const { lang, gains } = props;
  return (
    <div className="chest-summary" data-testid={props.testId}>
      {props.children}
      <div className="chest-summary-foot">
        {gains.length > 0 && (
          <ul ref={props.list} className="chest-summary-gains" data-testid="summary-gains">
            {gains.map(({ fact, flight }) => (
              <li key={fact.label} data-flight={flight}>
                <FactView fact={fact} />
              </li>
            ))}
          </ul>
        )}
        <button
          ref={props.main}
          type="button"
          className="button"
          data-testid="summary-continue"
          data-capsule-go
          onClick={props.onContinue}
        >
          {translate(lang, "action.continue")}
        </button>
      </div>
    </div>
  );
}
