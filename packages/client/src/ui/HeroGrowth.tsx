import { levelUpCost, levelUpRefusal } from "@o27/core";
import type { OrderResult, PlayerState } from "@o27/core";
import { HEROES } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { levelFact } from "../game/heroFacts";
import { amberMissingFact, devourFact } from "../game/heroGrowthFacts";
import { preyFor } from "../game/heroView";
import { fillText, formatCount, translate } from "../game/text";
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
  readonly onDevour: () => void;
}

export function HeroGrowth({ state, lang, hero, send, onDevour }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  if (owned === undefined || !isVisible("heroGrowth", state.tier)) return null;
  const cost = levelUpCost(hero, owned);
  const refused = levelUpRefusal(state.heroes, hero);
  const prey = preyFor(state.heroes, hero).length > 0;
  return (
    <>
      {cost === null ? (
        <FactView
          fact={{ ...levelFact(lang, owned.level, HEROES.maxLevel), label: t("hero.levelMax") }}
          className="hero-placed"
        />
      ) : refused === null ? (
        <button
          type="button"
          className="button hero-level-up"
          data-testid="hero-level-up"
          onClick={() => send({ type: "levelUpHero", hero })}
        >
          <LineIcon name="levelUp" size={20} />
          {fillText(t("hero.levelUp"), { n: String(owned.level + 1) })}
          <span
            className="hero-cost"
            role="img"
            aria-label={fillText(t("hero.levelUpCost"), { n: formatCount(cost, lang) })}
          >
            <LineIcon name="amber" size={20} />
            {formatCount(cost, lang)}
          </span>
        </button>
      ) : (
        <div className="hero-refusal is-stacked">
          <FactView fact={amberMissingFact(lang, cost - state.heroes.amber, owned.level + 1)} />
          <span>{t("hero.amberWhere")}</span>
        </div>
      )}
      {prey && (
        <button
          type="button"
          className="button-quiet hero-row"
          data-testid="hero-devour"
          onClick={onDevour}
        >
          <LineIcon name="devour" size={24} />
          <strong>{t("hero.devour")}</strong>
          <FactView fact={devourFact(lang, hero)} />
          <GoMark />
        </button>
      )}
    </>
  );
}
