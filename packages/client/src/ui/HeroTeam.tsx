import type { PlayerState } from "@o27/core";
import type { ReactNode } from "react";
import { HERO_SLOTS } from "@o27/data";
import type { HeroId, HeroSlot, Order, TextKey } from "@o27/data";
import {
  collectionFact,
  houseBonusFact,
  levelFact,
  placeBonusFact,
  slotFact,
} from "../game/heroFacts";
import { amberFact } from "../game/heroPurse";
import { awayFact } from "../game/heroAway";
import { stripShown } from "../game/heroStrip";
import { collectionCount, hasHeroFor, heroMovingImage, heroName } from "../game/heroView";
import { fillText, translate } from "../game/text";
import type { Lang } from "../game/text";
import { followSeen, followWaits } from "../game/followWait";
import { starReady, starReadyAway } from "../game/starList";
import { isVisible } from "../game/unlock";
import { FactView } from "./FactView";
import { GoMark } from "./GoMark";
import { HeroPlate, HeroStars } from "./HeroPlate";
import { HeroStrip } from "./HeroStrip";
import { StarDot } from "./StarDot";
import { WaitBadge } from "./WaitBadge";

interface Props {
  readonly state: PlayerState;
  readonly lang: Lang;
  readonly onOpenHero: (hero: HeroId) => void;
  readonly onCollection: () => void;
  readonly onChests: () => void;
  readonly onOrder: (order: Order) => boolean;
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
function Place({ state, lang, onOpenHero, onChests, slot }: Props & { slot: HeroSlot }) {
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
        <span className="hero-place-free" aria-hidden="true">
          {fits && t("hero.free")}
        </span>
        {!fits && (
          <button type="button" className="button button-quiet" onClick={onChests}>
            {t("hero.toChests")}
          </button>
        )}
      </div>
    );
  }
  const bonus = stripShown(state, slot) ? null : placeBonusFact(lang, state, slot);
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
      <HeroPlate hero={hero} lang={lang} size="big" moving={heroMovingImage(state.heroes, hero)} />
      <strong className="hero-place-name">{heroName(lang, hero)}</strong>
      <span className="hero-place-line">
        <FactView fact={levelFact(lang, owned.level)} />
        {isVisible("heroGrowth", state.tier) && <HeroStars stars={owned.stars} lang={lang} />}
      </span>
      {bonus !== null && <FactView fact={bonus} className="hero-bonus" />}
      {house !== null && <FactView fact={house} className="hero-bonus" />}
      {away !== null && <FactView fact={away} testId={`hero-away-${slot}`} />}
      <StarDot shown={starReady(state, hero)} lang={lang} on="page" />
    </button>
  );
}

function Column(props: Props & { slot: HeroSlot }) {
  const { state, lang, slot, onOrder } = props;
  return (
    <div className="hero-column">
      <Place {...props} />
      {stripShown(state, slot) && (
        <HeroStrip {...{ state, lang, slot, onOrder }} gesture="heroPlaced" />
      )}
    </div>
  );
}

export function HeroTeam(props: Props) {
  const { state, lang } = props;
  const count = collectionCount(state.heroes);
  const collection = collectionFact(lang, count.found, count.all);
  const t = (key: TextKey): string => translate(lang, key);
  const door = fillText(t("hero.collectionDoor"), { count: collection.label });
  const away = starReadyAway(state);
  const waits = followWaits(state);
  const told = away ? t("purse.ready") : waits ? t("essence.choose") : null;
  return (
    <section className="hero-team" data-testid="hero-team">
      <div className="hero-places">
        {HERO_SLOTS.map((slot) => (
          <Column key={slot} {...props} slot={slot} />
        ))}
      </div>
      <div className="hero-team-line">
        <button
          type="button"
          className="link-button hero-door"
          aria-label={told === null ? door : fillText(t("purse.both"), { a: door, b: told })}
          data-testid="hero-collection-door"
          onClick={() => {
            followSeen(state);
            props.onCollection();
          }}
        >
          <FactView fact={collection} />
          <GoMark />
          <StarDot shown={away} lang={lang} on="page" />
          <WaitBadge
            waiting={waits && !away ? { count: 1, tone: "reward" } : undefined}
            on="page"
            testId="follow-dot"
          />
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
