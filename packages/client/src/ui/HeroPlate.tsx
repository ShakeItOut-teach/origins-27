import { HEROES } from "@o27/data";
import type { HeroId } from "@o27/data";
import { heroImage, rarityName, rarityOf } from "../game/heroView";
import { translate } from "../game/text";
import type { Lang } from "../game/text";
import { LineIcon } from "./LineIcon";

/**
 * La planche d'un héros (ADR 0139) : sa gravure sur le papier, dans le cadre de sa rareté, avec
 * le nom de la rareté écrit (la couleur n'est jamais seule à le dire). Un héros pas encore
 * trouvé montre sa silhouette assombrie, et le cadenas au trait par-dessus. Le propriétaire, le
 * 20/12/2026 : « Tant qu'on a pas unlcok le héros, leurs images sont très floutees », puis « Non
 * je veux qu'elles soient floues les images tant que c'est pas debloqué. Cadenas en plus c'est
 * bien ».
 */
export function HeroPlate(props: {
  readonly hero: HeroId;
  readonly lang: Lang;
  readonly unknown?: boolean;
  readonly size?: "card" | "big";
}) {
  const rarity = rarityOf(props.hero);
  return (
    <div
      className={`hero-frame rarity-${rarity} hero-plate-${props.size ?? "card"}${props.unknown === true ? " is-unknown" : ""}`}
    >
      <div className="hero-paper">
        <img src={heroImage(props.hero)} alt="" decoding="async" />
      </div>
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

/** Le médaillon rond d'un héros : la collection, dévorer. */
export function HeroMedal(props: {
  readonly hero: HeroId;
  readonly unknown?: boolean;
  readonly big?: boolean;
}) {
  const rarity = rarityOf(props.hero);
  return (
    <span
      className={`hero-medal rarity-${rarity}${props.unknown === true ? " is-unknown" : ""}${props.big === true ? " is-big" : ""}`}
    >
      <span className="hero-paper">
        <img src={heroImage(props.hero)} alt="" decoding="async" loading="lazy" />
      </span>
      {props.unknown === true && <HeroLock />}
    </span>
  );
}

/** Les étoiles d'un héros : pleines pour celles gagnées, au trait pour les autres. */
export function HeroStars(props: { readonly stars: number; readonly lang: Lang }) {
  const label = translate(props.lang, "hero.stars")
    .replace("{n}", String(props.stars))
    .replace("{max}", String(HEROES.maxStars));
  return (
    <span className="hero-stars" role="img" aria-label={label}>
      {Array.from({ length: HEROES.maxStars }, (_, index) => (
        <LineIcon key={index} name="star" size={20} filled={index < props.stars} />
      ))}
    </span>
  );
}
