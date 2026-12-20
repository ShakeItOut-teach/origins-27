import { chestChances, levelUpCost } from "@o27/core";
import type { OrderResult, OwnedHero, PlayerState } from "@o27/core";
import { HEROES, HERO_SLOTS } from "@o27/data";
import type { HeroId, Order, TextKey } from "@o27/data";
import {
  cellsProgress,
  chancePercent,
  heroName,
  rarityOf,
  slotBonusText,
  slotFits,
  slotOf,
  uniqueText,
} from "../game/heroView";
import { formatCount, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly hero: HeroId;
  readonly send: (order: Order) => OrderResult;
  readonly onDevour: () => void;
  readonly onChests: () => void;
}

/** Ce que le héros donne à chaque place, et son bonus propre. */
function Bonuses({ lang, hero, owned }: { lang: Lang; hero: HeroId; owned: OwnedHero }) {
  const t = (key: TextKey): string => translate(lang, key);
  return (
    <dl className="hero-lines">
      {HERO_SLOTS.map((slot) => {
        const bonus = slotBonusText(lang, hero, owned, slot);
        return (
          <div key={slot}>
            <dt>
              <LineIcon name={slot === "offense" ? "attack" : "defense"} size={16} />
              {t(slot === "offense" ? "hero.atOffense" : "hero.atDefense")}
            </dt>
            <dd className={bonus === null ? "is-off" : undefined}>{bonus ?? t("hero.notThere")}</dd>
          </div>
        );
      })}
      <div>
        <dt>
          <LineIcon name="star" size={16} />
          {t("hero.unique")}
        </dt>
        <dd>
          {uniqueText(lang, hero)}
          <small>{t("hero.uniqueNote")}</small>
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
        <p className="hero-placed">
          <LineIcon name="done" size={16} />
          {t(held === "offense" ? "hero.placedOffense" : "hero.placedDefense")}
        </p>
      )}
      {HERO_SLOTS.filter((slot) => slot !== held && slotFits(hero, slot)).map((slot) => (
        <button
          key={slot}
          type="button"
          className="button button-quiet"
          data-testid={`hero-assign-${slot}`}
          onClick={() => send({ type: "assignHero", slot, hero })}
        >
          <LineIcon name={slot === "offense" ? "attack" : "defense"} size={20} />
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
  const amber = state.heroes.amber;
  const prey = Object.keys(state.heroes.owned).length > 1;
  return (
    <>
      {cost === null ? (
        <p className="hero-note">{t("hero.levelMax")}</p>
      ) : amber >= cost ? (
        <button
          type="button"
          className="button hero-level-up"
          data-testid="hero-level-up"
          onClick={() => send({ type: "levelUpHero", hero })}
        >
          <LineIcon name="levelUp" size={20} />
          {t("hero.levelUp").replace("{n}", String(owned.level + 1))}
          <span className="hero-cost">
            <LineIcon name="amber" size={16} />
            {t("hero.levelUpCost").replace("{n}", formatCount(cost, lang))}
          </span>
        </button>
      ) : (
        <p className="hero-refusal">
          <LineIcon name="amber" size={20} />
          {t("hero.amberMissing")
            .replace("{n}", formatCount(cost - amber, lang))
            .replace("{level}", String(owned.level + 1))}
        </p>
      )}
      {prey && (
        <button type="button" className="hero-row" data-testid="hero-devour" onClick={onDevour}>
          <LineIcon name="devour" size={24} />
          <span>
            <strong>{t("hero.devour")}</strong>
            <span>
              {t("hero.devourNote")
                .replace("{name}", heroName(lang, hero))
                .replace("{n}", String(HEROES.devourPercent))}
            </span>
          </span>
          <LineIcon name="next" size={20} />
        </button>
      )}
    </>
  );
}

/** Un héros pas encore trouvé : d'où il vient, et combien de cellules le forment. */
function NotFound({ state, lang, hero, onChests }: Props) {
  const t = (key: TextKey): string => translate(lang, key);
  const chance = chestChances().find((one) => one.rarity === rarityOf(hero));
  const cells = cellsProgress(state.heroes, hero);
  return (
    <>
      <p className="hero-note">
        {t("hero.howToGet")
          .replace("{whole}", chancePercent(lang, chance?.wholePpm ?? 0))
          .replace("{n}", String(HEROES.cellsPerChest))
          .replace("{cells}", chancePercent(lang, chance?.cellsPpm ?? 0))
          .replace("{need}", String(cells.of))}
      </p>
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
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  if (owned === undefined) return <NotFound {...props} />;
  const cells = cellsProgress(state.heroes, hero);
  return (
    <>
      <Bonuses lang={lang} hero={hero} owned={owned} />
      <p className="hero-note">
        <LineIcon name="heroCells" size={16} />
        {t("hero.cellsLine")
          .replace("{n}", String(cells.n))
          .replace("{max}", String(cells.of))
          .replace("{stars}", String(HEROES.maxStars))}
      </p>
      <Placing {...props} />
      <Growing {...props} />
    </>
  );
}
