import type { ScreenGlyph as Id } from "../game/glyphs";
import { LineIcon } from "./LineIcon";
import "./ScreenGlyph.css";

/**
 * L'icône d'un bouton du haut de l'écran ou d'un repère : au trait, sans case autour (charte v3,
 * ADR 0138). Le bouton qui la porte garde son nom pour les lecteurs d'écran.
 */
export function ScreenGlyph({ id }: { readonly id: Id }) {
  return (
    <span className={`screen-glyph is-${id}`}>
      <LineIcon name={id} />
    </span>
  );
}
