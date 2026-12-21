import { SIDE_ICON } from "../game/cutIcons";
import type { StoryCamp } from "../game/story";
import { LineIcon } from "./LineIcon";
import "./SideMark.css";

/**
 * L'icône du camp d'en face, au coin de son portrait : le monde ou un autre joueur. Elle double la
 * couleur de l'anneau, qui ne le dit jamais seule (G-57) ; les mêmes icônes que sur la carte.
 */
export function SideMark({ camp }: { readonly camp: StoryCamp }) {
  return (
    <span className="side-mark" aria-hidden="true" data-testid="side-mark" data-camp={camp}>
      <LineIcon name={SIDE_ICON[camp]} size={20} />
    </span>
  );
}
