import type { OrganelleId } from "@o27/data";
import { ORGANELLE_GLYPHS } from "../game/glyphsOrganelles";
import { Glyph } from "./Glyph";
import "./OrganelleGlyph.css";

/**
 * Le pictogramme gravé d'un organite (G-01, G-04) : le même dessin sur la cellule, dans sa
 * fiche, dans la file des chantiers. Muet pour les lecteurs d'écran : c'est ce qui le porte
 * (le médaillon, la ligne) qui dit le nom de l'organite.
 */
export function OrganelleGlyph({ id }: { readonly id: OrganelleId }) {
  return (
    <span className="organelle-glyph" aria-hidden="true">
      <Glyph name={`organelle-${id}`} layers={ORGANELLE_GLYPHS[id]} />
    </span>
  );
}
