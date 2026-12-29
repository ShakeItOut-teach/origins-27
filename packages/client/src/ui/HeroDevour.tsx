import { devourPreview } from "@o27/core/hero-page";
import type { OrderResult, PlayerState } from "@o27/core";
import type { HeroId, Order, TextKey } from "@o27/data";
import { levelFact } from "../game/heroFacts";
import { levelsGained } from "../game/heroGrowthFacts";
import { mealRows, mealWarning, mealsFor } from "../game/heroMeals";
import type { Meal } from "../game/heroMeals";
import { heroName } from "../game/heroView";
import { translate, fillText } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";
import "../theme/buttons.css";
import "./HeroActions.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly eater: HeroId;
}

function Prey({ state, lang, meal }: Omit<Props, "eater"> & { readonly meal: Meal }) {
  const { hero, levels, refusal } = meal;
  return (
    <>
      <HeroMedal hero={hero} />
      <span className="hero-row-text">
        <strong>{heroName(lang, hero)}</strong>
        <span className="hero-row-facts">
          <FactView fact={levelFact(lang, state.heroes.owned[hero]?.level ?? 1)} />
          <FactView fact={refusal ?? levelsGained(lang, levels)} />
        </span>
      </span>
    </>
  );
}

export function DevourPick(props: Props & { readonly onPick: (eaten: HeroId) => void }) {
  const { state, lang, eater } = props;
  return (
    <ul className="hero-prey">
      {mealsFor(lang, state, eater).map((meal) => (
        <li key={meal.hero}>
          {meal.refusal === null ? (
            <button
              type="button"
              className="button-quiet hero-row"
              data-testid={`hero-prey-${meal.hero}`}
              onClick={() => {
                props.onPick(meal.hero);
              }}
            >
              <Prey state={state} lang={lang} meal={meal} />
              <GoMark />
            </button>
          ) : (
            <div className="hero-row is-off" data-testid={`hero-prey-off-${meal.hero}`}>
              <Prey state={state} lang={lang} meal={meal} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

function MealTable(props: Props & { readonly eaten: HeroId }) {
  const { state, lang, eater, eaten } = props;
  const rows = mealRows(lang, state, eater, eaten);
  if (rows === null) return null;
  return (
    <table className="hero-meal" data-testid="hero-meal">
      <thead>
        <tr>
          <td>
            <LineIcon name="devour" size={24} />
          </td>
          {[eaten, eater].map((hero) => (
            <th key={hero} scope="col">
              <span className="hero-meal-head">
                <HeroMedal hero={hero} />
                {heroName(lang, hero)}
              </span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row) => (
          <tr key={row.id} data-testid={`hero-meal-${row.id}`}>
            <th scope="row">
              <FactView fact={row.head} />
            </th>
            <td className="is-eaten">
              <FactView fact={row.eaten} />
            </td>
            <td className="is-eater">
              <FactView fact={row.eater} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function DevourPreview(
  props: Props & {
    readonly eaten: HeroId;
    readonly send: (order: Order) => OrderResult;
    readonly ready: () => boolean;
    readonly onDone: (level: number) => void;
  },
) {
  const { state, lang, eater, eaten } = props;
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <MealTable state={state} lang={lang} eater={eater} eaten={eaten} />
      <p className="hero-refusal" role="alert">
        <LineIcon name="warning" size={20} />
        <span>
          <span>{mealWarning(lang, state, eater, eaten)}</span>
          <span>{t("hero.devourKept")}</span>
        </span>
      </p>
      <div className="hero-actions">
        <button
          type="button"
          className="button button-danger"
          data-testid="hero-devour-confirm"
          onClick={() => {
            if (!props.ready()) return;
            const level = devourPreview(state, eater, eaten)?.eater.after.level ?? 0;
            if (props.send({ type: "devourHero", eater, eaten }).ok) props.onDone(level);
          }}
        >
          <LineIcon name="devour" size={20} />
          {fillText(t("hero.devourConfirm"), { name: heroName(lang, eaten) })}
        </button>
      </div>
    </>
  );
}
