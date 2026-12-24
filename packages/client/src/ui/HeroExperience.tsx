import type { OwnedHero } from "@o27/core";
import { HEROES } from "@o27/data";
import { levelFact } from "../game/heroFacts";
import { experienceGauge, sourcesFact } from "../game/heroGrowthFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroGauge } from "./HeroGauge";

export function HeroExperience(props: {
  readonly lang: Lang;
  readonly tier: number;
  readonly owned: OwnedHero;
  readonly fed: boolean;
}) {
  const { lang, tier, owned } = props;
  const gauge = experienceGauge(lang, owned);
  return (
    <div className={`hero-experience${props.fed ? " is-fed" : ""}`} data-testid="hero-experience">
      <FactView fact={levelFact(lang, owned.level, HEROES.maxLevel)} />
      {gauge === null ? (
        <span>{translate(lang, "hero.levelMax")}</span>
      ) : (
        <>
          <HeroGauge gauge={gauge} testId="hero-experience-gauge" />
          <FactView fact={sourcesFact(lang, tier)} className="hero-sources" />
        </>
      )}
    </div>
  );
}
