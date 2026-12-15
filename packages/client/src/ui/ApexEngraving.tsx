import type { ApexLineage } from "@o27/data";
import { apexFigureSrc } from "../game/apexFigure";
import "./ApexEngraving.css";

/**
 * L'APEX dessiné : la gravure de sa lignée (ADR 0065), la même partout. Le propriétaire l'a
 * choisie comme pictogramme de l'APEX en unité (« Proposition C ») : réduite à côté d'un nom
 * (`small`, une ligne de classement, une rencontre, un membre du Hall of Fame), entière dans les
 * grandes vues (`large`). Le nom de la lignée est toujours écrit à côté : l'image se tait.
 */
export function ApexEngraving({
  lineage,
  size,
}: {
  readonly lineage: ApexLineage;
  readonly size: "small" | "large";
}) {
  return (
    <img
      className={`apex-engraving is-${size}`}
      src={apexFigureSrc(lineage)}
      alt=""
      loading="lazy"
      decoding="async"
      data-lineage={lineage}
    />
  );
}
