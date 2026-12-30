import type { PlayerState } from "@o27/core";
import type { HeroId, TextKey } from "@o27/data";
import { useMemo } from "react";
import { cardFacts, collectionFact, collectionLegend, followedFact } from "../game/heroFacts";
import { collectionCount, collectionShelves, heroName, rarityName } from "../game/heroView";
import { starReady } from "../game/starList";
import { countOf, fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { FactView } from "./FactView";
import { FollowLine } from "./FollowLine";
import { HeroMedal } from "./HeroPlate";
import { IconLegend, LegendButton } from "./IconLegend";
import { useLegend } from "../game/useLegend";
import { LineIcon } from "./LineIcon";
import { StarDot } from "./StarDot";
import "./HeroCaps.css";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
  readonly onBack: () => void;
}

/** Une carte de la collection : le héros trouvé, ou sa silhouette et ses cellules réunies. */
function Card({
  state,
  lang,
  onOpenHero,
  hero,
}: Omit<Props, "onBack"> & { readonly hero: HeroId }) {
  const unknown = state.heroes.owned[hero] === undefined;
  const facts = cardFacts(lang, state, hero);
  const followed = followedFact(lang, state, hero);
  const toFind = fillText(translate(lang, "hero.cardToFind"), { name: heroName(lang, hero) });
  const said =
    followed === null
      ? toFind
      : fillText(translate(lang, "purse.both"), { a: toFind, b: followed.label });
  const look = `${unknown ? " is-unknown" : ""}${followed === null ? "" : " is-followed"}`;
  return (
    <li>
      <button
        type="button"
        className={`button-quiet hero-card${look}`}
        aria-label={unknown ? said : undefined}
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
        {followed !== null && (
          <FactView
            fact={followed}
            className="hero-card-fact hero-card-followed"
            testId="hero-card-followed"
          />
        )}
        <StarDot shown={starReady(state, hero)} lang={lang} on="page" />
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
  const entries = useMemo(() => (shown ? collectionLegend(lang, state) : []), [shown, lang, state]);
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
      <FollowLine {...{ state, lang }} />
      {collectionShelves(state.heroes).map((shelf) => (
        <section key={shelf.rarity} className="hero-shelf">
          <h3 className={`hero-caps hero-shelf-head rarity-${shelf.rarity}`}>
            <i className={`hero-dot rarity-${shelf.rarity}`} aria-hidden />
            {rarityName(lang, shelf.rarity)}
            <span>{countOf(lang, shelf.found, shelf.heroes.length)}</span>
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
