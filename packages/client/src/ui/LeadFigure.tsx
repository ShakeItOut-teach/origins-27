import type { HeroId } from "@o27/data";
import type { HeroStage } from "../game/heroLife";
import { heroMovingImage, rarityOf } from "../game/heroView";
import { HeroFigure } from "./HeroFigure";
import { LineIcon } from "./LineIcon";
import "./HeroMedal.css";
import "./LeadFigure.css";

export function LeadFigure({
  hero,
  stage,
}: {
  readonly hero: HeroId | null;
  readonly stage: HeroStage;
}) {
  if (hero === null)
    return (
      <div className="lead-figure is-empty">
        <LineIcon name="heroes" size={24} />
      </div>
    );
  return (
    <div className={`lead-figure hero-frame rarity-${rarityOf(hero)}`} data-testid="lead-figure">
      <HeroFigure hero={hero} moving={heroMovingImage(hero)} stage={stage} />
    </div>
  );
}
