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

/** Les portes de Plus n'ont pas d'icône : elles sont écrites (ADR 0138). */
type Engraved = Exclude<Rubric, "hub">;

/** Une rubrique qui a son icône gravée : toutes, sauf la page des portes. */
export function engraved(rubric: Rubric): rubric is Engraved {
  return rubric !== "hub";
}

const RUBRIC_GLYPHS: Readonly<Record<Engraved, readonly Layer[]>> = {
  ...RUBRIC_GLYPHS_A,
  ...RUBRIC_GLYPHS_B,
};

/** L'icône d'une rubrique ; la goutte devient l'océan quand la carte du monde s'ouvre. */
export function rubricGlyph(
  rubric: Engraved,
  ocean: boolean,
): { readonly name: string; readonly layers: readonly Layer[] } {
  if (rubric === "chart" && ocean) return { name: "rubric-ocean", layers: OCEAN_GLYPH };
  return { name: `rubric-${rubric}`, layers: RUBRIC_GLYPHS[rubric] };
}
