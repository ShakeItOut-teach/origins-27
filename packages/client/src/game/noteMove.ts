/**
 * Un pas d'un onglet à l'autre : ses gestes comptés (règle C-17), et l'onglet ouvert retenu
 * pour la musique, qui change sur la carte (ADR 0071).
 */
import { noteGesture } from "./gestures";
import type { Move, Tab } from "./tabs";

let here: Tab = "cell";
const listeners = new Set<() => void>();

export function noteMove(move: Pick<Move, "place" | "gestures">): void {
  for (const gesture of move.gestures) noteGesture(gesture);
  if (move.place.tab === here) return;
  here = move.place.tab;
  for (const listener of listeners) listener();
}

/** L'onglet ouvert. */
export function openTab(): Tab {
  return here;
}

export function onTabChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
