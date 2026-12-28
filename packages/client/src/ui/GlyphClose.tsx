import { LineIcon } from "./LineIcon";
import "./GlyphClose.css";

/**
 * La croix qui ferme une fenêtre, en haut à droite (charte, G-17) : un rond de 44 px à toucher,
 * la croix au trait dedans (ADR 0138). Son nom est dit aux lecteurs d'écran.
 */
export function GlyphClose(props: {
  readonly label: string;
  readonly isWaiting?: boolean;
  readonly onClose: () => void;
}) {
  const { isWaiting = false } = props;
  return (
    <button
      type="button"
      className="glyph-close"
      aria-label={props.label}
      data-testid="glyph-close"
      disabled={isWaiting}
      onClick={props.onClose}
    >
      <LineIcon name="close" size={20} />
      {isWaiting && "…"}
    </button>
  );
}
