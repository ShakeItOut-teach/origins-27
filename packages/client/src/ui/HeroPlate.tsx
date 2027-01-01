import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { heroImage, heroMedalImage, rarityName, rarityOf, starsLabel } from "../game/heroView";
import type { Lang } from "../game/text";
import type { HeroStage } from "../game/heroLife";
import { HeroFigure } from "./HeroFigure";
import { LineIcon } from "./LineIcon";
import "./HeroMedal.css";

/**
 * La planche d'un héros (ADR 0139) : sa gravure sur le papier, dans le cadre de sa rareté, avec
 * le nom de la rareté écrit (la couleur n'est jamais seule à le dire). Un héros pas encore
 * trouvé montre sa silhouette noire, très floutée, et le cadenas au trait par-dessus. Le
 * propriétaire, le 20/12/2026 : « Un flou très fort et le héros en noir, on décrit a peine la futur
 * forme pour le héros non decouvert », et « Cadenas en plus c'est bien ».
 */
export function HeroPlate(props: {
  readonly hero: HeroId;
  readonly lang: Lang;
  readonly unknown?: boolean;
  readonly size?: "card" | "big";
  readonly moving?: string | null;
  readonly stage?: HeroStage;
}) {
  const moving = props.moving ?? null;
  const rarity = rarityOf(props.hero);
  return (
    <div
      className={`hero-frame rarity-${rarity} hero-plate-${props.size ?? "card"}${props.unknown === true ? " is-unknown" : ""}`}
    >
      {moving === null ? (
        <div className="hero-paper">
          <img src={heroImage(props.hero)} alt="" decoding="async" />
        </div>
      ) : (
        <HeroFigure hero={props.hero} moving={moving} stage={props.stage ?? "place"} />
      )}
      {props.unknown === true && <HeroLock />}
      <span className="hero-rarity-tag">{rarityName(props.lang, rarity)}</span>
    </div>
  );
}

/** Le cadenas d'un héros pas encore obtenu (G-07) : au trait, sans halo ni cadre. */
function HeroLock() {
  return (
    <span className="hero-lock" data-testid="hero-lock">
      <LineIcon name="lock" />
    </span>
  );
}

export function HeroMedal(props: { readonly hero: HeroId; readonly unknown?: boolean }) {
  const rarity = rarityOf(props.hero);
  return (
    <span className={`hero-medal rarity-${rarity}${props.unknown === true ? " is-unknown" : ""}`}>
      <span className="hero-paper">
        <img src={heroMedalImage(props.hero)} alt="" decoding="async" loading="lazy" />
      </span>
      {props.unknown === true && <HeroLock />}
    </span>
  );
}

/** Les étoiles d'un héros : pleines pour celles gagnées, au trait pour les autres. */
export function HeroStars(props: {
  readonly stars: number;
  readonly lang: Lang;
  readonly fresh?: boolean;
}) {
  return (
    <span className="hero-stars" role="img" aria-label={starsLabel(props.lang, props.stars)}>
      {Array.from({ length: HEROES.maxStars }, (_, index) => (
        <LineIcon
          key={index}
          name="star"
          size={20}
          filled={index < props.stars}
          className={props.fresh === true && index === props.stars - 1 ? "is-fresh" : ""}
        />
      ))}
    </span>
  );
}
