import { SCREEN_GLYPHS } from "../game/glyphs";
import { Glyph } from "./Glyph";
import "./GlyphClose.css";

/**
 * La croix gravée qui ferme une fenêtre, en haut à droite (charte, G-17) : une case de 48 px à
 * toucher, la gravure de 24 px, comme une icône de titre de fiche (G-05). Son nom est dit aux
 * lecteurs d'écran.
 */
export function GlyphClose(props: { readonly label: string; readonly onClose: () => void }) {
  return (
    <button
      type="button"
      className="glyph-close"
      aria-label={props.label}
      data-testid="glyph-close"
      onClick={props.onClose}
    >
      <span className="glyph-close-art" aria-hidden="true">
        <Glyph name="screen-close" layers={SCREEN_GLYPHS.close} />
      </span>
    </button>
  );
}
