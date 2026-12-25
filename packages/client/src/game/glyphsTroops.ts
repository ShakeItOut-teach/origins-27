/**
 * Où trouver la silhouette gravée d'une cellule fille (ADR 0107). Une cellule fille ajoutée sans
 * dessin est refusée par le compilateur.
 */
import type { TroopId } from "@o27/data";
import type { Layer } from "./engrave";
import { TROOPS_RANKS_1_TO_3 } from "./glyphsTroopsA";
import { TROOPS_RANKS_4_AND_5 } from "./glyphsTroopsB";
import { TROOPS_OF_PATHS } from "./glyphsTroopsC";
import type { Loco, Motion, TroopDrawing } from "./troopKit";

export type { Loco, Motion, Role } from "./troopKit";

export const TROOP_DRAWINGS = {
  ...TROOPS_RANKS_1_TO_3,
  ...TROOPS_RANKS_4_AND_5,
  ...TROOPS_OF_PATHS,
} satisfies Record<TroopId, TroopDrawing>;

/** Un groupe de couches qui se suivent : fixe, ou qui bouge autour de son point d'attache. */
export interface GlyphPart {
  readonly count: number;
  readonly motion?: Motion;
  readonly origin?: readonly [number, number];
}

export interface TroopLook {
  readonly name: string;
  readonly layers: readonly Layer[];
  readonly parts: readonly GlyphPart[];
  readonly rank: 1 | 2 | 3 | 4 | 5;
  readonly loco: Loco;
  readonly isHeavy: boolean;
}

/** Calculé une fois : la même silhouette garde les mêmes couches (et sa gravure en mémoire). */
const LOOKS = new Map<TroopId, TroopLook>();

/** La silhouette d'une cellule fille : ses couches à plat, leurs morceaux, son rang, sa nage. */
export function troopLook(id: TroopId): TroopLook {
  const known = LOOKS.get(id);
  if (known !== undefined) return known;
  const drawing: TroopDrawing = TROOP_DRAWINGS[id];
  const look: TroopLook = {
    name: `troop-${id}`,
    layers: drawing.pieces.flatMap((piece) => piece.layers),
    parts: drawing.pieces.map((piece) => ({
      count: piece.layers.length,
      ...(piece.motion === undefined ? {} : { motion: piece.motion }),
      ...(piece.origin === undefined ? {} : { origin: piece.origin }),
    })),
    rank: drawing.rank,
    loco: drawing.loco,
    isHeavy: drawing.isHeavy === true,
  };
  LOOKS.set(id, look);
  return look;
}
