import type { OrderResult, PlayerState } from "@o27/core";
import { HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import type { ReactNode } from "react";
import { chanceFacts, slotBonusFact, slotFact, uniqueBonusFact } from "../game/heroFacts";
import { cellsFact } from "../game/heroPurse";
import { awayText } from "../game/heroAway";
import { cellsProgress } from "../game/heroView";
import { servesFact } from "../game/marchFacts";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { LineIcon } from "./LineIcon";
import "./HeroActions.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly follow?: ReactNode;
  readonly onChests: () => void;
}

/** Ce que le héros donne à chaque place, et son bonus propre : des icônes et des chiffres. */
function Bonuses({ state, lang, hero }: Pick<Props, "state" | "lang" | "hero">) {
  return (
    <dl className="hero-lines">
      {HERO_SLOTS.map((slot) => {
        const bonus = slotBonusFact(lang, state, hero, slot);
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
          <FactView fact={uniqueBonusFact(lang, hero, state.heroes.owned[hero]?.stars ?? 0)} />
        </dd>
      </div>
    </dl>
  );
}

function Placed({ state, lang, hero }: Pick<Props, "state" | "lang" | "hero">) {
  const fact = servesFact(lang, state, hero);
  return fact === null ? null : <FactView fact={fact} className="hero-placed" />;
}

/** Un héros pas encore trouvé : ses chances par coffre, entier ou en cellules, et ses cellules. */
function NotFound({ state, lang, hero, follow, onChests }: Props) {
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
        {follow}
        <button type="button" className="button button-quiet" onClick={onChests}>
          <LineIcon name="chest" size={20} />
          {t("hero.toChests")}
        </button>
      </div>
    </>
  );
}

export function HeroSheetBody(props: Props) {
  const { state, lang, hero } = props;
  const owned = state.heroes.owned[hero];
  if (owned === undefined) return <NotFound {...props} />;
  const away = awayText(lang, state, hero);
  return (
    <>
      <Bonuses state={state} lang={lang} hero={hero} />
      {away !== null && (
        <p className="account-note" data-testid="hero-away">
          {away}
        </p>
      )}
      <Placed {...{ state, lang, hero }} />
    </>
  );
}
