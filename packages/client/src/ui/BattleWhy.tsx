import type { TextKey } from "@o27/data";
import type { Why } from "../game/battleWhy";
import { line } from "../game/facts";
import { noteGesture } from "../game/gestures";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactGlyph, FactView } from "./FactView";
import { GoMark } from "./GoMark";
import "./BattleWhy.css";

export function BattleWhy({ lang, why }: { readonly lang: Lang; readonly why: Why }) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <details
      className="battle-why"
      onToggle={(event) => {
        if (event.currentTarget.open) noteGesture("storyDetail");
      }}
    >
      <summary data-testid="battle-why">
        <FactGlyph icon={line("key")} />
        {t("battle.why")}
        <GoMark />
      </summary>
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
    </details>
  );
}
