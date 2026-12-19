import type { PlayerState } from "@o27/core";
import { HERO_SLOT_KEYS } from "@o27/data";
import type { HeroId, TextKey } from "@o27/data";
import {
  cellsProgress,
  collectionCount,
  collectionShelves,
  heroName,
  rarityName,
  slotOf,
} from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { HeroMedal } from "./HeroPlate";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
}

/** Une carte de la collection : le héros trouvé, ou sa silhouette et ses cellules réunies. */
function Card({ state, lang, onOpenHero, hero }: Props & { readonly hero: HeroId }) {
  const t = (key: TextKey): string => translate(lang, key);
  const owned = state.heroes.owned[hero];
  const slot = slotOf(state.heroes, hero);
  const cells = cellsProgress(state.heroes, hero);
  const line =
    owned === undefined
      ? t("hero.toFind")
      : slot === null
        ? t("hero.level").replace("{n}", String(owned.level))
        : t("hero.atSlot")
            .replace("{n}", String(owned.level))
            .replace("{slot}", t(HERO_SLOT_KEYS[slot]));
  return (
    <li>
      <button
        type="button"
        className={`hero-card${owned === undefined ? " is-unknown" : ""}`}
        data-testid={`hero-card-${hero}`}
        onClick={() => {
          onOpenHero(hero);
        }}
      >
        <HeroMedal hero={hero} unknown={owned === undefined} />
        <strong>{heroName(lang, hero)}</strong>
        <span>{line}</span>
        {(owned === undefined || cells.n > 0) && (
          <span className="hero-card-cells">
            {t("hero.cellsOf").replace("{n}", String(cells.n)).replace("{max}", String(cells.of))}
          </span>
        )}
      </button>
    </li>
  );
}

/**
 * La collection (ADR 0139) : les quatorze héros, du Mythique au Commun. Un héros pas encore
 * trouvé montre sa silhouette, son nom, « à découvrir » et ses cellules réunies : on voit ce
 * qu'on cherche.
 */
export function HeroCollection(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const count = collectionCount(state.heroes);
  return (
    <section className="hero-collection" data-testid="hero-collection">
      <p className="hero-note">
        {t("hero.collectionCount")
          .replace("{n}", String(count.found))
          .replace("{max}", String(count.all))}
      </p>
      {collectionShelves(state.heroes).map((shelf) => (
        <section key={shelf.rarity} className="hero-shelf">
          <h3 className={`hero-caps hero-shelf-head rarity-${shelf.rarity}`}>
            <i className={`hero-dot rarity-${shelf.rarity}`} aria-hidden />
            {rarityName(lang, shelf.rarity)}
            <span>
              {t("hero.progress")
                .replace("{n}", String(shelf.found))
                .replace("{max}", String(shelf.heroes.length))}
            </span>
          </h3>
          <ul className="hero-grid">
            {shelf.heroes.map((hero) => (
              <Card key={hero} {...props} hero={hero} />
            ))}
          </ul>
        </section>
      ))}
    </section>
  );
}
