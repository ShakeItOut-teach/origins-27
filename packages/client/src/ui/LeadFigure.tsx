import type { HeroId } from "@o27/data";
import type { HeroStage } from "../game/heroLife";
import { heroImage, heroMovingImage, rarityName, rarityOf } from "../game/heroView";
import type { Lang } from "../game/text";
import { HeroFigure } from "./HeroFigure";
import { LineIcon } from "./LineIcon";
import "./HeroMedal.css";
import "./LeadFigure.css";

export function LeadFigure({
  hero,
  stage,
  moves = true,
  lang,
}: {
  readonly hero: HeroId | null;
  readonly stage: HeroStage;
  readonly moves?: boolean;
  readonly lang?: Lang;
}) {
  if (hero === null)
    return (
      <div className="lead-figure is-empty">
        <LineIcon name="heroes" size={24} />
      </div>
    );
  return (
    <div className={`lead-figure hero-frame rarity-${rarityOf(hero)}`} data-testid="lead-figure">
      {moves ? (
        <HeroFigure hero={hero} moving={heroMovingImage(hero)} stage={stage} />
      ) : (
        <div className="hero-paper">
          <img src={heroImage(hero)} alt="" decoding="async" />
        </div>
      )}
      {lang !== undefined && (
        <span className="hero-rarity-tag">{rarityName(lang, rarityOf(hero))}</span>
      )}
    </div>
  );
}
