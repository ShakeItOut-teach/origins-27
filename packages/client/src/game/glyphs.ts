/**
 * Où trouver l'icône gravée d'un onglet, d'une rubrique ou d'un bouton de l'écran (ADR 0089).
 * Un onglet ou une rubrique ajouté sans icône est refusé par le compilateur.
 */
import type { Layer } from "./engrave";
import type { Rubric } from "./tabs";
import { OCEAN_GLYPH, RUBRIC_GLYPHS_A } from "./glyphsRubricsA";
import { RUBRIC_GLYPHS_B } from "./glyphsRubricsB";

export { SCREEN_GLYPHS } from "./glyphsScreen";
export type { ScreenGlyph } from "./glyphsScreen";
export { ALLIANCE_GLYPH, TAB_GLYPHS } from "./glyphsTabs";

const RUBRIC_GLYPHS: Readonly<Record<Rubric, readonly Layer[]>> = {
  ...RUBRIC_GLYPHS_A,
  ...RUBRIC_GLYPHS_B,
};

/** L'icône d'une rubrique ; la goutte devient l'océan quand la carte du monde s'ouvre. */
export function rubricGlyph(
  rubric: Rubric,
  ocean: boolean,
): { readonly name: string; readonly layers: readonly Layer[] } {
  if (rubric === "chart" && ocean) return { name: "rubric-ocean", layers: OCEAN_GLYPH };
  return { name: `rubric-${rubric}`, layers: RUBRIC_GLYPHS[rubric] };
}
