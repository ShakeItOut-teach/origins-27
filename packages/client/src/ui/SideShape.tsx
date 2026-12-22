import type { CutSide } from "../game/cutTargets";
import "./SideShape.css";

/**
 * La forme d'un camp, celle de la pastille de la carte (G-57) : un rond pour le monde, un losange
 * pour un autre joueur, un anneau pour un allié. Elle double la couleur ; jamais une icône au trait
 * (le propriétaire, 21/12/2026 : « Oui, enlève l'icône du camp des Récits aussi », ADR 0152).
 * Écrite une seule fois, pour la carte, sa foule et sa légende (`you` : votre cellule), comme pour
 * les Récits.
 */
export function SideShape({ side }: { readonly side: CutSide | "you" }) {
  return <i className={`side-shape is-${side}`} data-testid="cut-side-shape" data-side={side} />;
}
