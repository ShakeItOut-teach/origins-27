import type { PassageTextKey } from "@o27/data";
import { passageText } from "../game/passageText";
import type { PassageWords } from "../game/passageText";
import { LineIcon } from "./LineIcon";
import type { LineIconName } from "./LineIcon";
import "./Passage.css";

export interface PassageStep {
  readonly text: PassageTextKey;
  readonly icon?: LineIconName;
}

export function PassageSteps(props: {
  readonly words: PassageWords;
  readonly steps: readonly PassageStep[];
}) {
  return (
    <ol className="passage-steps">
      {props.steps.map(({ text, icon }, at) => (
        <li key={text}>
          <span className="passage-rank" aria-hidden="true">
            {at + 1}
          </span>
          <span>{passageText(props.words, text)}</span>
          {icon !== undefined && <LineIcon name={icon} />}
        </li>
      ))}
    </ol>
  );
}
