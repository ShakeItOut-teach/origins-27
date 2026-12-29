import { starUpCost } from "@o27/core";
import { essencesOpen, followRefusal, starUpRefusal } from "@o27/core/hero-page";
import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { line, signed } from "../game/facts";
import { starGains, starGauges, starMissing } from "../game/heroGrowthFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactGlyph, FactView } from "./FactView";
import { HeroGauge } from "./HeroGauge";
import { LineIcon } from "./LineIcon";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly ready: () => boolean;
  readonly onStar: () => void;
  readonly onChests: () => void;
  readonly children?: ReactNode;
}

const canFollow = (state: PlayerState, hero: HeroId): boolean =>
  essencesOpen(state) && followRefusal(state.heroes, hero) === null;

export function HeroStarUp(props: Props) {
  const { state, lang, hero } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  if (owned === undefined) return null;
  const cost = starUpCost(hero, owned);
  if (cost === null)
    return (
      <p className="hero-stars-all" data-testid="hero-stars-all">
        <LineIcon name="star" size={20} filled />
        {t("hero.starsMax")}
      </p>
    );
  const byFights = state.heroes.cells[hero] < cost.cells && canFollow(state, hero);
  const short = starUpRefusal(state.heroes, hero) !== null;
  return (
    <section className="hero-star" data-testid="hero-star">
      <p className="hero-star-gain">
        <span className="hero-star-one">
          <FactGlyph icon={line("star")} />
          {signed(lang, 1)}
        </span>
        {starGains(lang, state, hero, owned).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
      </p>
      <div className="hero-star-price">
        {starGauges(lang, state.heroes, hero, cost).map((gauge) => (
          <HeroGauge key={gauge.fact.label} gauge={gauge} testId="hero-star-gauge" price />
        ))}
        {props.children}
      </div>
      <button
        type="button"
        className="button"
        data-testid="hero-star-up"
        disabled={short}
        onClick={() => {
          if (props.ready() && props.send({ type: "starUpHero", hero }).ok) props.onStar();
        }}
      >
        <LineIcon name="star" size={20} />
        {t("hero.starUp")}
        <WaitBadge
          waiting={short ? undefined : { count: 1, tone: "reward" }}
          on="button"
          testId="star-dot"
        />
      </button>
      {short && (
        <div className="hero-star-short" data-testid="hero-star-short">
          <p>
            <span>{t("missing.title")}</span>
            {starMissing(lang, state.heroes, hero, cost).map((fact) => (
              <FactView key={fact.label} fact={fact} />
            ))}
          </p>
          {byFights ? (
            <p>{t("hero.starFights")}</p>
          ) : (
            state.heroes.amber < cost.amber && <p>{t("hero.starWhere")}</p>
          )}
          <button type="button" className="link-button" onClick={props.onChests}>
            {t("hero.toChests")}
          </button>
        </div>
      )}
    </section>
  );
}
