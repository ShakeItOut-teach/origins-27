import { levelUpCost, levelUpRefusal } from "@o27/core";
import type { OrderResult, OwnedHero, PlayerState } from "@o27/core";
import { HEROES, HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import {
  amberMissingFact,
  cellsFact,
  chanceFacts,
  devourFact,
  levelFact,
  slotBonusFact,
  slotFact,
  slotLine,
  uniqueBonusFact,
} from "../game/heroFacts";
import { awayText } from "../game/heroAway";
import { cellsProgress, preyFor, slotFits, slotOf } from "../game/heroView";
import { formatCount, translate, fillText } from "../game/text";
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
  readonly onChests: () => void;
}

/** Ce que le héros donne à chaque place, et son bonus propre : des icônes et des chiffres. */
function Bonuses({ lang, hero, owned }: { lang: Lang; hero: HeroId; owned: OwnedHero }) {
  return (
    <dl className="hero-lines">
      {HERO_SLOTS.map((slot) => {
        const bonus = slotBonusFact(lang, hero, owned, slot);
        return (
          <div key={slot}>
            <dt>
              <FactView fact={slotFact(lang, slot)} />
            </dt>
            <dd className={bonus === null ? "is-off" : undefined}>
              {bonus === null ? (
                <span aria-label={translate(lang, "hero.notThere")} role="img">
                  {translate(lang, "hero.none")}
                </span>
              ) : (
                <FactView fact={bonus} />
              )}
            </dd>
          </div>
        );
      })}
      <div>
        <dt>
          <LineIcon name="unique" size={20} />
        </dt>
        <dd>
          <FactView fact={uniqueBonusFact(lang, hero)} />
        </dd>
      </div>
    </dl>
  );
}

/** Mettre le héros à une place qui le prend, ou l'en retirer. */
function Placing({ state, lang, hero, send }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const held = slotOf(state.heroes, hero);
  return (
    <div className="hero-actions">
      {held !== null && (
        <FactView
          fact={{
            label: t(held === "offense" ? "hero.placedOffense" : "hero.placedDefense"),
            parts: [{ icon: { kind: "line", name: "done" } }, ...slotFact(lang, held).parts],
          }}
          className="hero-placed"
        />
      )}
      {HERO_SLOTS.filter((slot) => slot !== held && slotFits(hero, slot)).map((slot) => (
        <button
          key={slot}
          type="button"
          className="button button-quiet"
          data-testid={`hero-assign-${slot}`}
          onClick={() => send({ type: "assignHero", slot, hero })}
        >
          <LineIcon name={slotLine(slot)} size={20} />
          {t(slot === "offense" ? "hero.placeOffense" : "hero.placeDefense")}
        </button>
      ))}
      {held !== null && (
        <button
          type="button"
          className="button button-quiet"
          onClick={() => send({ type: "assignHero", slot: held, hero: null })}
        >
          {t("hero.leave")}
        </button>
      )}
    </div>
  );
}

/** Monter d'un niveau : le prix en ambre, ou ce qui manque et où le trouver. */
function Growing({ state, lang, hero, send, onDevour }: Props) {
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

/** Un héros pas encore trouvé : ses chances par coffre, entier ou en cellules, et ses cellules. */
function NotFound({ state, lang, hero, onChests }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const cells = cellsProgress(state.heroes, hero);
  return (
    <>
      <div className="hero-facts">
        {chanceFacts(lang, hero).map((fact) => (
          <FactView key={fact.label} fact={fact} />
        ))}
        <FactView fact={cellsFact(lang, cells.n, cells.of)} />
      </div>
      <div className="hero-actions">
        <button type="button" className="button button-quiet" onClick={onChests}>
          <LineIcon name="chest" size={20} />
          {t("hero.toChests")}
        </button>
      </div>
    </>
  );
}

/** Le corps de la fiche : les bonus, les cellules, placer, monter, dévorer. */
export function HeroSheetBody(props: Props) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  if (owned === undefined) return <NotFound {...props} />;
  const cells = cellsProgress(state.heroes, hero);
  const away = awayText(lang, state, hero);
  return (
    <>
      <Bonuses lang={lang} hero={hero} owned={owned} />
      <FactView fact={cellsFact(lang, cells.n, cells.of)} className="hero-cells-line" />
      {away !== null && (
        <p className="account-note" data-testid="hero-away">
          {away}
        </p>
      )}
      <Placing {...props} />
      <Growing {...props} />
    </>
  );
}
