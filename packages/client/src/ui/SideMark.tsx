import type { CutSide } from "../game/cutTargets";
import "./SideShape.css";
import "./SideMark.css";

/**
 * La forme d'un camp, celle de la pastille de la carte (G-57) : un rond pour le monde, un losange
 * pour un autre joueur, un anneau pour un allié. Elle double la couleur ; jamais une icône au trait
 * (le propriétaire, 21/12/2026 : « Oui, enlève l'icône du camp des Récits aussi », ADR 0152).
 */
export function SideShape({ side }: { readonly side: CutSide }) {
  return <i className={`cut-dot is-${side}`} data-testid="cut-side-shape" data-side={side} />;
}

/** La forme du camp d'en face, au coin de son portrait, sur un rond du panneau qui la détache. */
export function SideMark({ camp }: { readonly camp: CutSide }) {
  return (
    <span className="side-mark" aria-hidden="true" data-testid="side-mark" data-camp={camp}>
      <SideShape side={camp} />
    </span>
  );
}
