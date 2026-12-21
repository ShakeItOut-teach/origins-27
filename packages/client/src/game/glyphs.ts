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
export { ALLIANCE_GLYPH, TAB_GLYPHS } from "./glyphsTabs";

/** Le nom et les formes d'une gravure de rubrique. */
interface RubricDrawing {
  readonly name: string;
  readonly layers: readonly Layer[];
}

/**
 * La gravure d'une rubrique. La signature à deux arguments est provisoire : le second ne change
 * plus rien (la goutte et l'océan ne sont plus dessinés ici) et part quand RelationMark,
 * RivalGuard et TournamentArmy ne le passent plus (lot L2, T1-89).
 */
export function rubricGlyph(rubric: EngravedRubric, ocean?: boolean): RubricDrawing;
export function rubricGlyph(rubric: EngravedRubric): RubricDrawing {
  return { name: `rubric-${rubric}`, layers: RUBRIC_GLYPHS[rubric] };
}
