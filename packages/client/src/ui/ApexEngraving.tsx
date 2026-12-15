import type { ApexLineage } from "@o27/data";
import { apexFigureSrc } from "../game/apexFigure";
import "./ApexEngraving.css";

/**
 * L'APEX en grand : la planche gravée de sa lignée (ADR 0065), encadrée, pleine largeur de sa
 * case. Pour les grandes vues (sa ligne, une rencontre ouverte, le meilleur APEX, le journal) ;
 * dans une liste, l'APEX se montre en unité, `ApexUnitIcon` (ADR 0116). Le nom de la lignée
 * est toujours écrit à côté : l'image se tait.
 */
export function ApexEngraving({ lineage }: { readonly lineage: ApexLineage }) {
  return (
    <img
      className="apex-engraving"
      src={apexFigureSrc(lineage)}
      alt=""
      loading="lazy"
      decoding="async"
      data-lineage={lineage}
    />
  );
}
