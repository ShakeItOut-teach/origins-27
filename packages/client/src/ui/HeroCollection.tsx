import type { PlayerState } from "@o27/core";
import type { HeroId, TextKey } from "@o27/data";
import { useMemo } from "react";
import { cellsFact, collectionFact, heroLegend, levelFact, slotFact } from "../game/heroFacts";
import type { Fact } from "../game/facts";
import {
  cellsProgress,
  collectionCount,
  collectionShelves,
  heroName,
  rarityName,
  slotOf,
} from "../game/heroView";
import { fillText } from "../game/researchTree";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { HeroMedal } from "./HeroPlate";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import { LineIcon } from "./LineIcon";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
  /** Revient à l'équipe, en tête de l'onglet. */
  readonly onBack: () => void;
}

/**
 * Ce que montre une carte : la place qu'il tient, son niveau, ses cellules réunies (un héros pas
 * trouvé : ses cellules seulement, sa silhouette dit le reste).
 */
function cardFacts(state: PlayerState, lang: Lang, hero: HeroId): Fact[] {
  const owned = state.heroes.owned[hero];
  const slot = slotOf(state.heroes, hero);
  const cells = cellsProgress(state.heroes, hero);
  return [
    ...(slot === null ? [] : [slotFact(lang, slot)]),
    ...(owned === undefined ? [] : [levelFact(lang, owned.level)]),
    ...(owned === undefined || cells.n > 0 ? [cellsFact(lang, cells.n, cells.of)] : []),
  ];
}

/** Une carte de la collection : le héros trouvé, ou sa silhouette et ses cellules réunies. */
function Card({
  state,
  lang,
  onOpenHero,
  hero,
}: Omit<Props, "onBack"> & { readonly hero: HeroId }) {
  const unknown = state.heroes.owned[hero] === undefined;
  const facts = cardFacts(state, lang, hero);
  return (
    <li>
      <button
        type="button"
        className={`button-quiet hero-card${unknown ? " is-unknown" : ""}`}
        aria-label={
          unknown
            ? fillText(translate(lang, "hero.cardToFind"), { name: heroName(lang, hero) })
            : undefined
        }
        data-testid={`hero-card-${hero}`}
        onClick={() => {
          onOpenHero(hero);
        }}
      >
        <HeroMedal hero={hero} unknown={unknown} />
        <strong>{heroName(lang, hero)}</strong>
        {facts.map((fact) => (
          <FactView key={fact.label} fact={fact} className="hero-card-fact" />
        ))}
      </button>
    </li>
  );
}

/**
 * La collection (ADR 0139), ouverte depuis l'équipe : les quatorze héros, du Mythique au Commun.
 * Un héros pas encore trouvé montre sa silhouette, son nom et ses cellules réunies : on voit ce
 * qu'on cherche. En icônes et en chiffres, la légende au « ? » (G-60).
 */
export function HeroCollection(props: Props) {
  const { state, lang } = props;
  const t = (key: TextKey): string => translate(lang, key);
  const count = collectionCount(state.heroes);
  const legend = useLegend("legendCollection");
  const shown = legend.open;
  const entries = useMemo(
    () =>
      shown
        ? heroLegend(lang, [
            collectionFact(lang, count.found, count.all),
            ...collectionShelves(state.heroes).flatMap((shelf) =>
              shelf.heroes.flatMap((hero) => cardFacts(state, lang, hero)),
            ),
          ])
        : [],
    [shown, lang, state, count.found, count.all],
  );
  return (
    <section className="hero-collection" data-testid="hero-collection">
      <div className="heroes-top">
        <button
          type="button"
          className="glyph-button hero-back"
          aria-label={t("hero.back")}
          data-testid="hero-collection-back"
          onClick={props.onBack}
        >
          <LineIcon name="previous" />
        </button>
        <FactView fact={collectionFact(lang, count.found, count.all)} />
        <LegendButton legend={legend} label={t("legend.open")} />
      </div>
      <IconLegend legend={legend} label={t("legend.title")} entries={entries} />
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
