import { LINE_ICONS } from "../game/lineIcons";
import type { LineIconName } from "../game/lineIcons";

/**
 * Une icône au trait de la v3 (ADR 0139) : le seul fichier qui dessine ces icônes, comme
 * `Glyph.tsx` pour les gravures. Toujours décorative : le bouton ou le texte voisin dit son nom.
 * `filled` : une étoile gagnée, pleine ; une étoile à gagner reste au trait (la forme le dit,
 * pas seulement la couleur).
 */
export function LineIcon(props: {
  readonly name: LineIconName;
  readonly size?: 16 | 20 | 24;
  readonly filled?: boolean;
}) {
  const size = props.size ?? 20;
  return (
    <svg
      className="line-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={props.filled === true ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d={LINE_ICONS[props.name]} />
    </svg>
  );
}
