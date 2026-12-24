import type { HeroId, TextKey } from "@o27/data";
import { summaryFacts } from "../game/heroFacts";
import { summaryOf } from "../game/heroReveal";
import type { Reveal } from "../game/heroReveal";
import { heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroMedal } from "./HeroPlate";

function SummaryHero(props: {
  readonly hero: HeroId;
  readonly unknown: boolean;
  readonly lang: Lang;
}) {
  const { hero, unknown, lang } = props;
  const name = heroName(lang, hero);
  return (
    <li>
      <HeroMedal hero={hero} unknown={unknown} />
      <span aria-hidden={unknown || undefined}>{name}</span>
      {unknown && (
        <span className="voice-only">{fillText(translate(lang, "hero.cardToFind"), { name })}</span>
      )}
    </li>
  );
}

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
          <SummaryHero key={hero} hero={hero} unknown={summary.toFind.includes(hero)} lang={lang} />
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
