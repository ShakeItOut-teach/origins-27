import type { TextKey } from "@o27/data";
import { summaryFacts } from "../game/heroFacts";
import { summaryOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import { heroName } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroMedal } from "./HeroPlate";

export function CapsuleSummary(props: {
  readonly reveals: readonly Reveal[];
  readonly lang: Lang;
  readonly onSeeHeroes: () => void;
}) {
  const { reveals, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const summary = summaryOf(reveals);
  return (
    <div className="capsule-summary" data-testid="capsule-summary">
      <ul className="capsule-summary-list">
        {summary.heroes.map((hero) => (
          <li key={hero}>
            <HeroMedal hero={hero} />
            <span>{heroName(lang, hero)}</span>
          </li>
        ))}
      </ul>
      <span className="reveal-facts">
        {summaryFacts(lang, summary).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </span>
      <button
        type="button"
        className="button"
        data-testid="capsule-see-heroes"
        data-capsule-go
        onClick={props.onSeeHeroes}
      >
        {t("hero.seeHeroes")}
      </button>
    </div>
  );
}
