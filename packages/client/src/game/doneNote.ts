/**
 * La note qui dit qu'une recherche s'est achevée, posée dans les nouvelles du moment (sous la
 * cellule au téléphone, dans le bandeau de droite sur ordinateur) : l'événement du moteur qui la
 * fait naître, et ce qu'elle garde pour s'afficher.
 */
import type { GameEvent } from "@o27/core";
import type { EvolutionId } from "@o27/data";

/** Une évolution exprimée, à son nouveau niveau ; ou un rang de cellules filles acquis (lot 3). */
export type DoneNote =
  | { readonly kind: "evolution"; readonly evolution: EvolutionId; readonly level: number }
  | { readonly kind: "rank"; readonly rank: number };

/** La note que mérite cet événement, ou `null` s'il ne termine aucune recherche. */
export function doneNoteOf(event: GameEvent): DoneNote | null {
  if (event.type === "troopRankDone") return { kind: "rank", rank: event.rank };
  if (event.type !== "evolutionDone") return null;
  return { kind: "evolution", evolution: event.evolution, level: event.level };
}
