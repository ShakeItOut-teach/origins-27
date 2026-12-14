/**
 * La note qui dit qu'une recherche s'est achevée, posée dans les nouvelles du moment (sous la
 * cellule au téléphone, dans le bandeau de droite sur ordinateur) : l'événement du moteur qui la
 * fait naître, et ce qu'elle garde pour s'afficher.
 */
import type { GameEvent } from "@o27/core";
import type { EvolutionId } from "@o27/data";

/** Une évolution exprimée, à son nouveau niveau. */
export interface DoneNote {
  readonly kind: "evolution";
  readonly evolution: EvolutionId;
  readonly level: number;
}

/** La note que mérite cet événement, ou `null` s'il ne termine aucune recherche. */
export function doneNoteOf(event: GameEvent): DoneNote | null {
  if (event.type !== "evolutionDone") return null;
  return { kind: "evolution", evolution: event.evolution, level: event.level };
}
