import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { HERO_SLOTS } from "@o27/data";
import type { HeroId, HeroSlot, TextKey } from "@o27/data";
import {
  amberFact,
  collectionFact,
  houseBonusFact,
  levelFact,
  placeBonusFact,
  slotFact,
} from "../game/heroFacts";
import { awayFact } from "../game/heroAway";
import { collectionCount, hasHeroFor, heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { HeroPlate, HeroStars } from "./HeroPlate";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
  readonly onCollection: () => void;
  readonly onChests: () => void;
  /** Le « ? » de la légende, au bout de la ligne sous l'équipe : il ne prend pas de rangée à lui. */
  readonly help: ReactNode;
  /** La légende ouverte, juste sous ce « ? ». */
  readonly children?: ReactNode;
}

/**
 * Une place de l'équipe : son héros en grand (son nom, son niveau, ses étoiles, ce qu'il ajoute),
 * ou la place libre et le bouton qui la remplit. Des icônes et des chiffres (G-60) ; la place
 * libre dit sa phrase aux lecteurs d'écran, et son bouton le chemin (G-38).
 */
function Place({
  state,
  lang,
  onOpenHero,
  onCollection,
  onChests,
  slot,
}: Props & { slot: HeroSlot }) {
  const t = (key: TextKey): string => translate(lang, key);
  const hero = state.heroes[slot];
  const owned = hero === null ? undefined : state.heroes.owned[hero];
  if (hero === null || owned === undefined) {
    const fits = hasHeroFor(state.heroes, slot);
    return (
      <div
        className="hero-place is-empty"
        role="group"
        aria-label={t(fits ? "hero.slotFreeFits" : "hero.slotFreeNone")}
        data-testid={`hero-place-${slot}`}
      >
        <FactView fact={slotFact(lang, slot)} />
        <span className="hero-place-free" aria-hidden="true" />
        <button
          type="button"
          className="button button-quiet"
          onClick={fits ? onCollection : onChests}
        >
          {t(fits ? "hero.choose" : "hero.toChests")}
        </button>
      </div>
    );
  }
  const bonus = placeBonusFact(lang, state, slot);
  const house = houseBonusFact(lang, state, slot);
  const away = awayFact(lang, state, hero);
  return (
    <button
      type="button"
      className="button-quiet hero-place"
      data-testid={`hero-place-${slot}`}
      onClick={() => {
        onOpenHero(hero);
      }}
    >
      <FactView fact={slotFact(lang, slot)} />
      <HeroPlate hero={hero} lang={lang} size="big" />
      <strong className="hero-place-name">{heroName(lang, hero)}</strong>
      <span className="hero-place-line">
        <FactView fact={levelFact(lang, owned.level)} />
        <HeroStars stars={owned.stars} lang={lang} />
      </span>
      {bonus !== null && <FactView fact={bonus} className="hero-bonus" />}
      {house !== null && <FactView fact={house} className="hero-bonus" />}
      {away !== null && <FactView fact={away} testId={`hero-away-${slot}`} />}
    </button>
  );
}

/**
 * L'équipe (ADR 0139), en tête de l'onglet Héros : les deux places en grand, puis la porte de la
 * collection, l'ambre et le « ? » de la légende, en icônes et en chiffres. L'ambre n'existe qu'à partir de son palier
 * (`heroGrowth`, celui des troupes).
 */
export function HeroTeam(props: Props) {
  const { state, lang } = props;
  const count = collectionCount(state.heroes);
  const collection = collectionFact(lang, count.found, count.all);
  return (
    <section className="hero-team" data-testid="hero-team">
      <div className="hero-places">
        {HERO_SLOTS.map((slot) => (
          <Place key={slot} {...props} slot={slot} />
        ))}
      </div>
      <div className="hero-team-line">
        <button
          type="button"
          className="link-button hero-door"
          aria-label={fillText(translate(lang, "hero.collectionDoor"), {
            count: collection.label,
          })}
          data-testid="hero-collection-door"
          onClick={props.onCollection}
        >
          <FactView fact={collection} />
          <GoMark />
        </button>
        {isVisible("heroGrowth", state.tier) && (
          <FactView fact={amberFact(lang, state.heroes.amber)} className="hero-amber" />
        )}
        {props.help}
      </div>
      {props.children}
    </section>
  );
}
