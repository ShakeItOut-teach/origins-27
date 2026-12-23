import type { PlayerState } from "@o27/core";
import { useState } from "react";
import type { Camp } from "../game/battleReport";
import { battleWhy } from "../game/battleWhy";
import { line } from "../game/facts";
import { noteGesture } from "../game/gestures";
import type { BattleReport } from "../game/reportText";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactGlyph, FactView } from "./FactView";
import { LineIcon } from "./LineIcon";
import "./BattleWhy.css";

interface Props {
  readonly lang: Lang;
  readonly state: PlayerState;
  readonly report: BattleReport;
  readonly camps: readonly Camp[];
}

export function BattleWhy(props: Props) {
  const [open, setOpen] = useState(false);
  return (
    <details
      className="battle-why"
      onToggle={(event) => {
        setOpen(event.currentTarget.open);
        if (event.currentTarget.open) noteGesture("storyDetail");
      }}
    >
      <summary data-testid="battle-why">
        <FactGlyph icon={line("key")} />
        {translate(props.lang, "battle.why")}
        <LineIcon name="unfold" size={20} />
      </summary>
      {open && <WhyBody {...props} />}
    </details>
  );
}

function WhyBody({ lang, state, report, camps }: Props) {
  const [why] = useState(() => battleWhy(lang, state, report, camps));
  return (
    <div className="battle-why-body">
      <FactView className="battle-why-gap" fact={why.gap} testId="battle-gap" />
      {why.tips.map((tip) => (
        <FactView key={tip.label} className="battle-why-gap" fact={tip} testId="battle-tip" />
      ))}
      <div className="battle-why-camps">
        {why.camps.map((camp) => (
          <ul key={camp.id} data-testid={`battle-why-${camp.id}`}>
            <li>
              <span className="battle-camp-role" aria-hidden="true">
                {camp.role}
              </span>
              <FactView className="battle-why-total" fact={camp.title} />
            </li>
            {camp.facts.map((fact) => (
              <li key={fact.label}>
                <FactView fact={fact} />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </div>
  );
}
