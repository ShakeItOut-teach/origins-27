import { Glyph } from "./Glyph";
import { SCREEN_GLYPHS } from "../game/glyphs";
import type { ScreenGlyph as Id } from "../game/glyphs";
import "./ScreenGlyph.css";

/**
 * L'icône gravée d'un bouton du haut de l'écran (ADR 0089) : le jour et la bouée « ? ». La langue
 * et les mots du jeu sont dans la fiche « Ma partie » (ADR 0098). Le bouton qui porte l'icône
 * garde son nom pour les lecteurs d'écran.
 */
export function ScreenGlyph({ id }: { readonly id: Id }) {
  return (
    <span className={`screen-glyph is-${id}`}>
      <Glyph name={`screen-${id}`} layers={SCREEN_GLYPHS[id]} />
    </span>
  );
}
