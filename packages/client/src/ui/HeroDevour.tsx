import { devourGain } from "@o27/core";
import type { Heroes, OrderResult } from "@o27/core";
import { HEROES, HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import { heroName, preyFor, slotBonusText, slotFits, slotOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { HeroMedal } from "./HeroPlate";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly heroes: Heroes;
  readonly lang: Lang;
  readonly eater: HeroId;
}

/** Le choix du héros dévoré : tous les autres héros trouvés. */
export function DevourPick(props: Props & { readonly onPick: (eaten: HeroId) => void }) {
  const { heroes, lang, eater } = props;
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <>
      <p className="hero-note">
        {t("hero.devourPickNote")
          .replace("{name}", heroName(lang, eater))
          .replace("{n}", String(HEROES.devourPercent))}
      </p>
      <ul className="hero-prey">
        {preyFor(heroes, eater).map((hero) => (
          <li key={hero}>
            <button
              type="button"
              className="hero-row"
              data-testid={`hero-prey-${hero}`}
              onClick={() => {
                props.onPick(hero);
              }}
            >
              <HeroMedal hero={hero} />
              <span>
                <strong>{heroName(lang, hero)}</strong>
                <span>
                  {t("hero.level").replace("{n}", String(heroes.owned[hero]?.level ?? 1))}
                </span>
              </span>
              <LineIcon name="next" size={20} />
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * L'aperçu avant et après (règle F-13, confirmation en deux temps) : le dévoré disparaît, le
 * dévoreur se renforce ; ses bonus barrés puis nouveaux ; « Rien ne le rend » ; puis confirmer.
 */
export function DevourPreview(
  props: Props & {
    readonly eaten: HeroId;
    readonly send: (order: Order) => OrderResult;
    readonly onDone: () => void;
    readonly onOther: () => void;
  },
) {
  const { heroes, lang, eater, eaten } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const big = heroes.owned[eater];
  const small = heroes.owned[eaten];
  if (big === undefined || small === undefined) return null;
  const after = { ...big, absorbed: big.absorbed + devourGain(eaten, small) };
  return (
    <>
      <div className="hero-devour">
        <div>
          <HeroMedal hero={eaten} />
          <strong>{heroName(lang, eaten)}</strong>
          <span>{t("hero.vanishes").replace("{n}", String(small.level))}</span>
        </div>
        <LineIcon name="devour" size={24} />
        <div>
          <HeroMedal hero={eater} big />
          <strong>{heroName(lang, eater)}</strong>
          <span>{t("hero.grows").replace("{n}", String(big.level))}</span>
        </div>
      </div>
      <dl className="hero-lines hero-before-after">
        {HERO_SLOTS.filter((slot) => slotFits(eater, slot)).map((slot) => (
          <div key={slot}>
            <dt>
              <s>{slotBonusText(lang, eater, big, slot)}</s>
            </dt>
            <dd>
              <LineIcon name="next" size={16} />
              {slotBonusText(lang, eater, after, slot)}
            </dd>
          </div>
        ))}
      </dl>
      <p className="hero-refusal" role="alert">
        <LineIcon name="warning" size={20} />
        <span>
          <span>{t("hero.devourWarn").replace("{name}", heroName(lang, eaten))}</span>
          <span>{t("hero.devourCellsKept")}</span>
          {slotOf(heroes, eaten) !== null && <span>{t("hero.devourFreesSlot")}</span>}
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
          {t("hero.devourConfirm").replace("{name}", heroName(lang, eaten))}
        </button>
      </div>
    </>
  );
}
