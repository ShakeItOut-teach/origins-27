import { devourPreview } from "@o27/core";
import type { DevourState, OrderResult } from "@o27/core";
import { HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { levelFact, slotBonusFact } from "../game/heroFacts";
import { devourFact } from "../game/heroGrowthFacts";
import { heroName, preyFor } from "../game/heroView";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import "../theme/buttons.css";

interface Props {
  readonly state: DevourState;
  readonly lang: Lang;
  readonly eater: HeroId;
}

export function DevourPick(props: Props & { readonly onPick: (eaten: HeroId) => void }) {
  const { state, lang, eater } = props;
  return (
    <>
      <p className="hero-note">
        <LineIcon name="devour" size={20} />
        <FactView fact={devourFact(lang, eater)} />
      </p>
      <ul className="hero-prey">
        {preyFor(state, eater).map((hero) => (
          <li key={hero}>
            <button
              type="button"
              className="button-quiet hero-row"
              data-testid={`hero-prey-${hero}`}
              onClick={() => {
                props.onPick(hero);
              }}
            >
              <HeroMedal hero={hero} />
              <strong>{heroName(lang, hero)}</strong>
              <FactView fact={levelFact(lang, state.heroes.owned[hero]?.level ?? 1)} />
              <GoMark />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function DevourPreview(
  props: Props & {
    readonly eaten: HeroId;
    readonly send: (order: Order) => OrderResult;
    readonly onDone: () => void;
    readonly onOther: () => void;
  },
) {
  const { state, lang, eater, eaten } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const meal = devourPreview(state, eater, eaten);
  if (meal === null) return null;
  const { before: big, after } = meal.eater;
  const { before: small, after: left } = meal.eaten;
  return (
    <>
      <div className="hero-devour">
        <div>
          <HeroMedal hero={eaten} />
          <strong>{heroName(lang, eaten)}</strong>
          <FactView fact={levelFact(lang, small.level)} />
        </div>
        <LineIcon name="devour" size={24} />
        <div>
          <HeroMedal hero={eater} />
          <strong>{heroName(lang, eater)}</strong>
          <FactView fact={levelFact(lang, big.level)} />
        </div>
      </div>
      <dl className="hero-lines hero-before-after">
        <div>
          <dt>
            <s>
              <FactView fact={levelFact(lang, big.level)} />
            </s>
          </dt>
          <dd>
            <LineIcon name="then" size={20} />
            <FactView fact={levelFact(lang, after.level)} />
          </dd>
        </div>
        {HERO_SLOTS.map((slot) => {
          const before = slotBonusFact(lang, eater, big, slot);
          const later = slotBonusFact(lang, eater, after, slot);
          if (before === null || later === null) return null;
          return (
            <div key={slot}>
              <dt>
                <s>
                  <FactView fact={before} />
                </s>
              </dt>
              <dd>
                <LineIcon name="then" size={20} />
                <FactView fact={later} />
              </dd>
            </div>
          );
        })}
      </dl>
      <p className="hero-refusal" role="alert">
        <LineIcon name="warning" size={20} />
        <span>
          <span>
            {fillText(t(small.stars > left.stars ? "hero.devourWarnStar" : "hero.devourWarn"), {
              name: heroName(lang, eaten),
              level: left.level,
            })}
          </span>
          <span>{t("hero.devourKept")}</span>
        </span>
      </p>
      <div className="hero-actions">
        <button type="button" className="button button-quiet" onClick={props.onOther}>
          {t("hero.devourOther")}
        </button>
        <button
          type="button"
          className="button button-danger"
          data-testid="hero-devour-confirm"
          onClick={() => {
            if (props.send({ type: "devourHero", eater, eaten }).ok) props.onDone();
          }}
        >
          <LineIcon name="devour" size={20} />
          {fillText(t("hero.devourConfirm"), { name: heroName(lang, eaten) })}
        </button>
      </div>
    </>
  );
}
