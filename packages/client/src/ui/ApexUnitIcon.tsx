import type { ApexLineage } from "@o27/data";
import type { CSSProperties } from "react";
import { apexFigureSrc } from "../game/apexFigure";
import { APEX_UNIT, unitDelay, unitFrame } from "../game/apexUnit";
import type { Alive } from "../game/livingTroops";
import "./Glyph.css";
import "./TroopGlyph.css";
import "./ApexUnitIcon.css";

/**
 * L'APEX en unité de combat (ADR 0116, « Proposition C ») : sa gravure, recadrée et réduite à la
 * taille d'une cellule fille, tête à droite comme elles. Choisie (`swim`), tout son corps avance
 * comme celui d'une cellule fille ; immobile sinon, car elle n'a pas de morceaux qui battent.
 * « Réduire les animations » l'arrête. Elle ne dit rien au lecteur d'écran : son nom est à côté.
 * Les cellules filles de son armée se montrent deux fois plus petites (`TroopIcon`, `small`).
 */
export function ApexUnitIcon({
  lineage,
  size = 20,
  alive = "still",
}: {
  readonly lineage: ApexLineage;
  readonly size?: 20 | 24 | 32;
  readonly alive?: Alive;
}) {
  const frame = unitFrame(lineage);
  const style = { "--troop-delay": `${String(unitDelay(lineage))}s` } as CSSProperties;
  const place: CSSProperties = {
    left: `${String(frame.left)}%`,
    top: `${String(frame.top)}%`,
    width: `${String(frame.width)}%`,
  };
  return (
    <span
      className={`troop-glyph apex-unit is-${String(size)} is-${alive} moves-${APEX_UNIT[lineage].loco}`}
      style={style}
      aria-hidden="true"
      data-apex-unit={lineage}
    >
      <span className="glyph">
        <span className="apex-unit-figure">
          <img src={apexFigureSrc(lineage)} alt="" decoding="async" style={place} />
        </span>
      </span>
    </span>
  );
}
