import { describeCreature } from "@o27/core";
import type { PlayerState } from "@o27/core";
import type { CSSProperties } from "react";
import { nearestPigment, swatchEdge, washColor } from "./pigment";

/**
 * Votre cellule sur la coupe et dans la carte d'une remontée (ADR 0143) : la cellule du jeu en
 * petit, une membrane et un noyau de votre teinte. La gravure de la cellule a été refusée par le
 * propriétaire (ADR 0140, 19/12/2026) ; la grande cellule dessinée reste sur la lame. Le pigment
 * est le vôtre, ou, si vous n'en avez pas pris, le plus proche de la teinte de votre cellule (la
 * même règle que la page de naissance).
 */
export function cutCellLook(state: PlayerState): CSSProperties {
  const pigment = state.pigment ?? nearestPigment(describeCreature(state).hue);
  return { "--cell-wash": washColor(pigment), "--cell-edge": swatchEdge(pigment) } as CSSProperties;
}
