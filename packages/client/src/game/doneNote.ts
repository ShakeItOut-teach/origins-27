/**
 * La note qui dit qu'une recherche s'est achevée, posée dans les nouvelles du moment (sous la
 * cellule au téléphone, dans le bandeau de droite sur ordinateur) : l'événement du moteur qui la
 * fait naître, et ce qu'elle garde pour s'afficher.
 */
import type { GameEvent, PlayerState } from "@o27/core";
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

export function stillDone(
  note: DoneNote | null,
  state: Pick<PlayerState, "troopRank" | "evolutions">,
): DoneNote | null {
  if (note === null) return null;
  if (note.kind === "rank") return state.troopRank >= note.rank ? note : null;
  return state.evolutions[note.evolution] >= note.level ? note : null;
}
