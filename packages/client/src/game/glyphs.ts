/**
 * Les gravures d'interface qui restent (ADR 0089) : celles de trois rubriques (`glyphsRubrics`),
 * le cadenas, le bouton de l'alliance. Les onglets et les boutons du haut sont au trait
 * (`ui/LineIcon.tsx`, ADR 0138).
 */
import type { Layer } from "./engrave";
import { RUBRIC_GLYPHS } from "./glyphsRubrics";
import type { EngravedRubric } from "./glyphsRubrics";

export { ENGRAVED_RUBRICS } from "./glyphsRubrics";
export type { EngravedRubric } from "./glyphsRubrics";
export { SCREEN_GLYPHS } from "./glyphsScreen";
export type { ScreenGlyph } from "./glyphsScreen";
export { ALLIANCE_GLYPH } from "./glyphsTabs";

/** Le nom et les formes d'une gravure de rubrique. */
interface RubricDrawing {
  readonly name: string;
  readonly layers: readonly Layer[];
}

/** La gravure d'une rubrique : la marque des rivaux, la défense, le compagnon. */
export function rubricGlyph(rubric: EngravedRubric): RubricDrawing {
  return { name: `rubric-${rubric}`, layers: RUBRIC_GLYPHS[rubric] };
}
