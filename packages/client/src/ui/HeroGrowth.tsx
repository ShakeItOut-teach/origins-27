import { starUpCost, starUpRefusal } from "@o27/core";
import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order, TextKey } from "@o27/data";
import { devourFact, experienceFact, starCostFact, starMissingFact } from "../game/heroGrowthFacts";
import { preyFor } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
}

function StarUp({ state, lang, hero, send }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  const cost = owned === undefined ? null : starUpCost(hero, owned);
  if (cost === null) return null;
  if (starUpRefusal(state.heroes, hero) !== null)
    return (
      <div className="hero-refusal is-stacked">
        <FactView fact={starMissingFact(lang, state.heroes, hero, cost)} />
        <span>{t("hero.starWhere")}</span>
      </div>
    );
  return (
    <button
      type="button"
      className="button hero-star-up"
      data-testid="hero-star-up"
      onClick={() => send({ type: "starUpHero", hero })}
    >
      <LineIcon name="star" size={20} />
      {t("hero.starUp")}
      <FactView fact={starCostFact(lang, cost)} className="hero-cost" />
    </button>
  );
}

export function HeroGrowth(props: Props & { readonly onDevour: () => void }) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  if (owned === undefined || !isVisible("heroGrowth", state.tier)) return null;
  return (
    <>
      <FactView fact={experienceFact(lang, owned)} className="hero-cells-line" />
      <StarUp {...props} />
      {preyFor(state, hero).length > 0 && (
        <button
          type="button"
          className="button-quiet hero-row"
          data-testid="hero-devour"
          onClick={props.onDevour}
        >
          <LineIcon name="devour" size={24} />
          <strong>{translate(lang, "hero.devour")}</strong>
          <FactView fact={devourFact(lang, hero)} />
          <GoMark />
        </button>
      )}
    </>
  );
}
