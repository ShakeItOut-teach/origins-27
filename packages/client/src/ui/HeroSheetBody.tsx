import type { OrderResult, OwnedHero, PlayerState } from "@o27/core";
import { HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import {
  cellsFact,
  chanceFacts,
  slotBonusFact,
  slotFact,
  slotLine,
  uniqueBonusFact,
} from "../game/heroFacts";
import { awayText } from "../game/heroAway";
import { cellsProgress, slotFits, slotOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroGrowth } from "./HeroGrowth";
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
      <HeroGrowth {...props} />
    </>
  );
}
